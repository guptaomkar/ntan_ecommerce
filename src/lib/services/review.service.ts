import { BaseService } from './base.service';
import Review, { IReview } from '../models/review.model';
import Product from '../models/product.model';
import Order from '../models/order.model';
import { NotificationService } from './notification.service';
import { UserRole, NotificationType } from '../models';

export class ReviewService extends BaseService<IReview> {
  private notificationService: NotificationService;

  constructor() {
    super(Review, 'reviews');
    this.notificationService = new NotificationService();
  }

  /**
   * Create a new product review
   * Users can only review products they've purchased
   */
  async createReview(reviewData: {
    productId: string;
    userId: string;
    rating: number;
    comment: string;
    images?: string[];
  }, userRole: UserRole, requestUserId: string): Promise<IReview> {
    // Check if user is creating a review for themselves
    if (reviewData.userId !== requestUserId) {
      throw new Error('Access denied: Users can only create reviews for themselves');
    }

    // Check if product exists
    const product = await Product.findById(reviewData.productId);
    if (!product) {
      throw new Error('Product not found');
    }

    // In a production app, verify that user has purchased the product
    const hasPurchased = await this.verifyUserPurchased(reviewData.userId, reviewData.productId);
    if (!hasPurchased) {
      throw new Error('You can only review products you have purchased');
    }

    // Check if user has already reviewed this product
    const existingReview = await Review.findOne({
      productId: reviewData.productId,
      userId: reviewData.userId
    });

    if (existingReview) {
      throw new Error('You have already reviewed this product');
    }

    // Create the review
    const review = {
      productId: reviewData.productId,
      userId: reviewData.userId,
      rating: reviewData.rating,
      comment: reviewData.comment,
      images: reviewData.images || []
    };

    const createdReview = await this.create(review, userRole, requestUserId);

    // Update product average rating
    await this.updateProductRating(reviewData.productId);

    // Notify the seller about the new review
    if (product.createdBy) {
      // In a real app, get the seller's user ID from their email
      // For now, this is just a placeholder
      // const sellerId = await this.getUserIdFromEmail(product.createdBy);
      // if (sellerId) {
      //   await this.notificationService.createNotification(
      //     sellerId,
      //     NotificationType.REVIEW,
      //     `New review for your product: ${product.name}`,
      //     reviewData.productId,
      //     userRole,
      //     requestUserId
      //   );
      // }
    }

    return createdReview;
  }

  /**
   * Update a product review
   * Users can only update their own reviews
   */
  async updateReview(reviewId: string, reviewData: {
    rating?: number;
    comment?: string;
    images?: string[];
  }, userRole: UserRole, userId: string): Promise<IReview | null> {
    // Get the review
    const review = await this.findById(reviewId, userRole, userId);
    if (!review) {
      throw new Error('Review not found');
    }

    // Check if user owns the review
    if (review.userId.toString() !== userId) {
      throw new Error('Access denied: Users can only update their own reviews');
    }

    // Update the review
    const updatedReview = await this.updateById(reviewId, reviewData, userRole, userId);

    // If rating changed, update product average rating
    if (reviewData.rating && reviewData.rating !== review.rating) {
      await this.updateProductRating(review.productId.toString());
    }

    return updatedReview;
  }

  /**
   * Delete a product review
   * Users can delete their own reviews
   * Admins can delete reviews for their products
   * Company can delete any review
   */
  async deleteReview(reviewId: string, userRole: UserRole, userId: string, userEmail?: string): Promise<IReview | null> {
    // Get the review
    const review = await this.findById(reviewId, userRole, userId);
    if (!review) {
      throw new Error('Review not found');
    }

    // Check permissions
    if (userRole === UserRole.USER && review.userId.toString() !== userId) {
      throw new Error('Access denied: Users can only delete their own reviews');
    } else if (userRole === UserRole.ADMIN) {
      // Check if admin owns the product
      const product = await Product.findById(review.productId);
      if (!product || product.createdBy !== userEmail) {
        throw new Error('Access denied: Admins can only delete reviews for their own products');
      }
    }

    // Delete the review
    const deletedReview = await this.deleteById(reviewId, userRole, userId);

    // Update product average rating
    if (deletedReview) {
      await this.updateProductRating(review.productId.toString());
    }

    return deletedReview;
  }

  /**
   * Get reviews for a specific product
   * All users can see product reviews
   */
  async getProductReviews(productId: string, userRole: UserRole, userId?: string): Promise<IReview[]> {
    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    // Get reviews for this product
    return await this.find({ productId }, userRole, userId);
  }

  /**
   * Get reviews created by a specific user
   * Users can only see their own reviews unless they're company
   */
  async getUserReviews(userIdToView: string, userRole: UserRole, requestUserId: string): Promise<IReview[]> {
    // Regular users can only see their own reviews
    if (userRole === UserRole.USER && userIdToView !== requestUserId) {
      throw new Error('Access denied: Users can only view their own reviews');
    }

    // Get reviews by this user
    return await this.find({ userId: userIdToView }, userRole, requestUserId);
  }

  /**
   * Check if a user has purchased a product before allowing review
   * This is a simplified version - in a real app, we'd query the orders collection
   */
  private async verifyUserPurchased(userId: string, productId: string): Promise<boolean> {
    // Find orders by this user containing this product
    const orders = await Order.find({
      userId: userId,
      'items.id': productId
    });

    // User has purchased if they have at least one order with this product
    return orders.length > 0;
  }

  /**
   * Update a product's average rating based on all reviews
   */
  private async updateProductRating(productId: string): Promise<void> {
    // Get all reviews for this product
    const reviews = await Review.find({ productId });

    // Calculate average rating
    let totalRating = 0;
    for (const review of reviews) {
      totalRating += review.rating;
    }

    const averageRating = reviews.length > 0
      ? Math.round((totalRating / reviews.length) * 10) / 10 // Round to 1 decimal
      : 5; // Default rating if no reviews

    // Update product rating
    await Product.findByIdAndUpdate(productId, { rating: averageRating });
  }
}