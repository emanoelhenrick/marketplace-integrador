import { Router } from "express";
import multer from "multer";
import { ProductController } from "../controllers/product.controller";
import {
  authMiddleware,
  AuthenticatedRequest,
  requireRole,
} from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/error.middleware";

const router = Router();
const productController = new ProductController();
const uploadProductImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.get("/", asyncHandler(productController.list));
router.get(
  "/mine",
  authMiddleware,
  requireRole("artisan"),
  asyncHandler<AuthenticatedRequest>(productController.listMine)
);
router.get("/:id/reviews", asyncHandler(productController.listReviews));
router.post(
  "/:id/reviews",
  authMiddleware,
  requireRole("client"),
  asyncHandler<AuthenticatedRequest>(productController.createReview)
);
router.get("/:id", asyncHandler(productController.getById));
router.put(
  "/:id",
  authMiddleware,
  requireRole("artisan"),
  asyncHandler<AuthenticatedRequest>(productController.update)
);
router.patch(
  "/:id/status",
  authMiddleware,
  requireRole("artisan"),
  asyncHandler<AuthenticatedRequest>(productController.updateStatus)
);
router.patch(
  "/:id/stock",
  authMiddleware,
  requireRole("artisan"),
  asyncHandler<AuthenticatedRequest>(productController.updateStock)
);
router.get(
  "/:id/stock",
  authMiddleware,
  requireRole("artisan"),
  asyncHandler<AuthenticatedRequest>(productController.getStock)
);
router.post(
  "/",
  authMiddleware,
  requireRole("artisan"),
  uploadProductImage.single("image"),
  asyncHandler<AuthenticatedRequest>(productController.create)
);

export default router;
