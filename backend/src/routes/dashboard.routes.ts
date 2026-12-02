import { Router } from "express";
import { DashboardController } from "../controllers/dashboard.controller";
import {
  authMiddleware,
  AuthenticatedRequest,
  requireRole,
} from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/error.middleware";

const router = Router();
const dashboardController = new DashboardController();

router.get(
  "/",
  authMiddleware,
  requireRole("admin"),
  asyncHandler<AuthenticatedRequest>(dashboardController.getIndicators)
);

export default router;
