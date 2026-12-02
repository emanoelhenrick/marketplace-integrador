import { Router } from "express";
import { ArtisanController } from "../controllers/artisan.controller";
import { asyncHandler } from "../middleware/error.middleware";

const router = Router();
const artisanController = new ArtisanController();

router.get("/", asyncHandler(artisanController.list));
router.get("/:id", asyncHandler(artisanController.getById));
router.get("/:id/products", asyncHandler(artisanController.getProducts));

export default router;
