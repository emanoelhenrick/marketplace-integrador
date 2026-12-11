/**
 * Roteiro automático de verificação do cache e do processamento assíncrono.
 *
 * Uso:
 *   npm run verify:cache-async                          # API local (http://localhost:3000)
 *   npm run verify:cache-async -- https://sua-api.vercel.app
 *
 * Usa os usuários de demonstração da seed (senha em DEMO_PASSWORD ou "Demo@123456").
 * ATENÇÃO: cria um pedido real de 1 unidade (baixa o estoque de um produto).
 */

const API = (process.argv[2] ?? process.env.API_URL ?? "http://localhost:3000").replace(/\/$/, "");
const PASSWORD = process.env.DEMO_PASSWORD ?? "Demo@123456";
const USERS = {
  client: process.env.DEMO_CLIENT_EMAIL ?? "camila@demo.manoa.com.br",
  admin: process.env.DEMO_ADMIN_EMAIL ?? "admin@demo.manoa.com.br",
};

let failures = 0;

function check(condition: boolean, label: string, detail = "") {
  if (!condition) failures++;
  console.log(`${condition ? "  ✅" : "  ❌"} ${label}${detail ? ` — ${detail}` : ""}`);
}

async function call(path: string, init: RequestInit & { token?: string } = {}) {
  const started = performance.now();
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
      ...(init.headers ?? {}),
    },
  });
  const ms = Math.round(performance.now() - started);
  const text = await response.text();
  let body: any = text;
  try {
    body = JSON.parse(text);
  } catch {
    /* corpo não-JSON */
  }
  return { status: response.status, cache: response.headers.get("x-cache"), body, ms };
}

async function login(email: string) {
  const { status, body } = await call("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  if (status !== 200 || !body?.token) {
    throw new Error(`Login falhou para ${email} (HTTP ${status}): ${JSON.stringify(body)}`);
  }
  return body.token as string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  console.log(`\nVerificando ${API}\n`);
  const [clientToken, adminToken] = await Promise.all([login(USERS.client), login(USERS.admin)]);

  // ---------------------------------------------------------------- cache
  console.log("1. Cache da vitrine (GET /products)");
  const first = await call("/products");
  const second = await call("/products");
  console.log(`     1ª chamada: X-Cache=${first.cache}, ${first.ms} ms (MISS se ninguém acessou a vitrine há pouco)`);
  check(second.cache === "HIT", "2ª chamada vem do cache", `X-Cache=${second.cache}, ${second.ms} ms`);

  const product = (first.body as any[]).find((item) => item.quantity > 0);
  if (!product) throw new Error("Nenhum produto com estoque para testar a compra.");

  console.log(`\n2. Cache do detalhe (GET /products/${product.id})`);
  await call(`/products/${product.id}`);
  const detailCached = await call(`/products/${product.id}`);
  check(detailCached.cache === "HIT", "detalhe servido do cache", `X-Cache=${detailCached.cache}`);
  const stockBefore = detailCached.body.quantity as number;

  console.log("\n3. Cache dos indicadores (GET /admin/dashboard)");
  await call("/admin/dashboard", { token: adminToken });
  const dashboard = await call("/admin/dashboard", { token: adminToken });
  check(dashboard.cache === "HIT", "indicadores servidos do cache", `X-Cache=${dashboard.cache}`);
  const ordersBefore = dashboard.body.kpis.ordersCount as number;

  // ---------------------------------------------------------------- compra
  console.log(`\n4. Compra de 1x "${product.name}" (POST /purchases/finalize)`);
  const { body: before } = await call("/notifications", { token: clientToken });
  const purchase = await call("/purchases/finalize", {
    method: "POST",
    token: clientToken,
    body: JSON.stringify({ items: [{ productId: product.id, quantity: 1 }], paymentMethod: "pix" }),
  });
  check(purchase.status === 201, "pedido criado", `HTTP ${purchase.status}, ${purchase.ms} ms, pedido #${purchase.body?.id}`);
  const orderId = purchase.body?.id as string;

  console.log("\n5. Invalidação do cache após a compra");
  const listAfter = await call("/products");
  check(listAfter.cache === "MISS", "vitrine recalculada", `X-Cache=${listAfter.cache}`);
  const detailAfter = await call(`/products/${product.id}`);
  check(detailAfter.cache === "MISS", "detalhe recalculado", `X-Cache=${detailAfter.cache}`);
  check(
    detailAfter.body.quantity === stockBefore - 1,
    "estoque atualizado na resposta",
    `${stockBefore} → ${detailAfter.body.quantity}`
  );
  const dashboardAfter = await call("/admin/dashboard", { token: adminToken });
  check(
    dashboardAfter.body.kpis.ordersCount === ordersBefore + 1,
    "indicadores contam o novo pedido",
    `${ordersBefore} → ${dashboardAfter.body.kpis.ordersCount}`
  );

  // ---------------------------------------------------------------- assíncrono
  console.log("\n6. Processamento assíncrono (fila jobs → notificações)");
  let notification: any;
  for (let attempt = 0; attempt < 15 && !notification; attempt++) {
    await sleep(1000);
    const { body } = await call("/notifications", { token: clientToken });
    notification = body.items.find((item: any) => item.orderId === orderId);
  }
  check(!!notification, "comprador recebeu a notificação do pedido", notification?.title ?? "não chegou em 15 s");

  const { body: after } = await call("/notifications", { token: clientToken });
  check(
    after.unreadCount > before.unreadCount,
    "contador de não lidas aumentou",
    `${before.unreadCount} → ${after.unreadCount}`
  );

  const jobs = await call("/admin/jobs", { token: adminToken });
  const job = jobs.body.recent.find((item: any) => item.payload?.orderId === orderId);
  check(job?.status === "done", "tarefa order.created concluída na fila", `status=${job?.status}, tentativas=${job?.attempts}`);
  console.log(`     provedor de cache: ${jobs.body.cacheProvider} · fila: ${JSON.stringify(jobs.body.counts)}`);

  console.log(failures === 0 ? "\nTudo certo ✅\n" : `\n${failures} verificação(ões) falharam ❌\n`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("\nErro na verificação:", error.message ?? error);
  process.exit(1);
});
