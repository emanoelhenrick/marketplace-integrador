import { Router } from "express";
import { NotificationController } from "../controllers/notification.controller";
import { authMiddleware, AuthenticatedRequest } from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/error.middleware";

const router = Router();
const notificationController = new NotificationController();

router.get("/", authMiddleware, asyncHandler<AuthenticatedRequest>(notificationController.listMine));
router.patch(
  "/read-all",
  authMiddleware,
  asyncHandler<AuthenticatedRequest>(notificationController.markAllRead)
);
router.patch(
  "/:id/read",
  authMiddleware,
  asyncHandler<AuthenticatedRequest>(notificationController.markRead)
);

export default router;
