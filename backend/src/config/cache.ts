import Redis from "ioredis";

/**
 * Cache de leitura (Cache-Aside) — ver docs/adr/adr-006.
 *
 * - Sem REDIS_URL: cache em memória do processo (útil em desenvolvimento e
 *   como contingência gratuita).
 * - Com REDIS_URL: Redis compartilhado entre instâncias (ex.: Upstash).
 * - CACHE_ENABLED=false desliga o cache por completo.
 *
 * O PostgreSQL continua sendo a única fonte de verdade: se o provedor de cache
 * falhar, a leitura segue para o banco e a resposta sai normalmente.
 */

export type CacheStatus = "HIT" | "MISS" | "BYPASS";

export interface CacheProvider {
  readonly name: string;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
  deleteByPrefix(prefix: string): Promise<void>;
}

export class MemoryCacheProvider implements CacheProvider {
  readonly name = "memory";
  private readonly store = new Map<string, { value: string; expiresAt: number }>();

  constructor(private readonly maxEntries = 500) {}

  async get(key: string) {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return null;
    }

    return entry.value;
  }

  async set(key: string, value: string, ttlSeconds: number) {
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      // Remove a entrada mais antiga (Map preserva a ordem de inserção).
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) this.store.delete(oldestKey);
    }

    this.store.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  }

  async deleteByPrefix(prefix: string) {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) this.store.delete(key);
    }
  }
}

export class RedisCacheProvider implements CacheProvider {
  readonly name = "redis";

  constructor(private readonly client: Redis) {}

  async get(key: string) {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds: number) {
    await this.client.set(key, value, "EX", ttlSeconds);
  }

  async deleteByPrefix(prefix: string) {
    let cursor = "0";
    do {
      const [nextCursor, keys] = await this.client.scan(
        cursor,
        "MATCH",
        `${prefix}*`,
        "COUNT",
        200
      );
      cursor = nextCursor;
      if (keys.length > 0) await this.client.del(...keys);
    } while (cursor !== "0");
  }
}

export class CacheService {
  constructor(
    private readonly provider: CacheProvider | null,
    private readonly defaultTtlSeconds = 60,
    private readonly logger: Pick<Console, "warn"> = console
  ) {}

  get enabled() {
    return this.provider !== null;
  }

  get providerName() {
    return this.provider?.name ?? "disabled";
  }

  /**
   * Devolve o valor em cache ou executa `loader`, grava o resultado e o devolve.
   * Falhas do provedor nunca derrubam a requisição: viram BYPASS.
   */
  async getOrSet<T>(
    key: string,
    loader: () => Promise<T>,
    ttlSeconds = this.defaultTtlSeconds
  ): Promise<{ value: T; status: CacheStatus }> {
    if (!this.provider) {
      return { value: await loader(), status: "BYPASS" };
    }

    try {
      const cached = await this.provider.get(key);
      if (cached !== null) {
        return { value: JSON.parse(cached) as T, status: "HIT" };
      }
    } catch (error) {
      this.logger.warn(`[cache] falha ao ler "${key}"; consultando o banco.`, error);
      return { value: await loader(), status: "BYPASS" };
    }

    const value = await loader();

    try {
      await this.provider.set(key, JSON.stringify(value), ttlSeconds);
    } catch (error) {
      this.logger.warn(`[cache] falha ao gravar "${key}".`, error);
    }

    return { value, status: "MISS" };
  }

  async invalidate(...prefixes: string[]) {
    if (!this.provider) return;

    await Promise.all(
      prefixes.map(async (prefix) => {
        try {
          await this.provider!.deleteByPrefix(prefix);
        } catch (error) {
          this.logger.warn(`[cache] falha ao invalidar "${prefix}".`, error);
        }
      })
    );
  }
}

/** Prefixos das chaves — centralizados para manter leitura e invalidação em sincronia. */
export const CACHE_KEYS = {
  products: "products:",
  productList: (filters: unknown) => `products:list:${stableStringify(filters)}`,
  productDetail: (id: number | string) => `products:detail:${id}`,
  dashboard: "dashboard:",
  dashboardIndicators: (period: unknown) => `dashboard:indicators:${stableStringify(period)}`,
} as const;

/** JSON com chaves ordenadas: `{a,b}` e `{b,a}` geram a mesma chave de cache. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value ?? null);
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }

  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, entryValue]) => entryValue !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));

  return `{${entries
    .map(([key, entryValue]) => `${JSON.stringify(key)}:${stableStringify(entryValue)}`)
    .join(",")}}`;
}

function createProvider(): CacheProvider | null {
  if (process.env.CACHE_ENABLED?.trim().toLowerCase() === "false") {
    return null;
  }

  const redisUrl = process.env.REDIS_URL?.trim();
  if (!redisUrl) {
    return new MemoryCacheProvider();
  }

  // rediss:// (TLS, usado pelo Upstash) é reconhecido automaticamente pelo ioredis.
  // A fila offline segura os comandos enquanto a conexão abre (cold start na
  // Vercel); o commandTimeout garante que, com o Redis fora do ar, a leitura
  // desista rápido e siga para o banco.
  const client = new Redis(redisUrl, {
    maxRetriesPerRequest: 1,
    connectTimeout: 3000,
    commandTimeout: 1500,
    enableOfflineQueue: true,
  });
  client.on("error", (error) => {
    console.warn("[cache] Redis indisponível:", error.message);
  });

  return new RedisCacheProvider(client);
}

const ttlFromEnv = Number(process.env.CACHE_TTL_SECONDS);

export const cache = new CacheService(
  createProvider(),
  Number.isFinite(ttlFromEnv) && ttlFromEnv > 0 ? ttlFromEnv : 60
);

/** Invalida tudo que depende de produtos/pedidos (vitrine, detalhe e indicadores). */
export const invalidateCatalogCache = () =>
  cache.invalidate(CACHE_KEYS.products, CACHE_KEYS.dashboard);
