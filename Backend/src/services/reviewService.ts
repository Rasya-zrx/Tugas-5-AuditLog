import { getDb } from '../db/index.ts';
import { ReviewRepository } from '../repositories/reviewRepository.ts';
import { AuditService } from './auditService.ts';
import type { CreateReviewDto } from '../dtos/reviewDtos.ts';
import type { RequestAuditContext } from '../utils/requestContext.ts';

export interface ReviewAuditActor extends RequestAuditContext {
  userId: number;
  role: string;
}

export class ReviewService {
  private reviewRepository: ReviewRepository;
  private auditService: AuditService;

  constructor(
    reviewRepository: ReviewRepository = new ReviewRepository(),
    auditService: AuditService = new AuditService(),
  ) {
    this.reviewRepository = reviewRepository;
    this.auditService = auditService;
  }

  async getAllReviews() {
    return await this.reviewRepository.findAll();
  }

  async createReview(input: CreateReviewDto, auditActor?: ReviewAuditActor) {
    if (input.rating < 1 || input.rating > 5) {
      throw new Error('INVALID_RATING');
    }

    const db = await getDb();
    return await db.transaction(async (tx) => {
      const created = await this.reviewRepository.create(input, tx);
      if (!created) {
        throw new Error('REVIEW_CREATE_FAILED');
      }

      await this.auditService.recordAudit(
        {
          userId: auditActor?.userId ?? input.userId,
          action: 'CREATE_REVIEW',
          targetTable: 'REVIEWS',
          targetId: created.id,
          metadata: {
            role: auditActor?.role ?? 'customer',
            ip_address: auditActor?.ipAddress ?? 'unknown',
            user_agent: auditActor?.userAgent ?? 'unknown',
            result: 'success',
            stallId: input.stallId,
            rating: input.rating,
          },
        },
        tx,
      );

      return created;
    });
  }

  async deleteReview(id: number, auditActor?: ReviewAuditActor) {
    const db = await getDb();
    return await db.transaction(async (tx) => {
      const review = await this.reviewRepository.remove(id, tx);

      if (!review) {
        throw new Error('REVIEW_NOT_FOUND');
      }

      if (auditActor) {
        await this.auditService.recordAudit(
          {
            userId: auditActor.userId,
            action: 'DELETE_REVIEW',
            targetTable: 'REVIEWS',
            targetId: review.id,
            metadata: {
              role: auditActor.role,
              ip_address: auditActor.ipAddress,
              user_agent: auditActor.userAgent,
              result: 'success',
              stallId: review.stallId,
            },
          },
          tx,
        );
      }

      return review;
    });
  }
}
