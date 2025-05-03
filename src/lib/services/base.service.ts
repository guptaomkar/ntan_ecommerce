import mongoose, { Document, Model } from 'mongoose';
import { hasPermission } from '../accessControl';
import { UserRole } from '../models';

/**
 * Base service class for common database operations
 * Provides CRUD operations with permission checks
 */
export class BaseService<T extends Document> {
  protected model: Model<T>;
  protected resource: string;

  constructor(model: Model<T>, resource: string) {
    this.model = model;
    this.resource = resource;
  }

  /**
   * Create a new document
   */
  async create(data: Partial<T>, userRole: UserRole, userId?: string): Promise<T> {
    // Check if user has permission to create this resource
    if (!hasPermission(userRole, this.resource, 'create', null, userId)) {
      throw new Error(`Access denied: Cannot create ${this.resource}`);
    }

    const document = new this.model(data);
    return await document.save();
  }

  /**
   * Find a document by ID
   */
  async findById(id: string, userRole: UserRole, userId?: string): Promise<T | null> {
    // Check if user has permission to read this resource
    if (!hasPermission(userRole, this.resource, 'read', id, userId)) {
      throw new Error(`Access denied: Cannot read ${this.resource}`);
    }

    return await this.model.findById(id);
  }

  /**
   * Find many documents with filters
   */
  async find(filter: object, userRole: UserRole, userId?: string): Promise<T[]> {
    // Check if user has permission to read this resource
    if (!hasPermission(userRole, this.resource, 'read', null, userId)) {
      throw new Error(`Access denied: Cannot read ${this.resource}`);
    }

    // Apply role-based filtering
    const finalFilter = this.applyRoleBasedFilters(filter, userRole, userId);
    return await this.model.find(finalFilter);
  }

  /**
   * Update a document by ID
   */
  async updateById(id: string, data: Partial<T>, userRole: UserRole, userId?: string): Promise<T | null> {
    // Check if user has permission to update this resource
    if (!hasPermission(userRole, this.resource, 'update', id, userId)) {
      throw new Error(`Access denied: Cannot update ${this.resource}`);
    }

    return await this.model.findByIdAndUpdate(id, data, { new: true });
  }

  /**
   * Delete a document by ID
   */
  async deleteById(id: string, userRole: UserRole, userId?: string): Promise<T | null> {
    // Check if user has permission to delete this resource
    if (!hasPermission(userRole, this.resource, 'delete', id, userId)) {
      throw new Error(`Access denied: Cannot delete ${this.resource}`);
    }

    return await this.model.findByIdAndDelete(id);
  }

  /**
   * Apply role-based filters to queries
   * For example, regular users can only see their own orders
   */
  protected applyRoleBasedFilters(filter: object, userRole: UserRole, userId?: string): object {
    let finalFilter = { ...filter };

    // Apply role-specific filters
    switch (userRole) {
      case UserRole.USER:
        // Users can only see their own data for most resources
        if (this.resource === 'orders' || this.resource === 'notifications' || this.resource === 'wishlist') {
          finalFilter = { ...finalFilter, userId };
        }
        break;
        
      case UserRole.ADMIN:
        // Admins can see their own data and data related to their products
        if (this.resource === 'products') {
          finalFilter = { ...finalFilter, createdBy: userId };
        } else if (this.resource === 'orders') {
          // For orders, we would need to join with products to filter by admin
          // This is a simplified version
          // finalFilter = { ...finalFilter, 'items.createdBy': userId };
        }
        break;
        
      case UserRole.COMPANY:
        // Company users can see all data
        break;
    }

    return finalFilter;
  }
}