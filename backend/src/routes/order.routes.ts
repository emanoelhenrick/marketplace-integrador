import { Router } from "express";
import { OrderController } from "../controllers/order.controller";
import {
  authMiddleware,
  AuthenticatedRequest,
  requireRole,
} from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/error.middleware";

const router = Router();
const orderController = new OrderController();

router.get(
  "/",
  authMiddleware,
  requireRole("client"),
  asyncHandler<AuthenticatedRequest>(orderController.list)
);
router.get(
  "/:id",
  authMiddleware,
  requireRole("client"),
  asyncHandler<AuthenticatedRequest>(orderController.getById)
);

export default router;
