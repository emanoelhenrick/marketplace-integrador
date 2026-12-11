import { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { invalidateCatalogCache } from "../config/cache";
import { ClaimedJob, JobRepository } from "../repositories/job.repository";
import { NotificationRepository } from "../repositories/notification.repository";
import { OrderRepository } from "../repositories/order.repository";
import {
  buildOrderCreatedNotifications,
  buildOrderStatusChangedNotification,
} from "../jobs/order-notifications";

export const JOB_TYPES = {
  orderCreated: "order.created",
  orderStatusChanged: "order.status_changed",
} as const;

type JobHandler = (payload: Prisma.JsonValue, tx: Prisma.TransactionClient) => Promise<void>;

const asObject = (payload: Prisma.JsonValue) =>
  (payload && typeof payload === "object" && !Array.isArray(payload)
    ? payload
    : {}) as Record<string, unknown>;

/**
 * Consome a fila `jobs`. Cada tarefa roda numa transação junto com o
 * `markDone`: ou as notificações são gravadas e a tarefa concluída, ou nada
 * acontece e ela é reagendada com backoff.
 */
export class JobProcessorService {
  private running: Promise<{ processed: number; failed: number }> | null = null;
  private readonly handlers: Record<string, JobHandler>;

  constructor(
    private readonly jobRepository = new JobRepository(),
    private readonly notificationRepository = new NotificationRepository(),
    private readonly orderRepository = new OrderRepository()
  ) {
    this.handlers = {
      [JOB_TYPES.orderCreated]: async (payload, tx) => {
        const orderId = String(asObject(payload).orderId ?? "");
        const order = await this.orderRepository.findForNotification(orderId, tx);
        if (!order) throw new Error(`Pedido ${orderId} não encontrado.`);

        await this.notificationRepository.createMany(
          buildOrderCreatedNotifications(order),
          tx
        );
      },
      [JOB_TYPES.orderStatusChanged]: async (payload, tx) => {
        const { orderId, status } = asObject(payload);
        const order = await this.orderRepository.findForNotification(String(orderId ?? ""), tx);
        if (!order) throw new Error(`Pedido ${String(orderId)} não encontrado.`);

        await this.notificationRepository.createMany(
          [buildOrderStatusChangedNotification(order, String(status))],
          tx
        );
      },
    };
  }

  /**
   * Processa a fila até esvaziá-la (ou até `maxJobs`). Chamadas simultâneas no
   * mesmo processo reaproveitam a execução em andamento.
   */
  drain(maxJobs = 100) {
    if (!this.running) {
      this.running = this.processUntilEmpty(maxJobs).finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  private async processUntilEmpty(maxJobs: number) {
    let processed = 0;
    let failed = 0;

    while (processed + failed < maxJobs) {
      const batch = await this.jobRepository.claimBatch(Math.min(10, maxJobs - processed - failed));
      if (batch.length === 0) break;

      for (const job of batch) {
        if (await this.runJob(job)) processed++;
        else failed++;
      }
    }

    if (processed > 0) {
      // Pedidos novos mudam os indicadores do painel administrativo.
      await invalidateCatalogCache();
    }

    return { processed, failed };
  }

  private async runJob(job: ClaimedJob) {
    const handler = this.handlers[job.type];

    try {
      if (!handler) throw new Error(`Tipo de tarefa desconhecido: ${job.type}`);

      await prisma.$transaction(async (tx) => {
        await handler(job.payload, tx);
        await this.jobRepository.markDone(job.id, tx);
      });

      console.info(`[jobs] ${job.type} ${job.id} concluída (tentativa ${job.attempts}).`);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const { exhausted, backoffSeconds } = await this.jobRepository.markFailed(job, message);
      console.warn(
        exhausted
          ? `[jobs] ${job.type} ${job.id} falhou definitivamente: ${message}`
          : `[jobs] ${job.type} ${job.id} falhou (tentativa ${job.attempts}); nova tentativa em ${backoffSeconds}s: ${message}`
      );
      return false;
    }
  }
}

/** Instância única por processo: o guarda de concorrência de `drain` depende disso. */
export const jobProcessor = new JobProcessorService();
