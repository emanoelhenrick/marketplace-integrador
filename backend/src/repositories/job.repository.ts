import { JobStatus, Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { PrismaClientOrTransaction } from "./repository.types";

export type ClaimedJob = {
  id: string;
  type: string;
  payload: Prisma.JsonValue;
  attempts: number;
  maxAttempts: number;
};

export class JobRepository {
  /** Enfileira uma tarefa. Passe `tx` para gravar na mesma transação do fato que a originou. */
  async enqueue(
    type: string,
    payload: Prisma.InputJsonValue,
    client: PrismaClientOrTransaction = prisma
  ) {
    return client.job.create({ data: { type, payload } });
  }

  /**
   * Reserva até `limit` tarefas prontas para execução.
   * `FOR UPDATE SKIP LOCKED` permite vários processadores em paralelo sem que
   * dois peguem a mesma tarefa. Tarefas "presas" em processing há mais de
   * 5 minutos (processo morreu no meio) voltam para a fila.
   */
  async claimBatch(limit: number): Promise<ClaimedJob[]> {
    return prisma.$queryRaw<ClaimedJob[]>`
      UPDATE "jobs"
      SET "status" = 'processing', "attempts" = "attempts" + 1, "updatedAt" = (NOW() AT TIME ZONE 'UTC')
      WHERE "id" IN (
        SELECT "id" FROM "jobs"
        WHERE ("status" = 'pending' AND "runAt" <= (NOW() AT TIME ZONE 'UTC'))
           OR ("status" = 'processing'
               AND "updatedAt" < (NOW() AT TIME ZONE 'UTC') - INTERVAL '5 minutes')
        ORDER BY "createdAt"
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      )
      RETURNING "id", "type", "payload", "attempts", "maxAttempts"
    `;
  }

  async markDone(id: string, client: PrismaClientOrTransaction = prisma) {
    await client.job.update({
      where: { id },
      data: { status: JobStatus.done, processedAt: new Date(), lastError: null },
    });
  }

  /** Reagenda com backoff exponencial ou marca como `failed` ao esgotar as tentativas. */
  async markFailed(job: ClaimedJob, error: string) {
    const exhausted = job.attempts >= job.maxAttempts;
    const backoffSeconds = 5 * 2 ** (job.attempts - 1);

    await prisma.job.update({
      where: { id: job.id },
      data: {
        status: exhausted ? JobStatus.failed : JobStatus.pending,
        lastError: error.slice(0, 1000),
        runAt: exhausted ? undefined : new Date(Date.now() + backoffSeconds * 1000),
      },
    });

    return { exhausted, backoffSeconds };
  }

  async countByStatus() {
    const rows = await prisma.job.groupBy({ by: ["status"], _count: { _all: true } });
    const counts: Record<JobStatus, number> = { pending: 0, processing: 0, done: 0, failed: 0 };
    rows.forEach((row) => {
      counts[row.status] = row._count._all;
    });
    return counts;
  }

  async listRecent(limit = 20) {
    return prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: limit });
  }
}
