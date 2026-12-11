import "dotenv/config";
import app from "./app";
import { cache } from "./config/cache";
import { jobProcessor } from "./services/job-processor.service";

const PORT = process.env.PORT || 3000;
const pollIntervalMs = Number(process.env.JOB_POLL_INTERVAL_MS) || 5000;

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  console.log(`[cache] provedor: ${cache.providerName}`);
});

/**
 * Worker da fila em processo de longa duração (local, Docker, Render...).
 * Além do disparo imediato após cada pedido, ele recolhe tarefas reagendadas
 * por falha. Na Vercel este arquivo não fica rodando: lá o disparo acontece
 * via waitUntil e pelo endpoint POST /admin/jobs/process.
 */
if (!process.env.VERCEL && process.env.JOB_WORKER_ENABLED !== "false") {
  setInterval(() => {
    jobProcessor.drain().catch((error) => console.error("[jobs] erro no worker:", error));
  }, pollIntervalMs).unref();
  console.log(`[jobs] worker ativo (intervalo de ${pollIntervalMs} ms)`);
}
