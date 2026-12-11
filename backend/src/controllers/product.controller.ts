import { Request, Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { ProductService } from "../services/product.service";
import { ReviewService } from "../services/review.service";
import {
  productIdParamsSchema,
  validateCreateProduct,
  validateStatusUpdate,
  validateStockUpdate,
  validateUpdateProduct,
} from "../validators/product.validator";
import { reviewDetailsSchema } from "../validators/review.validator";
import { sendWithCacheStatus } from "../utils/cache-response";

export class ProductController {
  constructor(
    private readonly productService = new ProductService(),
    private readonly reviewService = new ReviewService()
  ) {}

  list = async (req: Request, res: Response) =>
    sendWithCacheStatus(res, await this.productService.listCached(req.query));

  listMine = async (req: AuthenticatedRequest, res: Response) =>
    res.status(200).json(await this.productService.listByArtisan(req.user!));

  listReviews = async (req: Request, res: Response) => {
    const { id } = productIdParamsSchema.parse(req.params);
    const productId = Number(id);
    return res.status(200).json(await this.reviewService.listByProduct(productId));
  };

  createReview = async (req: AuthenticatedRequest, res: Response) => {
    const { id } = productIdParamsSchema.parse(req.params);
    const productId = Number(id);
    const review = reviewDetailsSchema.parse(req.body);
    const result = await this.reviewService.create(
      req.user!,
      productId,
      review
    );
    return res.status(201).json(result);
  };

  getById = async (req: Request, res: Response) => {
    const { id } = productIdParamsSchema.parse(req.params);
    return sendWithCacheStatus(res, await this.productService.getPublicByIdCached(id));
  };

  update = async (req: AuthenticatedRequest, res: Response) => {
    const { id } = productIdParamsSchema.parse(req.params);
    const data = validateUpdateProduct(req.body);
    const result = await this.productService.update(
      req.user!,
      id,
      data
    );
    return res.status(200).json(result);
  };

  updateStatus = async (req: AuthenticatedRequest, res: Response) => {
    const { id } = productIdParamsSchema.parse(req.params);
    const active = validateStatusUpdate(req.body);
    const result = await this.productService.updateStatus(
      req.user!,
      id,
      { active }
    );
    return res.status(200).json(result);
  };

  updateStock = async (req: AuthenticatedRequest, res: Response) => {
    const { id } = productIdParamsSchema.parse(req.params);
    const quantity = validateStockUpdate(req.body);
    const result = await this.productService.updateStock(
      req.user!,
      id,
      { quantity }
    );
    return res.status(200).json(result);
  };

  getStock = async (req: AuthenticatedRequest, res: Response) => {
    const { id } = productIdParamsSchema.parse(req.params);
    const result = await this.productService.getStock(req.user!, id);
    return res.status(200).json(result);
  };

  create = async (
    req: AuthenticatedRequest & { file?: Express.Multer.File },
    res: Response
  ) => {
    const data = validateCreateProduct(req.body);
    const result = await this.productService.create(
      req.user!,
      data,
      req.file
    );
    return res.status(201).json(result);
  };
}
