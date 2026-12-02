import { Router } from "express";
import { ArtisanOrderController } from "../controllers/artisan-order.controller";
import {
  authMiddleware,
  AuthenticatedRequest,
  requireRole,
} from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/error.middleware";

const router = Router();
const artisanOrderController = new ArtisanOrderController();

router.get(
  "/",
  authMiddleware,
  requireRole("artisan"),
  asyncHandler<AuthenticatedRequest>(artisanOrderController.list)
);
router.get(
  "/:id",
  authMiddleware,
  requireRole("artisan"),
  asyncHandler<AuthenticatedRequest>(artisanOrderController.getById)
);
router.patch(
  "/:id/status",
  authMiddleware,
  requireRole("artisan"),
  asyncHandler<AuthenticatedRequest>(artisanOrderController.updateStatus)
);

export default router;
