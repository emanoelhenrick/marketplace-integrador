import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { CartService } from "../services/cart.service";
import {
  addCartItemSchema,
  cartProductParamsSchema,
  updateCartItemSchema,
} from "../validators/cart.validator";

export class CartController {
  constructor(private readonly cartService = new CartService()) {}

  get = async (req: AuthenticatedRequest, res: Response) =>
    res.json(await this.cartService.getCart(req.user!));

  addItem = async (req: AuthenticatedRequest, res: Response) => {
    const result = await this.cartService.addItem(
      req.user!,
      addCartItemSchema.parse(req.body)
    );
    return res.status(201).json(result);
  };

  updateItem = async (req: AuthenticatedRequest, res: Response) => {
    const { productId } = cartProductParamsSchema.parse(req.params);
    const result = await this.cartService.updateItem(
      req.user!,
      productId,
      updateCartItemSchema.parse(req.body)
    );
    return res.json(result);
  };

  removeItem = async (req: AuthenticatedRequest, res: Response) => {
    const { productId } = cartProductParamsSchema.parse(req.params);
    return res.json(await this.cartService.removeItem(req.user!, productId));
  };

  clear = async (req: AuthenticatedRequest, res: Response) =>
    res.json(await this.cartService.clearCart(req.user!));
}
