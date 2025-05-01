import { UserRole } from './models/user.model';
import { IUser } from './models/user.model';
import { IOrder } from './models/order.model';
import { IProduct } from './models/product.model';
import { IPayment } from './models/payment.model';
import mongoose from 'mongoose';

/**
 * Access control helper to enforce role-based permissions
 */
export class AccessControl {
  
  /**
   * Determine if a user can access orders
   */
  static canAccessOrder(user: IUser, order: IOrder): boolean {
    // Company users can access all orders
    if (user.role === UserRole.COMPANY) {
      return true;
    }
    
    // Admin users can access orders that contain their products
    if (user.role === UserRole.ADMIN) {
      // Check if any item in the order is from this seller
      return order.items.some(item => 
        item.sellerId.toString() === user._id.toString()
      );
    }
    
    // Regular users can access only their own orders
    return order.userId.toString() === user._id.toString();
  }

  /**
   * Determine if a user can access a product
   */
  static canAccessProduct(user: IUser, product: IProduct, action: 'view' | 'edit' | 'delete'): boolean {
    // Anyone can view active products
    if (action === 'view' && product.status === 'active') {
      return true;
    }
    
    // Company users can access all products
    if (user.role === UserRole.COMPANY) {
      return true;
    }
    
    // Admin users can only edit/delete their own products
    if (user.role === UserRole.ADMIN) {
      return product.createdBy.toString() === user._id.toString();
    }
    
    // Regular users cannot edit/delete any products
    return false;
  }

  /**
   * Determine if a user can access payment data
   */
  static canAccessPayment(user: IUser, payment: IPayment): boolean {
    // Company users can access all payments
    if (user.role === UserRole.COMPANY) {
      return true;
    }
    
    // Admin users can access payments for orders containing their products
    if (user.role === UserRole.ADMIN) {
      return payment.sellerId.toString() === user._id.toString();
    }
    
    // Regular users cannot access payment details directly
    // (They access it through their orders)
    return false;
  }

  /**
   * Determine if a user can access another user's data
   */
  static canAccessUserData(currentUser: IUser, targetUserId: string | mongoose.Types.ObjectId): boolean {
    const targetId = targetUserId.toString();
    
    // Users can always access their own data
    if (currentUser._id.toString() === targetId) {
      return true;
    }
    
    // Company users can access all user data
    if (currentUser.role === UserRole.COMPANY) {
      return true;
    }
    
    // Admin users cannot access other users' data directly
    // (They get limited info through orders)
    return false;
  }

  /**
   * Determine if a user can access seller applications
   */
  static canAccessSellerApplications(user: IUser, applicationUserId?: string | mongoose.Types.ObjectId): boolean {
    // Company users can access all seller applications
    if (user.role === UserRole.COMPANY) {
      return true;
    }
    
    // Users can access their own seller applications
    if (applicationUserId && applicationUserId.toString() === user._id.toString()) {
      return true;
    }
    
    return false;
  }

  /**
   * Determine if a user can manage categories
   */
  static canManageCategories(user: IUser): boolean {
    // Only company users can manage categories
    return user.role === UserRole.COMPANY;
  }

  /**
   * Filter orders based on user's role and permissions
   */
  static filterAccessibleOrders(user: IUser, orders: IOrder[]): IOrder[] {
    if (user.role === UserRole.COMPANY) {
      // Company users can see all orders
      return orders;
    } else if (user.role === UserRole.ADMIN) {
      // Admin/Seller users can only see orders containing their products
      return orders.filter(order => 
        order.items.some(item => item.sellerId.toString() === user._id.toString())
      );
    } else {
      // Regular users can only see their own orders
      return orders.filter(order => order.userId.toString() === user._id.toString());
    }
  }

  /**
   * Filter products based on user's role and permissions
   */
  static filterAccessibleProducts(user: IUser, products: IProduct[]): IProduct[] {
    if (user.role === UserRole.COMPANY) {
      // Company users can see all products
      return products;
    } else if (user.role === UserRole.ADMIN) {
      // Admin/Seller users can only see their own products
      return products.filter(product => product.createdBy.toString() === user._id.toString());
    } else {
      // Regular users can only see active products
      return products.filter(product => product.status === 'active');
    }
  }

  /**
   * Filter payments based on user's role and permissions
   */
  static filterAccessiblePayments(user: IUser, payments: IPayment[]): IPayment[] {
    if (user.role === UserRole.COMPANY) {
      // Company users can see all payments
      return payments;
    } else if (user.role === UserRole.ADMIN) {
      // Admin/Seller users can only see payments for their products
      return payments.filter(payment => payment.sellerId.toString() === user._id.toString());
    } else {
      // Regular users cannot directly access payment data
      return [];
    }
  }
}

/**
 * Role-based access control definitions
 * 
 * This defines what resources each role can access
 */
export const rolePermissions = {
  // Regular User Permissions
  [UserRole.USER]: {
    profile: {
      read: ['self'],
      update: ['self'],
    },
    products: {
      read: ['all'],
      create: [],
      update: [],
      delete: [],
    },
    categories: {
      read: ['all'],
      create: [],
      update: [],
      delete: [],
    },
    orders: {
      read: ['self'],
      create: ['self'],
      update: [],
      cancel: ['self'],
    },
    reviews: {
      read: ['all'],
      create: ['self'],
      update: ['self'],
      delete: ['self'],
    },
    notifications: {
      read: ['self'],
      update: ['self'],
    },
    wishlist: {
      read: ['self'],
      update: ['self'],
    },
    sellerApplications: {
      create: ['self'],
      read: ['self'],
    },
    payments: {
      read: ['self'],
      create: ['self'],
    },
  },

  // Admin/Seller Permissions
  [UserRole.ADMIN]: {
    profile: {
      read: ['self'],
      update: ['self'],
    },
    products: {
      read: ['all', 'created'],
      create: ['own'],
      update: ['created'],
      delete: ['created'],
    },
    categories: {
      read: ['all'],
      create: [],
      update: [],
      delete: [],
    },
    orders: {
      read: ['related'],
      create: [],
      update: ['related'],
      cancel: ['related'],
    },
    reviews: {
      read: ['all', 'related'],
      create: [],
      update: [],
      delete: [],
    },
    notifications: {
      read: ['self'],
      update: ['self'],
    },
    wishlist: {
      read: ['self'],
      update: ['self'],
    },
    dashboard: {
      access: ['admin'],
      analytics: ['own'],
    },
    payments: {
      read: ['related'],
      update: ['related'],
    },
  },

  // Company Admin Permissions
  [UserRole.COMPANY]: {
    profile: {
      read: ['self'],
      update: ['self'],
    },
    products: {
      read: ['all'],
      create: ['own'],
      update: ['all'],
      delete: ['all'],
    },
    categories: {
      read: ['all'],
      create: ['all'],
      update: ['all'],
      delete: ['all'],
    },
    orders: {
      read: ['all'],
      create: [],
      update: ['all'],
      cancel: ['all'],
    },
    reviews: {
      read: ['all'],
      create: [],
      update: [],
      delete: ['all'],
    },
    notifications: {
      read: ['self', 'all'],
      update: ['self', 'all'],
    },
    wishlist: {
      read: ['self'],
      update: ['self'],
    },
    dashboard: {
      access: ['admin', 'company'],
      analytics: ['all'],
    },
    sellerApplications: {
      read: ['all'],
      update: ['all'],
      approve: ['all'],
      reject: ['all'],
    },
    payments: {
      read: ['all'],
      update: ['all'],
    },
  },
};

/**
 * Check if a user has permission to perform an action on a resource
 * 
 * @param userRole - The role of the user
 * @param resource - The resource being accessed (e.g., 'products', 'orders')
 * @param action - The action being performed (e.g., 'read', 'create')
 * @param resourceOwnerId - The ID of the resource owner
 * @param userId - The ID of the user making the request
 * @returns boolean - Whether the user has permission
 */
export const hasPermission = (
  userRole: UserRole,
  resource: string,
  action: string,
  resourceOwnerId?: string,
  userId?: string
): boolean => {
  // If role doesn't exist, deny access
  if (!rolePermissions[userRole]) return false;
  
  // If resource doesn't exist for this role, deny access
  if (!rolePermissions[userRole][resource]) return false;
  
  // If action doesn't exist for this resource, deny access
  if (!rolePermissions[userRole][resource][action]) return false;
  
  const permissions = rolePermissions[userRole][resource][action];
  
  // Check specific permissions
  if (permissions.includes('all')) return true;
  
  if (permissions.includes('self') && resourceOwnerId === userId) return true;
  
  if (permissions.includes('created') && resourceOwnerId === userId) return true;
  
  if (permissions.includes('related')) {
    // Here we would implement logic to check if the resource is related to the user
    // For example, orders for products created by this admin/seller
    return true; // Simplified for now
  }
  
  if (permissions.includes('own')) return true;
  
  // If no permission matches, deny access
  return false;
};

/**
 * Higher-order function to create a middleware that checks for role-based permissions
 * 
 * @param resource - The resource being accessed
 * @param action - The action being performed
 * @returns Middleware function
 */
export const requirePermission = (resource: string, action: string) => {
  return (req: any, res: any, next: any) => {
    // Assume req.user contains the authenticated user with role
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    
    const { role, _id } = req.user;
    
    // Get the resource owner ID (typically from request parameters)
    const resourceOwnerId = req.params.userId || req.body.userId || null;
    
    if (hasPermission(role, resource, action, resourceOwnerId, _id.toString())) {
      // User has permission, proceed
      return next();
    }
    
    // Permission denied
    return res.status(403).json({ message: 'Access denied' });
  };
};