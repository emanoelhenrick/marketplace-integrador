import { AddCartItemDto, UpdateCartItemDto } from "../dto/cart.dto";
import {
  BusinessError,
  ForbiddenError,
  NotFoundError,
} from "../errors/business-error";
import { CartRepository, CartWithProducts } from "../repositories/cart.repository";
import { ProductRepository } from "../repositories/product.repository";
import { TransactionRepository } from "../repositories/transaction.repository";
import {
  cartProductIdSchema,
  cartQuantitySchema,
} from "../validators/cart.validator";

export class CartService {
  constructor(
    private readonly cartRepository = new CartRepository(),
    private readonly productRepository = new ProductRepository(),
    private readonly transactionRepository = new TransactionRepository()
  ) {}

  async getCart(buyer: { id: string; role: string }) {
    this.ensureClient(buyer.role);
    const cart = await this.cartRepository.findWithProductsByUserId(buyer.id);
    return this.toResponse(cart);
  }

  async addItem(
    buyer: { id: string; role: string },
    data: AddCartItemDto
  ) {
    this.ensureClient(buyer.role);

    const productId = Number(cartProductIdSchema.parse(data.productId));
    const quantity = Number(cartQuantitySchema.parse(data.quantity));

    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundError("Produto não encontrado.");
    }
    if (!product.active) {
      throw new BusinessError("Produto indisponível.");
    }

    return this.transactionRepository.execute(async (transaction) => {
      const cart = await this.cartRepository.upsertForUser(
        buyer.id,
        transaction
      );
      const existing = cart.items.find((item) => item.productId === productId);
      const requestedQuantity = (existing?.quantity ?? 0) + quantity;

      if (requestedQuantity > product.quantity) {
        throw new BusinessError(
          `Quantidade solicitada (${requestedQuantity}) excede o estoque disponível (${product.quantity}).`
        );
      }

      await this.cartRepository.upsertItem(
        cart.id,
        productId,
        requestedQuantity,
        transaction
      );

      const updatedCart =
        await this.cartRepository.findWithProductsByUserId(
          buyer.id,
          transaction
        );
      return this.toResponse(updatedCart);
    });
  }

  async updateItem(
    buyer: { id: string; role: string },
    productIdValue: string,
    data: UpdateCartItemDto
  ) {
    this.ensureClient(buyer.role);
    const productId = Number(cartProductIdSchema.parse(productIdValue));
    const quantity = Number(cartQuantitySchema.parse(data.quantity));

    const cart = await this.cartRepository.findWithItemsByUserId(buyer.id);
    if (!cart) {
      throw new NotFoundError("Carrinho não encontrado.");
    }

    const item = cart.items.find((cartItem) => cartItem.productId === productId);
    if (!item) {
      throw new NotFoundError("Item não encontrado no carrinho.");
    }

    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundError("Produto não encontrado.");
    }
    if (!product.active) {
      throw new BusinessError("Produto indisponível.");
    }
    if (quantity > product.quantity) {
      throw new BusinessError(
        `Quantidade solicitada (${quantity}) excede o estoque disponível (${product.quantity}).`
      );
    }

    await this.cartRepository.updateItemQuantity(item.id, quantity);
    return this.getCart(buyer);
  }

  async removeItem(
    buyer: { id: string; role: string },
    productIdValue: string
  ) {
    this.ensureClient(buyer.role);
    const productId = Number(cartProductIdSchema.parse(productIdValue));

    const cart = await this.cartRepository.findWithItemsByUserId(buyer.id);
    if (!cart) {
      throw new NotFoundError("Carrinho não encontrado.");
    }

    const item = cart.items.find((cartItem) => cartItem.productId === productId);
    if (!item) {
      throw new NotFoundError("Item não encontrado no carrinho.");
    }

    await this.cartRepository.deleteItem(item.id);
    return this.getCart(buyer);
  }

  async clearCart(buyer: { id: string; role: string }) {
    this.ensureClient(buyer.role);
    await this.cartRepository.deleteByUserId(buyer.id);
    return { items: [], subtotal: 0, total: 0 };
  }

  private ensureClient(role: string) {
    if (role !== "client") {
      throw new ForbiddenError("Somente compradores podem utilizar o carrinho.");
    }
  }

  private toResponse(cart: CartWithProducts) {
    if (!cart) {
      return { items: [], subtotal: 0, total: 0 };
    }

    const items = cart.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      product: {
        id: item.product.id,
        name: item.product.name,
        price: Number(item.product.price),
        image: item.product.image,
        quantity: item.product.quantity,
        active: item.product.active,
        available: item.product.active && item.product.quantity > 0,
      },
      subtotal: Number(item.product.price) * item.quantity,
    }));

    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    return { items, subtotal, total: subtotal };
  }
}
