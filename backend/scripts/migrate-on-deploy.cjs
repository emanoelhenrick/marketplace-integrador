/**
 * Aplica as migrações pendentes durante o build (deploy).
 *
 * - Deploys de Preview/Development da Vercel: PULA. Previews não devem
 *   alterar o banco de produção e normalmente não têm as variáveis do banco.
 * - Produção (ou fora da Vercel): roda `prisma migrate deploy`. Se falhar, o
 *   build falha e a Vercel mantém a versão anterior no ar (nada quebra).
 */
const { execSync } = require("node:child_process");

const vercelEnv = process.env.VERCEL_ENV;

if (vercelEnv === "preview" || vercelEnv === "development") {
  console.log(
    `[migrate] VERCEL_ENV=${vercelEnv}: migrações puladas (rodam só no deploy de produção).`
  );
  process.exit(0);
}

console.log("[migrate] Aplicando migrações pendentes (prisma migrate deploy)...");

try {
  execSync("npx prisma migrate deploy", { stdio: "inherit" });
} catch {
  console.error(
    "[migrate] Falha ao aplicar as migrações. Confira DATABASE_URL e DIRECT_URL " +
      "(no Supabase, use a URL do Session pooler em DIRECT_URL) ou rode " +
      "`npx prisma migrate deploy` manualmente. O deploy foi interrompido para " +
      "não publicar código sem as tabelas que ele usa."
  );
  process.exit(1);
}
