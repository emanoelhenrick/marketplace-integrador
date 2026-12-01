import { prisma } from "../prisma";
import { FinalizePurchaseDto } from "../dto/purchase.dto";
import {
  BusinessError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../errors/business-error";
import { ProductEntity } from "../entities/product.entity";
import { OrderEntity } from "../entities/order.entity";
import { OrderRepository } from "../repositories/order.repository";
import { OrderItemRepository } from "../repositories/order-item.repository";
import { ProductRepository } from "../repositories/product.repository";
import { UserRepository } from "../repositories/user.repository";
import { randomInt } from "crypto";

export class PurchaseService {
  constructor(
    private readonly productRepository = new ProductRepository(),
    private readonly orderRepository = new OrderRepository(),
    private readonly orderItemRepository = new OrderItemRepository(),
    private readonly userRepository = new UserRepository()
  ) {}

  async finalizePurchase(
    buyer: { id: string; email: string; role: string },
    data: FinalizePurchaseDto,
    idempotencyKey?: string
  ) {
    if (buyer.role !== "client") {
      throw new ForbiddenError("Usuário sem permissão para finalizar compras.");
    }

    if (idempotencyKey) {
      const previousOrder = await this.orderRepository.findByIdempotencyKey(
        buyer.id,
        idempotencyKey
      );
      if (previousOrder) {
        return this.toResponse(previousOrder as OrderEntity & {
          items: Array<{ productId: number; quantity: number; unitPrice: number }>;
        });
      }
    }

    if (
      data.paymentMethod !== undefined &&
      !["pix", "credit_card", "boleto"].includes(data.paymentMethod)
    ) {
      throw new BusinessError("Forma de pagamento inválida.");
    }

    if (
      data.shippingAddress !== undefined &&
      (typeof data.shippingAddress !== "object" || data.shippingAddress === null)
    ) {
      throw new BusinessError("Endereço de entrega inválido.");
    }

    const providedItems = data?.items ?? [];
    let items = providedItems;
    let sourcedFromCart = false;

    if (!Array.isArray(items) || items.length === 0) {
      const cart = await prisma.cart.findUnique({
        where: { userId: buyer.id },
        include: { items: true },
      });

      if (!cart || cart.items.length === 0) {
        throw new BusinessError("Itens da compra são obrigatórios.");
      }

      items = cart.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      }));
      sourcedFromCart = true;
    }

    const parsedItems = items.map((item) => {
      const productId = Number(item.productId);
      const quantity = Number(item.quantity);

      if (!Number.isInteger(productId) || productId <= 0) {
        throw new NotFoundError("Produto não encontrado.");
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new BusinessError("A quantidade deve ser de no mínimo 1 unidade");
      }

      return {
        productId,
        quantity,
      };
    });

    const consolidatedItems = Array.from(
      parsedItems.reduce((itemsByProduct, item) => {
        itemsByProduct.set(
          item.productId,
          (itemsByProduct.get(item.productId) ?? 0) + item.quantity
        );
        return itemsByProduct;
      }, new Map<number, number>()),
      ([productId, quantity]) => ({ productId, quantity })
    );

    const products = await Promise.all(
      consolidatedItems.map(({ productId }) => this.productRepository.findById(productId))
    );

    const validatedProducts = products.map((product, index) => {
      const requestedQuantity = consolidatedItems[index].quantity;

      if (!product) {
        throw new NotFoundError("Produto não encontrado.");
      }

      if (!product.active) {
        throw new BusinessError("Produto inativo não pode ser comprado.");
      }

      if (requestedQuantity > product.quantity) {
        throw new ConflictError("Estoque insuficiente.", "INSUFFICIENT_STOCK", [
          { productId: product.id, available: product.quantity },
        ]);
      }

      return {
        product,
        quantity: requestedQuantity,
      };
    });

    const buyerUser = await this.userRepository.findById(buyer.id);

    return prisma.$transaction(async (tx) => {
      const itemsToPersist: Array<{ product: ProductEntity; quantity: number }> = [];

      for (const { product, quantity } of validatedProducts) {
        const currentProduct = await this.productRepository.findById(product.id, tx as any);

        if (!currentProduct) {
          throw new NotFoundError("Produto não encontrado.");
        }

        if (!currentProduct.active) {
          throw new BusinessError("Produto inativo não pode ser comprado.");
        }

        const stockDecremented = await this.productRepository.decrementStock(
          product.id,
          quantity,
          tx as any
        );

        if (!stockDecremented) {
          const latestProduct = await this.productRepository.findById(product.id, tx as any);

          if (!latestProduct) {
            throw new NotFoundError("Produto não encontrado.");
          }

          if (!latestProduct.active) {
            throw new BusinessError("Produto inativo não pode ser comprado.");
          }

          throw new ConflictError("Estoque insuficiente.", "INSUFFICIENT_STOCK", [
            { productId: latestProduct.id, available: latestProduct.quantity },
          ]);
        }

        itemsToPersist.push({
          product: currentProduct,
          quantity,
        });
      }

      const totalAmount = itemsToPersist.reduce(
        (sum, { product, quantity }) => sum + Number(product.price) * quantity,
        0
      );

      const orderId = await this.generateUniqueOrderId(tx);

      const order = await this.orderRepository.create(
        {
          id: orderId,
          userId: buyer.id,
          customerName: buyerUser?.name ?? buyer.email,
          customerEmail: buyer.email,
          status: "paid",
          totalAmount,
          shippingAddress: data.shippingAddress,
          paymentMethod: data.paymentMethod,
          idempotencyKey,
        },
        tx as any
      );

      for (const { product, quantity } of itemsToPersist) {
        await this.orderItemRepository.create(
          {
            orderId: order.id,
            productId: product.id,
            quantity,
            unitPrice: Number(product.price),
            packed: false,
            artisanId: product.artisanId,
          },
          tx as any
        );

      }

      if (sourcedFromCart) {
        await tx.cart.deleteMany({ where: { userId: buyer.id } });
      }

      return this.toResponse({
        ...order,
        shippingAddress: data.shippingAddress ?? null,
        paymentMethod: data.paymentMethod ?? null,
        items: itemsToPersist.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
          unitPrice: Number(product.price),
        })),
      });
    });
  }

  private toResponse(order: {
    id: string;
    userId: string;
    totalAmount: number;
    status: string;
    shippingAddress?: Record<string, unknown> | null;
    paymentMethod?: string | null;
    items?: Array<{ productId: number; quantity: number; unitPrice: number }>;
  }) {
    return {
      id: order.id,
      buyerId: order.userId,
      totalAmount: Number(order.totalAmount),
      status: order.status,
      shippingAddress: order.shippingAddress ?? null,
      paymentMethod: order.paymentMethod ?? null,
      items: (order.items ?? []).map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
      })),
    };
  }

  private async generateUniqueOrderId(tx: any) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const orderId = String(randomInt(100000, 1000000));
      const existing = await tx.order.findUnique({ where: { id: orderId } });

      if (!existing) {
        return orderId;
      }
    }

    throw new BusinessError("Não foi possível gerar um identificador único para o pedido.");
  }
}
