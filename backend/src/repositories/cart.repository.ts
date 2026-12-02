import { prisma } from "../prisma";
import { PrismaClientOrTransaction } from "./repository.types";

export type CartWithProducts = Awaited<
  ReturnType<CartRepository["findWithProductsByUserId"]>
>;

export class CartRepository {
  findWithProductsByUserId(
    userId: string,
    client: PrismaClientOrTransaction = prisma
  ) {
    return client.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: { product: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });
  }

  findWithItemsByUserId(
    userId: string,
    client: PrismaClientOrTransaction = prisma
  ) {
    return client.cart.findUnique({
      where: { userId },
      include: { items: true },
    });
  }

  upsertForUser(userId: string, client: PrismaClientOrTransaction = prisma) {
    return client.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
      include: { items: true },
    });
  }

  upsertItem(
    cartId: string,
    productId: number,
    quantity: number,
    client: PrismaClientOrTransaction = prisma
  ) {
    return client.cartItem.upsert({
      where: { cartId_productId: { cartId, productId } },
      update: { quantity },
      create: { cartId, productId, quantity },
    });
  }

  updateItemQuantity(
    id: string,
    quantity: number,
    client: PrismaClientOrTransaction = prisma
  ) {
    return client.cartItem.update({ where: { id }, data: { quantity } });
  }

  deleteItem(id: string, client: PrismaClientOrTransaction = prisma) {
    return client.cartItem.delete({ where: { id } });
  }

  deleteByUserId(userId: string, client: PrismaClientOrTransaction = prisma) {
    return client.cart.deleteMany({ where: { userId } });
  }
}
