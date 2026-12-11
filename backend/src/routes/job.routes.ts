import { Router } from "express";
import { JobController } from "../controllers/job.controller";
import {
  authMiddleware,
  AuthenticatedRequest,
  requireRole,
} from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/error.middleware";

const router = Router();
const jobController = new JobController();

router.get(
  "/",
  authMiddleware,
  requireRole("admin"),
  asyncHandler<AuthenticatedRequest>(jobController.overview)
);
router.post(
  "/process",
  authMiddleware,
  requireRole("admin"),
  asyncHandler<AuthenticatedRequest>(jobController.processNow)
);

export default router;
