import { Router } from "express";
import multer from "multer";
import { UserController } from "../controllers/user.controller";
import {
  authMiddleware,
  AuthenticatedRequest,
  requireRole,
} from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/error.middleware";

const router = Router();
const userController = new UserController();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.get(
  "/",
  authMiddleware,
  requireRole("admin"),
  asyncHandler<AuthenticatedRequest>(userController.list)
);
router.patch(
  "/:id/status",
  authMiddleware,
  requireRole("admin"),
  asyncHandler<AuthenticatedRequest>(userController.updateStatus)
);
router.get("/:id/profile", asyncHandler(userController.getPublicProfile));
router.patch(
  "/me/profile",
  authMiddleware,
  requireRole("artisan"),
  upload.single("avatar"),
  asyncHandler<AuthenticatedRequest>(userController.updateProfile)
);

export default router;
