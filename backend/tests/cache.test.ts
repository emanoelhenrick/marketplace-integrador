import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CacheProvider,
  CacheService,
  MemoryCacheProvider,
  stableStringify,
} from "../src/config/cache";

const silent = { warn: () => {} };

describe("CacheService", () => {
  it("MISS na primeira leitura e HIT na segunda, sem chamar o banco de novo", async () => {
    const cache = new CacheService(new MemoryCacheProvider(), 60, silent);
    let loads = 0;
    const loader = async () => {
      loads++;
      return [{ id: 1, name: "Vaso" }];
    };

    const first = await cache.getOrSet("products:list:{}", loader);
    const second = await cache.getOrSet("products:list:{}", loader);

    assert.equal(first.status, "MISS");
    assert.equal(second.status, "HIT");
    assert.deepEqual(second.value, [{ id: 1, name: "Vaso" }]);
    assert.equal(loads, 1);
  });

  it("invalidate remove só as chaves do prefixo informado", async () => {
    const cache = new CacheService(new MemoryCacheProvider(), 60, silent);
    await cache.getOrSet("products:detail:1", async () => "produto");
    await cache.getOrSet("dashboard:indicators:{}", async () => "kpis");

    await cache.invalidate("products:");

    assert.equal((await cache.getOrSet("products:detail:1", async () => "novo")).status, "MISS");
    assert.equal((await cache.getOrSet("dashboard:indicators:{}", async () => "x")).status, "HIT");
  });

  it("expira a entrada depois do TTL", async () => {
    const provider = new MemoryCacheProvider();
    await provider.set("k", "1", 0.05);
    assert.equal(await provider.get("k"), "1");
    await new Promise((resolve) => setTimeout(resolve, 80));
    assert.equal(await provider.get("k"), null);
  });

  it("se o provedor falhar, responde com o banco (BYPASS) em vez de quebrar", async () => {
    const broken: CacheProvider = {
      name: "broken",
      get: async () => {
        throw new Error("ECONNREFUSED");
      },
      set: async () => {
        throw new Error("ECONNREFUSED");
      },
      deleteByPrefix: async () => {
        throw new Error("ECONNREFUSED");
      },
    };
    const cache = new CacheService(broken, 60, silent);

    const result = await cache.getOrSet("products:list:{}", async () => ["do banco"]);
    assert.equal(result.status, "BYPASS");
    assert.deepEqual(result.value, ["do banco"]);
    await assert.doesNotReject(cache.invalidate("products:"));
  });

  it("cache desligado sempre consulta o banco", async () => {
    const cache = new CacheService(null);
    const result = await cache.getOrSet("x", async () => 42);
    assert.equal(result.status, "BYPASS");
    assert.equal(cache.providerName, "disabled");
  });
});

describe("stableStringify", () => {
  it("gera a mesma chave independentemente da ordem dos filtros", () => {
    assert.equal(
      stableStringify({ region: "Agreste", q: "barro" }),
      stableStringify({ q: "barro", region: "Agreste" })
    );
  });

  it("ignora filtros undefined", () => {
    assert.equal(stableStringify({ q: "barro", region: undefined }), stableStringify({ q: "barro" }));
  });
});
