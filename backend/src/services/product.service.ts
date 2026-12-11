import {
  CreateProductDto,
  StatusUpdateDto,
  StockUpdateDto,
  UpdateProductDto,
} from "../dto/product.dto";
import { ProductEntity } from "../entities/product.entity";
import { ForbiddenError, NotFoundError } from "../errors/business-error";
import {
  ProductRepository,
  UpdateProductInput,
} from "../repositories/product.repository";
import { UserRepository } from "../repositories/user.repository";
import {
  validateCreateProduct,
  validateStatusUpdate,
  validateStockUpdate,
  validateProductFilters,
  validateUpdateProduct,
  productIdSchema,
  requiredProductImageSchema,
  requiredProductLocationSchema,
} from "../validators/product.validator";
import { imageUploadSchema } from "../validators/image-upload.validator";
import { CACHE_KEYS, cache, invalidateCatalogCache } from "../config/cache";

export class ProductService {
  constructor(
    private readonly productRepository = new ProductRepository(),
    private readonly userRepository = new UserRepository()
  ) {}

  async create(
    artisan: { id: string; email: string; role: string },
    data: CreateProductDto,
    imageFile?: Express.Multer.File
  ) {
    if (artisan.role !== "artisan") {
      throw new ForbiddenError("Usuário sem permissão para cadastrar produtos.");
    }

    const validatedData = validateCreateProduct(data);
    const artisanUser = await this.userRepository.findById(artisan.id);

    if (!artisanUser) {
      throw new NotFoundError("Artesão não encontrado.");
    }

    const location = requiredProductLocationSchema.parse(
      validatedData.location || artisanUser.location?.trim() || ""
    );

    let image = validatedData.image;

    if (imageFile) {
      imageUploadSchema.parse(imageFile);

      image =
        `data:${imageFile.mimetype};base64,${imageFile.buffer.toString("base64")}`;
    } else {
      image = requiredProductImageSchema.parse(image);
    }

    const product = await this.productRepository.create({
      name: validatedData.name,
      price: validatedData.price,
      stars: 0,
      category: validatedData.category,
      technique: validatedData.technique,
      artisan: artisanUser.name,
      artisanId: artisan.id,
      location,
      region: validatedData.region ?? artisanUser.region,
      image,
      description: validatedData.description,
      story: validatedData.story,
      quantity: validatedData.quantity,
      active: true,
    });

    await invalidateCatalogCache();

    return {
      id: product.id,
      name: product.name,
      price: product.price,
      category: product.category,
      technique: product.technique,
      artisan: product.artisan,
      location: product.location,
      region: product.region,
      image: product.image,
      description: product.description,
      story: product.story,
      quantity: product.quantity,
      active: product.active,
      available: this.isAvailable(product.quantity, product.active),
      createdAt: product.createdAt,
    };
  }

  async listByArtisan(artisan: { id: string; email: string; role: string }) {
    if (artisan.role !== "artisan") {
      throw new ForbiddenError(
        "Usuário sem permissão para consultar estoque de produtos."
      );
    }

    const products = await this.productRepository.findByArtisanId(artisan.id);

    return products.map((product) => ({
      id: product.id,
      name: product.name,
      price: product.price,
      stars: product.stars,
      category: product.category,
      technique: product.technique,
      location: product.location,
      region: product.region,
      image: product.image,
      description: product.description,
      story: product.story,
      quantity: product.quantity,
      active: product.active,
      available: this.isAvailable(product.quantity, product.active),
    }));
  }

  /** Vitrine, busca e filtros com cache de leitura (uma chave por combinação de filtros). */
  async listCached(query: unknown) {
    const filters = validateProductFilters(query);
    return cache.getOrSet(CACHE_KEYS.productList(filters), () => this.list(filters));
  }

  /** Detalhe público do produto com cache de leitura. Produto inexistente não é cacheado. */
  async getPublicByIdCached(productId: string) {
    const parsedProductId = productIdSchema.parse(productId);
    return cache.getOrSet(CACHE_KEYS.productDetail(parsedProductId), () =>
      this.getPublicById(productId)
    );
  }

  async list(query: unknown) {
    const filters = validateProductFilters(query);
    const products = await this.productRepository.findActive(filters);

    return products.map((product) => ({
      id: product.id,
      name: product.name,
      price: product.price,
      stars: product.stars,
      category: product.category,
      technique: product.technique,
      artisan: product.artisan,
      artisanId: product.artisanId,
      location: product.location,
      region: product.region,
      image: product.image,
      description: product.description,
      story: product.story,
      quantity: product.quantity,
      active: product.active,
      available: this.isAvailable(product.quantity, product.active),
      availabilityStatus: this.isAvailable(product.quantity, product.active)
        ? "Disponível"
        : "Indisponível",
    }));
  }

  async getPublicById(productId: string) {
    const parsedProductId = productIdSchema.parse(productId);

    const product = await this.productRepository.findById(parsedProductId);

    if (!product || !product.active) {
      throw new NotFoundError("Produto não encontrado.");
    }

    if (product.artisanId) {
      const artisan = await this.userRepository.findById(product.artisanId);

      if (!artisan || artisan.role !== "artisan" || !artisan.active) {
        throw new NotFoundError("Produto não encontrado.");
      }
    }

    return {
      id: product.id,
      name: product.name,
      price: product.price,
      stars: product.stars,
      category: product.category,
      technique: product.technique,
      artisan: product.artisan,
      artisanId: product.artisanId,
      location: product.location,
      region: product.region,
      image: product.image,
      description: product.description,
      story: product.story,
      quantity: product.quantity,
      active: product.active,
      available: this.isAvailable(product.quantity, product.active),
      availabilityStatus: this.isAvailable(product.quantity, product.active)
        ? "Disponível"
        : "Indisponível",
    };
  }

  async getStock(
    artisan: { id: string; email: string; role: string },
    productId: string
  ) {
    if (artisan.role !== "artisan") {
      throw new ForbiddenError(
        "Usuário sem permissão para consultar estoque de produtos."
      );
    }

    const parsedProductId = productIdSchema.parse(productId);

    const product = await this.productRepository.findById(parsedProductId);

    if (!product) {
      throw new NotFoundError("Produto não encontrado.");
    }

    if (product.artisanId !== artisan.id) {
      throw new ForbiddenError("Você não tem permissão para acessar este produto.");
    }

    return {
      id: product.id,
      name: product.name,
      quantity: product.quantity,
      active: product.active,
      available: this.isAvailable(product.quantity, product.active),
    };
  }

  async update(
    artisan: { id: string; email: string; role: string },
    productId: string,
    data: UpdateProductDto
  ) {
    this.ensureArtisanCanUpdate(artisan.role);

    const product = await this.findOwnedProduct(artisan.id, productId);
    const validatedData = validateUpdateProduct(data);

    return this.persistProductUpdate(
      product.id,
      artisan.id,
      validatedData
    );
  }

  async updateStatus(
    artisan: { id: string; email: string; role: string },
    productId: string,
    data: StatusUpdateDto
  ) {
    this.ensureArtisanCanUpdate(artisan.role);

    const product = await this.findOwnedProduct(artisan.id, productId);
    const active = validateStatusUpdate(data);

    return this.persistProductUpdate(
      product.id,
      artisan.id,
      { active }
    );
  }

  async updateStock(
    artisan: { id: string; email: string; role: string },
    productId: string,
    data: StockUpdateDto
  ) {
    this.ensureArtisanCanUpdate(artisan.role);

    const product = await this.findOwnedProduct(artisan.id, productId);
    const quantity = validateStockUpdate(data);

    return this.persistProductUpdate(
      product.id,
      artisan.id,
      { quantity }
    );
  }

  private ensureArtisanCanUpdate(role: string) {
    if (role !== "artisan") {
      throw new ForbiddenError("Usuário sem permissão para alterar produtos.");
    }
  }

  private async findOwnedProduct(artisanId: string, productId: string) {
    const parsedProductId = productIdSchema.parse(productId);

    const product = await this.productRepository.findById(parsedProductId);

    if (!product) {
      throw new NotFoundError("Produto não encontrado.");
    }

    if (product.artisanId !== artisanId) {
      throw new ForbiddenError("Você não tem permissão para alterar este produto.");
    }

    return product;
  }

  private toUpdateResponse(product: ProductEntity) {
    return {
      id: product.id,
      name: product.name,
      price: product.price,
      category: product.category,
      technique: product.technique,
      artisan: product.artisan,
      location: product.location,
      region: product.region,
      image: product.image,
      description: product.description,
      story: product.story,
      quantity: product.quantity,
      active: product.active,
      available: this.isAvailable(product.quantity, product.active),
      updatedAt: product.updatedAt,
    };
  }

  private isAvailable(quantity: number, active: boolean) {
    return quantity > 0 && active;
  }

  private async persistProductUpdate(
    productId: number,
    artisanId: string,
    data: UpdateProductInput
  ) {
    const updatedProduct =
      await this.productRepository.updateByIdAndArtisanId(
        productId,
        artisanId,
        data
      );

    if (!updatedProduct) {
      throw new ForbiddenError(
        "Você não tem permissão para alterar este produto."
      );
    }

    await invalidateCatalogCache();

    return this.toUpdateResponse(updatedProduct);
  }
}
