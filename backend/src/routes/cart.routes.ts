import { Router } from "express";
import { CartController } from "../controllers/cart.controller";
import {
  authMiddleware,
  AuthenticatedRequest,
  requireRole,
} from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/error.middleware";

const router = Router();
const cartController = new CartController();

router.get(
  "/",
  authMiddleware,
  requireRole("client"),
  asyncHandler<AuthenticatedRequest>(cartController.get)
);
router.post(
  "/items",
  authMiddleware,
  requireRole("client"),
  asyncHandler<AuthenticatedRequest>(cartController.addItem)
);
router.put(
  "/items/:productId",
  authMiddleware,
  requireRole("client"),
  asyncHandler<AuthenticatedRequest>(cartController.updateItem)
);
router.delete(
  "/items/:productId",
  authMiddleware,
  requireRole("client"),
  asyncHandler<AuthenticatedRequest>(cartController.removeItem)
);
router.delete(
  "/",
  authMiddleware,
  requireRole("client"),
  asyncHandler<AuthenticatedRequest>(cartController.clear)
);

export default router;
