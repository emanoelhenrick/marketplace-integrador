import { invalidateCatalogCache } from "../config/cache";
import { CreateReviewDto } from "../dto/review.dto";
import { BusinessError, ForbiddenError, NotFoundError } from "../errors/business-error";
import { ProductRepository } from "../repositories/product.repository";
import { ReviewRepository } from "../repositories/review.repository";
import { TransactionRepository } from "../repositories/transaction.repository";
import { reviewDetailsSchema } from "../validators/review.validator";

export class ReviewService {
  constructor(
    private readonly reviewRepository = new ReviewRepository(),
    private readonly productRepository = new ProductRepository(),
    private readonly transactionRepository = new TransactionRepository()
  ) {}

  async create(
    buyer: { id: string; email: string; role: string },
    productId: number,
    data: CreateReviewDto
  ) {
    if (buyer.role !== "client") {
      throw new ForbiddenError("Somente compradores podem avaliar produtos.");
    }

    const { rating, comment, orderId } = reviewDetailsSchema.parse(data);

    const product = await this.productRepository.findById(productId);

    if (!product) {
      throw new NotFoundError("Produto não encontrado.");
    }

    const existingReview = await this.reviewRepository.findByUserAndProduct(
      buyer.id,
      productId
    );

    if (existingReview) {
      throw new BusinessError("Você já avaliou este produto.");
    }

    const eligibleOrder = await this.reviewRepository.findEligibleOrder(
      buyer.id,
      productId,
      orderId
    );

    if (!eligibleOrder) {
      throw new ForbiddenError(
        "Você só pode avaliar produtos incluídos em uma compra aprovada."
      );
    }

    const result = await this.transactionRepository.execute(async (tx) => {
      const review = await this.reviewRepository.create(
        {
          rating,
          comment,
          userId: buyer.id,
          productId,
          orderId: eligibleOrder.id,
        },
        tx
      );

      const average = await this.reviewRepository.recalculateProductAverage(
        productId,
        tx
      );

      return {
        review,
        averageRating: Number(average.toFixed(1)),
      };
    });

    // A nota média do produto mudou: a vitrine e o detalhe precisam refletir.
    await invalidateCatalogCache();

    return result;
  }

  async listByProduct(productId: number) {
    const product = await this.productRepository.findById(productId);

    if (!product) {
      throw new NotFoundError("Produto não encontrado.");
    }

    const reviews = await this.reviewRepository.findByProductId(productId);
    const averageRating = reviews.length
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : 0;

    return {
      averageRating: Number(averageRating.toFixed(1)),
      totalReviews: reviews.length,
      reviews: reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
        user: review.user,
      })),
    };
  }

}
