import { BaseService } from './base.service';
import Category, { ICategory } from '../models/category.model';
import { UserRole } from '../models';

export class CategoryService extends BaseService<ICategory> {
  constructor() {
    super(Category, 'categories');
  }

  /**
   * Create a new category
   * Only company users can create categories
   */
  async createCategory(categoryData: Partial<ICategory>, userRole: UserRole, userId: string): Promise<ICategory> {
    // Check if user has appropriate role
    if (userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Only company users can create categories');
    }

    // Check if category with same name or path already exists
    const existingCategory = await Category.findOne({
      $or: [
        { name: categoryData.name },
        { path: categoryData.path }
      ]
    });

    if (existingCategory) {
      throw new Error('Category with this name or path already exists');
    }

    // Use the create method from base service
    return await this.create(categoryData, userRole, userId);
  }

  /**
   * Get all categories
   * All users can view categories
   */
  async getAllCategories(userRole: UserRole, userId?: string): Promise<ICategory[]> {
    // All users have permission to read categories
    return await this.find({}, userRole, userId);
  }

  /**
   * Update a category
   * Only company users can update categories
   */
  async updateCategory(categoryId: string, categoryData: Partial<ICategory>, userRole: UserRole, userId: string): Promise<ICategory | null> {
    // Check if user has appropriate role
    if (userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Only company users can update categories');
    }

    // Check if update would create a duplicate name or path
    if (categoryData.name || categoryData.path) {
      const existingCategory = await Category.findOne({
        $and: [
          { _id: { $ne: categoryId } },
          {
            $or: [
              { name: categoryData.name },
              { path: categoryData.path }
            ]
          }
        ]
      });

      if (existingCategory) {
        throw new Error('Category with this name or path already exists');
      }
    }

    // Use updateById from base service
    return await this.updateById(categoryId, categoryData, userRole, userId);
  }

  /**
   * Delete a category
   * Only company users can delete categories
   */
  async deleteCategory(categoryId: string, userRole: UserRole, userId: string): Promise<ICategory | null> {
    // Check if user has appropriate role
    if (userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Only company users can delete categories');
    }

    // Use deleteById from base service
    return await this.deleteById(categoryId, userRole, userId);
  }

  /**
   * Get a category by path
   * All users can view categories
   */
  async getCategoryByPath(path: string, userRole: UserRole, userId?: string): Promise<ICategory | null> {
    // All users have permission to read categories
    const categories = await this.find({ path }, userRole, userId);
    return categories.length > 0 ? categories[0] : null;
  }
}