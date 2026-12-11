import { waitUntil } from "@vercel/functions";

/**
 * Executa `task` depois que a resposta HTTP já foi enviada.
 *
 * Na Vercel (serverless) a função seria congelada logo após responder; o
 * `waitUntil` mantém a instância viva até a tarefa terminar. Fora da Vercel
 * ele não faz nada e a promessa simplesmente roda no event loop do Node.
 */
export function runInBackground(label: string, task: () => Promise<unknown>) {
  const promise = new Promise<void>((resolve) => setImmediate(resolve))
    .then(task)
    .catch((error) => {
      console.error(`[background] ${label} falhou:`, error);
    });

  try {
    waitUntil(promise);
  } catch {
    // Sem contexto de requisição da Vercel: segue só no event loop.
  }

  return promise;
}
