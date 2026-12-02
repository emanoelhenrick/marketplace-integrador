import { Router } from "express";

import { AuthController } from "../controllers/auth.controller";
import { asyncHandler } from "../middleware/error.middleware";
import { authMiddleware, AuthenticatedRequest } from "../middleware/auth.middleware";

const router = Router();
const authController = new AuthController();

router.post("/register", asyncHandler(authController.register));
router.post("/login", asyncHandler(authController.login));
router.get(
  "/me",
  authMiddleware,
  asyncHandler<AuthenticatedRequest>(authController.me)
);

export default router;
