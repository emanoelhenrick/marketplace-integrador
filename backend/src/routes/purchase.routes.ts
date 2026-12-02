import { Router } from "express";
import { PurchaseController } from "../controllers/purchase.controller";
import {
  authMiddleware,
  AuthenticatedRequest,
  requireRole,
} from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/error.middleware";

const router = Router();
const purchaseController = new PurchaseController();

router.post(
  "/finalize",
  authMiddleware,
  requireRole("client"),
  asyncHandler<AuthenticatedRequest>(purchaseController.finalize)
);

export default router;
