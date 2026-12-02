import { NotFoundError } from "../errors/business-error";
import { ProductRepository } from "../repositories/product.repository";
import { UserRepository } from "../repositories/user.repository";
import { paginationQuerySchema } from "../validators/artisan.validator";

export interface ArtisanFilters {
  craft?: string;
  location?: string;
  region?: string;
}

export class ArtisanService {
  constructor(
    private readonly productRepository = new ProductRepository(),
    private readonly userRepository = new UserRepository()
  ) {}

  async list(filters: ArtisanFilters = {}) {
    return this.userRepository.listActiveArtisans(filters);
  }

  async getById(artisanId: string) {
    const artisan = await this.userRepository.findActiveArtisanById(artisanId);

    if (!artisan) {
      throw new NotFoundError("Artesão não encontrado.");
    }

    return artisan;
  }

  async getProducts(
    artisanId: string,
    pageValue?: string,
    limitValue?: string
  ) {
    await this.getById(artisanId);

    const pagination = paginationQuerySchema.parse({
      page: pageValue,
      limit: limitValue,
    });
    const page = pagination.page ? Number(pagination.page) : 1;
    const limit = Math.min(pagination.limit ? Number(pagination.limit) : 12, 24);
    const skip = (page - 1) * limit;
    const { products, total } =
      await this.productRepository.findActiveByArtisanId(
        artisanId,
        skip,
        limit
      );

    return {
      products: products.map((product) => ({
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
        available: product.active && product.quantity > 0,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

}
