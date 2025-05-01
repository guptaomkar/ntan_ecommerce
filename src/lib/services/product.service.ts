import { BaseService } from './base.service';
import Product, { IProduct } from '../models/product.model';
import { UserRole } from '../models';

export class ProductService extends BaseService<IProduct> {
  constructor() {
    super(Product, 'products');
  }

  /**
   * Create a new product
   * Only sellers (admin) and company users can create products
   */
  async createProduct(productData: Partial<IProduct>, userRole: UserRole, userId: string, userEmail: string): Promise<IProduct> {
    // Check if user has appropriate role
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Only sellers and company users can create products');
    }

    // Add creator's email to product data
    const completeProductData: Partial<IProduct> = {
      ...productData,
      createdBy: userEmail,
    };

    // Use the create method from the base service
    return await this.create(completeProductData, userRole, userId);
  }

  /**
   * Get products by category
   * All users can view products
   */
  async getProductsByCategory(categoryId: string, userRole: UserRole, userId?: string): Promise<IProduct[]> {
    // All users can see products, but with role-specific filtering
    const filter = { categoryId };
    return await this.find(filter, userRole, userId);
  }

  /**
   * Get products created by a specific seller
   * Admin users can only see their own products
   * Company users can see all products
   */
  async getProductsBySeller(sellerEmail: string, userRole: UserRole, userId?: string, userEmail?: string): Promise<IProduct[]> {
    // If admin user is trying to see another seller's products, deny
    if (userRole === UserRole.ADMIN && sellerEmail !== userEmail) {
      throw new Error('Access denied: Sellers can only view their own products');
    }

    const filter = { createdBy: sellerEmail };
    return await this.find(filter, userRole, userId);
  }

  /**
   * Update a product
   * Admin users can only update their own products
   * Company users can update any product
   */
  async updateProduct(productId: string, productData: Partial<IProduct>, userRole: UserRole, userId: string, userEmail: string): Promise<IProduct | null> {
    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    // Check if user is allowed to update this product
    if (userRole === UserRole.ADMIN && product.createdBy !== userEmail) {
      throw new Error('Access denied: Sellers can only update their own products');
    }

    // Prevent updating createdBy field
    const { createdBy, ...updateData } = productData as any;

    // Use updateById from base service
    return await this.updateById(productId, updateData, userRole, userId);
  }

  /**
   * Delete a product
   * Admin users can only delete their own products
   * Company users can delete any product
   */
  async deleteProduct(productId: string, userRole: UserRole, userId: string, userEmail: string): Promise<IProduct | null> {
    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    // Check if user is allowed to delete this product
    if (userRole === UserRole.ADMIN && product.createdBy !== userEmail) {
      throw new Error('Access denied: Sellers can only delete their own products');
    }

    // Use deleteById from base service
    return await this.deleteById(productId, userRole, userId);
  }

  /**
   * Search products by name or description
   * All users can search products
   */
  async searchProducts(query: string, userRole: UserRole, userId?: string): Promise<IProduct[]> {
    const filter = {
      $text: { $search: query }
    };

    return await this.find(filter, userRole, userId);
  }

  /**
   * Get featured products (on sale or new)
   * All users can see featured products
   */
  async getFeaturedProducts(userRole: UserRole, userId?: string): Promise<IProduct[]> {
    const filter = {
      $or: [
        { isNew: true },
        { isSale: true }
      ]
    };

    return await this.find(filter, userRole, userId);
  }
}