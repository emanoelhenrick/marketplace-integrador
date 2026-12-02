import { Prisma } from "@prisma/client";
import { prisma } from "../prisma";

export class TransactionRepository {
  execute<T>(
    operation: (transaction: Prisma.TransactionClient) => Promise<T>
  ): Promise<T> {
    return prisma.$transaction(operation);
  }
}
