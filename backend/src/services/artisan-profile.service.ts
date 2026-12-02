import { UpdateArtisanProfileDto } from "../dto/artisan-profile.dto";
import { ForbiddenError, NotFoundError } from "../errors/business-error";
import { ProductRepository } from "../repositories/product.repository";
import { UserRepository } from "../repositories/user.repository";
import {
  paginationQuerySchema,
} from "../validators/artisan.validator";
import { updateArtisanProfileRequestSchema } from "../validators/user.validator";
import { imageUploadSchema } from "../validators/image-upload.validator";

export class ArtisanProfileService {
  constructor(
    private readonly userRepository = new UserRepository(),
    private readonly productRepository = new ProductRepository()
  ) {}

  async getPublicProfile(artisanId: string, pageValue?: string, limitValue?: string) {
    const artisan =
      await this.userRepository.findActiveArtisanProfileById(artisanId);

    if (!artisan) {
      throw new NotFoundError("Artesão não encontrado.");
    }

    const pagination = paginationQuerySchema.parse({
      page: pageValue,
      limit: limitValue,
    });
    const page = pagination.page ? Number(pagination.page) : 1;
    const limit = pagination.limit ? Number(pagination.limit) : 12;
    const boundedLimit = Math.min(limit, 24);
    const skip = (page - 1) * boundedLimit;

    const { products, total } =
      await this.productRepository.findActiveByArtisanId(
        artisanId,
        skip,
        boundedLimit
      );

    return {
      artisan: {
        id: artisan.id,
        name: artisan.name,
        avatarUrl: artisan.avatarUrl,
        photo: artisan.avatarUrl,
        biography: artisan.quote,
        quote: artisan.quote,
        location: artisan.location,
        culturalSeal: artisan.culturalSeal,
        craft: artisan.craft,
        region: artisan.region,
        polo: artisan.polo,
        craftYears: artisan.craftYears,
        totalWorks: artisan.totalWorks ?? 0,
        bio: artisan.bio,
        culturalHistory: artisan.culturalHistory,
        techniques: artisan.techniques,
        materials: artisan.materials,
      },
      products: products.map((product) => ({
        id: product.id,
        name: product.name,
        price: Number(product.price),
        stars: Number(product.stars),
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
        limit: boundedLimit,
        total,
        totalPages: Math.ceil(total / boundedLimit),
      },
    };
  }

  async updateProfile(
    user: { id: string; role: string },
    data: UpdateArtisanProfileDto,
    avatarFile?: Express.Multer.File
  ) {
    if (user.role !== "artisan") {
      throw new ForbiddenError("Somente artesãos podem editar este perfil.");
    }

    data = updateArtisanProfileRequestSchema.parse({
      profile: data,
      hasAvatarFile: Boolean(avatarFile),
    }).profile;

    const updates: {
      avatarUrl?: string;
      bio?: string;
      culturalHistory?: string;
      quote?: string;
      craft?: string;
      craftYears?: string;
      location?: string;
      polo?: string;
      region?: string;
      techniques?: string[];
      materials?: string[];
      culturalSeal?: boolean;
    } = {};

    const listValue = (value?: string[] | string) =>
      Array.isArray(value)
        ? value.map((item) => item.trim()).filter(Boolean)
        : value
          ? value.split(",").map((item) => item.trim()).filter(Boolean)
          : [];

    if (data.bio !== undefined) updates.bio = data.bio.trim();
    if (data.culturalHistory !== undefined) updates.culturalHistory = data.culturalHistory.trim();
    if (data.craft !== undefined) updates.craft = data.craft.trim();
    if (data.craftYears !== undefined) updates.craftYears = data.craftYears.trim();
    if (data.polo !== undefined) updates.polo = data.polo.trim();
    if (data.region !== undefined) updates.region = data.region.trim();
    if (data.techniques !== undefined) updates.techniques = listValue(data.techniques);
    if (data.materials !== undefined) updates.materials = listValue(data.materials);

    if (data.quote !== undefined) {
      updates.quote = data.quote.trim();
    }

    if (data.location !== undefined) {
      const location = data.location.trim();

      updates.location = location;
    }

    if (data.culturalSeal !== undefined) {
      updates.culturalSeal = data.culturalSeal === true;
    }

    if (avatarFile) {
      imageUploadSchema.parse(avatarFile);

      updates.avatarUrl =
        `data:${avatarFile.mimetype};base64,${avatarFile.buffer.toString("base64")}`;
    } else if (data.avatarUrl !== undefined) {
      const avatarUrl = data.avatarUrl.trim();
      updates.avatarUrl = avatarUrl;
    }

    const artisan = await this.userRepository.updateArtisanProfile(user.id, {
        avatarUrl: updates.avatarUrl,
        bio: updates.bio,
        culturalHistory: updates.culturalHistory,
        quote: updates.quote,
        craft: updates.craft,
        craftYears: updates.craftYears,
        location: updates.location,
        polo: updates.polo,
        region: updates.region,
        techniques: updates.techniques,
        materials: updates.materials,
        culturalSeal: updates.culturalSeal,
    });

    return {
      id: artisan.id,
      name: artisan.name,
      avatarUrl: artisan.avatarUrl,
      quote: artisan.quote,
      bio: artisan.bio,
      culturalHistory: artisan.culturalHistory,
      craft: artisan.craft,
      craftYears: artisan.craftYears,
      location: artisan.location,
      polo: artisan.polo,
      region: artisan.region,
      techniques: artisan.techniques,
      materials: artisan.materials,
      totalWorks: artisan.totalWorks ?? 0,
      culturalSeal: artisan.culturalSeal,
    };
  }

}
