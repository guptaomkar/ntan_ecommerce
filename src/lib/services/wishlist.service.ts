import { BaseService } from './base.service';
import Wishlist, { IWishlist } from '../models/wishlist.model';
import Product from '../models/product.model';
import { UserRole } from '../models';

export class WishlistService extends BaseService<IWishlist> {
  constructor() {
    super(Wishlist, 'wishlist');
  }

  /**
   * Get or create a user's wishlist
   * Users can only access their own wishlist
   */
  async getOrCreateWishlist(userId: string, userRole: UserRole, requestUserId: string): Promise<IWishlist> {
    // Users can only access their own wishlist
    if (userId !== requestUserId) {
      throw new Error('Access denied: Users can only access their own wishlist');
    }

    // Try to find existing wishlist
    const existingWishlists = await this.find({ userId }, userRole, requestUserId);
    
    if (existingWishlists.length > 0) {
      return existingWishlists[0];
    }

    // Create new wishlist if none exists
    const newWishlist = {
      userId,
      productIds: []
    };

    return await this.create(newWishlist, userRole, requestUserId);
  }

  /**
   * Add a product to wishlist
   * Users can only modify their own wishlist
   */
  async addToWishlist(userId: string, productId: string, userRole: UserRole, requestUserId: string): Promise<IWishlist | null> {
    // Users can only modify their own wishlist
    if (userId !== requestUserId) {
      throw new Error('Access denied: Users can only modify their own wishlist');
    }

    // Verify that the product exists
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    // Get or create wishlist
    const wishlist = await this.getOrCreateWishlist(userId, userRole, requestUserId);

    // Check if product is already in wishlist
    if (wishlist.productIds.some(id => id.toString() === productId)) {
      return wishlist; // Product already in wishlist
    }

    // Add product to wishlist
    wishlist.productIds.push(productId as any);
    await wishlist.save();

    return wishlist;
  }

  /**
   * Remove a product from wishlist
   * Users can only modify their own wishlist
   */
  async removeFromWishlist(userId: string, productId: string, userRole: UserRole, requestUserId: string): Promise<IWishlist | null> {
    // Users can only modify their own wishlist
    if (userId !== requestUserId) {
      throw new Error('Access denied: Users can only modify their own wishlist');
    }

    // Get the wishlist
    const wishlist = await this.getOrCreateWishlist(userId, userRole, requestUserId);

    // Remove product from wishlist
    wishlist.productIds = wishlist.productIds.filter(id => id.toString() !== productId);
    await wishlist.save();

    return wishlist;
  }

  /**
   * Clear the entire wishlist
   * Users can only modify their own wishlist
   */
  async clearWishlist(userId: string, userRole: UserRole, requestUserId: string): Promise<IWishlist | null> {
    // Users can only modify their own wishlist
    if (userId !== requestUserId) {
      throw new Error('Access denied: Users can only modify their own wishlist');
    }

    // Get the wishlist
    const wishlist = await this.getOrCreateWishlist(userId, userRole, requestUserId);

    // Clear the wishlist
    wishlist.productIds = [];
    await wishlist.save();

    return wishlist;
  }

  /**
   * Check if a product is in the user's wishlist
   * Users can only check their own wishlist
   */
  async isInWishlist(userId: string, productId: string, userRole: UserRole, requestUserId: string): Promise<boolean> {
    // Users can only check their own wishlist
    if (userId !== requestUserId) {
      throw new Error('Access denied: Users can only check their own wishlist');
    }

    // Get the wishlist
    const wishlist = await this.getOrCreateWishlist(userId, userRole, requestUserId);

    // Check if product is in wishlist
    return wishlist.productIds.some(id => id.toString() === productId);
  }

  /**
   * Get all products in a user's wishlist with populated product details
   * Users can only view their own wishlist
   */
  async getWishlistProducts(userId: string, userRole: UserRole, requestUserId: string): Promise<any[]> {
    // Users can only view their own wishlist
    if (userId !== requestUserId) {
      throw new Error('Access denied: Users can only view their own wishlist');
    }

    // Get the wishlist
    const wishlist = await Wishlist.findOne({ userId }).populate('productIds');

    // Return the populated products or an empty array
    return wishlist ? wishlist.productIds : [];
  }
}