import { JobRepository } from "../repositories/job.repository";
import { JOB_TYPES, jobProcessor } from "./job-processor.service";
import { CACHE_KEYS, cache } from "../config/cache";
import { runInBackground } from "../utils/background";
import { ForbiddenError, NotFoundError } from "../errors/business-error";
import { UpdateArtisanOrderStatusDto } from "../dto/artisan-order.dto";
import {
  OrderRepository,
  OrderWithArtisanItems,
} from "../repositories/order.repository";
import { updateArtisanOrderStatusSchema } from "../validators/artisan-order.validator";

export class ArtisanOrderService {
  constructor(
    private readonly orderRepository = new OrderRepository(),
    private readonly jobRepository = new JobRepository()
  ) {}

  async list(artisan: { id: string; email: string; role: string }) {
    this.ensureArtisan(artisan.role);

    const orders = await this.orderRepository.findByArtisanId(artisan.id);
    return orders.map((order) => this.toResponse(order));
  }

  async getById(
    artisan: { id: string; email: string; role: string },
    orderId: string
  ) {
    this.ensureArtisan(artisan.role);

    const order = await this.orderRepository.findByIdForArtisan(orderId, artisan.id);

    if (order) {
      return this.toResponse(order);
    }

    const existingOrder = await this.orderRepository.findById(orderId);

    if (!existingOrder) {
      throw new NotFoundError("Pedido não encontrado.");
    }

    throw new ForbiddenError("Você não tem permissão para acessar este pedido.");
  }

  async updateStatus(
    artisan: { id: string; email: string; role: string },
    orderId: string,
    data: UpdateArtisanOrderStatusDto
  ) {
    this.ensureArtisan(artisan.role);

    const order = await this.orderRepository.findByIdForArtisan(orderId, artisan.id);

    if (!order) {
      const existingOrder = await this.orderRepository.findById(orderId);

      if (!existingOrder) {
        throw new NotFoundError("Pedido não encontrado.");
      }

      throw new ForbiddenError("Você não tem permissão para atualizar este pedido.");
    }

    const { status } = updateArtisanOrderStatusSchema.parse(data);
    const updated = await this.orderRepository.update(orderId, { status });

    await this.jobRepository.enqueue(JOB_TYPES.orderStatusChanged, {
      orderId,
      status: updated.status,
    });
    await cache.invalidate(CACHE_KEYS.dashboard);
    runInBackground("notificar mudança de status", () => jobProcessor.drain());

    return {
      ...this.toResponse(order),
      status: updated.status,
    };
  }

  private ensureArtisan(role: string) {
    if (role !== "artisan") {
      throw new ForbiddenError(
        "Usuário sem permissão para consultar pedidos de artesão."
      );
    }
  }

  private toResponse(order: OrderWithArtisanItems) {
    return {
      id: order.id,
      status: order.status,
      customerName: order.customerName,
      createdAt: order.createdAt,
      items: order.items.map((item) => ({
        productId: item.productId,
        productName: item.product.name,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        packed: item.packed,
      })),
      artisanSubtotal: order.items.reduce(
        (subtotal, item) => subtotal + Number(item.unitPrice) * item.quantity,
        0
      ),
    };
  }
}