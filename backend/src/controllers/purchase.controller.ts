import { Response } from "express";
import { ForbiddenError } from "../errors/business-error";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { PurchaseService } from "../services/purchase.service";
import {
  finalizePurchaseSchema,
  idempotencyKeySchema,
} from "../validators/purchase.validator";

export class PurchaseController {
  constructor(private readonly purchaseService = new PurchaseService()) {}

  finalize = async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user || req.user.role !== "client") {
      throw new ForbiddenError("Usuário sem permissão para finalizar compras.");
    }

    const dto = finalizePurchaseSchema.parse(req.body);
    const idempotencyKey = idempotencyKeySchema.parse(
      req.header("Idempotency-Key")
    );
    const result = await this.purchaseService.finalizePurchase(
      req.user,
      dto,
      idempotencyKey
    );

    return res.status(201).json(result);
  };
}
