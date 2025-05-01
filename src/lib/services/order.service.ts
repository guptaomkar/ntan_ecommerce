import { BaseService } from './base.service';
import Order, { IOrder } from '../models/order.model';
import Product from '../models/product.model';
import { OrderStatus, UserRole } from '../models';
import { NotificationService } from './notification.service';

export class OrderService extends BaseService<IOrder> {
  private notificationService: NotificationService;

  constructor() {
    super(Order, 'orders');
    this.notificationService = new NotificationService();
  }

  /**
   * Create a new order
   * Only regular users can place orders
   */
  async createOrder(orderData: {
    userId: string;
    items: Array<{
      id: string;
      quantity: number;
      variant?: string;
    }>;
    shippingAddress: {
      fullName: string;
      addressLine1: string;
      addressLine2?: string;
      city: string;
      state: string;
      zipCode: string;
      country: string;
    };
    paymentMethod: string;
  }, userRole: UserRole, userId: string): Promise<IOrder> {
    // Check if user is placing their own order
    if (orderData.userId !== userId) {
      throw new Error('Access denied: Users can only place orders for themselves');
    }

    // Prepare items with product details and calculate totals
    const orderItems = [];
    let subtotal = 0;

    // Process each order item
    for (const item of orderData.items) {
      const product = await Product.findById(item.id);
      if (!product) {
        throw new Error(`Product with ID ${item.id} not found`);
      }

      // Check stock availability
      if (product.stock < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }

      // Get variant price if applicable, otherwise use product price
      let price = product.price;
      let variantName = 'Default';
      
      if (item.variant && product.variants && product.variants.length > 0) {
        const variant = product.variants.find(v => v.id === item.variant);
        if (variant) {
          price = variant.price || product.price;
          variantName = variant.name;
        }
      }

      // Add item to order
      orderItems.push({
        id: product._id,
        name: product.name,
        price,
        quantity: item.quantity,
        variant: variantName,
        image: product.images && product.images.length > 0 ? product.images[0] : ''
      });

      // Calculate item total and add to subtotal
      subtotal += price * item.quantity;

      // Update product stock
      await Product.findByIdAndUpdate(product._id, {
        $inc: { stock: -item.quantity }
      });
    }

    // Apply shipping cost, tax, etc. (simplified)
    const total = subtotal; // In a real app, add shipping, tax, etc.

    // Create order with initial status and history
    const orderWithDetails = {
      userId: orderData.userId,
      items: orderItems,
      subtotal,
      total,
      status: OrderStatus.PLACED,
      statusHistory: [
        {
          status: OrderStatus.PLACED,
          timestamp: new Date(),
          note: 'Order placed successfully'
        }
      ],
      shippingAddress: orderData.shippingAddress,
      paymentMethod: orderData.paymentMethod
    };

    // Create the order using base service
    const createdOrder = await this.create(orderWithDetails, userRole, userId);

    // Create a notification for the user
    if (createdOrder) {
      await this.notificationService.createOrderNotification(
        userId,
        createdOrder._id.toString(),
        'Your order has been placed successfully.',
        userRole,
        userId
      );
    }

    return createdOrder;
  }

  /**
   * Update order status
   * Admins can update statuses of orders containing their products
   * Company users can update any order status
   */
  async updateOrderStatus(
    orderId: string,
    newStatus: OrderStatus,
    note: string,
    userRole: UserRole,
    userId: string,
    userEmail: string
  ): Promise<IOrder | null> {
    // Get the order
    const order = await this.findById(orderId, userRole, userId);
    if (!order) {
      throw new Error('Order not found');
    }

    // For admin users, check if they're allowed to update this order
    if (userRole === UserRole.ADMIN) {
      // In real implementation, check if order contains products from this admin
      // This is a simplified version - would need a join with products
      const adminCanUpdateOrder = true; // Replace with actual logic
      if (!adminCanUpdateOrder) {
        throw new Error('Access denied: You can only update orders containing your products');
      }
    }

    // Update order status and add to history
    const updatedOrder = await Order.findByIdAndUpdate(
      orderId,
      {
        status: newStatus,
        $push: {
          statusHistory: {
            status: newStatus,
            timestamp: new Date(),
            note: note || `Order status updated to ${newStatus}`
          }
        }
      },
      { new: true }
    );

    // Create a notification for the user
    if (updatedOrder) {
      await this.notificationService.createOrderNotification(
        updatedOrder.userId.toString(),
        orderId,
        `Your order status has been updated to ${newStatus}.`,
        userRole,
        userId
      );
    }

    return updatedOrder;
  }

  /**
   * Get orders for a user
   * Users can only see their own orders
   * Admins can see orders containing their products
   * Company can see all orders
   */
  async getUserOrders(userIdToView: string, userRole: UserRole, requestUserId: string): Promise<IOrder[]> {
    // Regular users can only see their own orders
    if (userRole === UserRole.USER && userIdToView !== requestUserId) {
      throw new Error('Access denied: Users can only view their own orders');
    }

    // For regular users and company, get orders directly
    if (userRole === UserRole.USER || userRole === UserRole.COMPANY) {
      return await this.find({ userId: userIdToView }, userRole, requestUserId);
    }

    // For admin users, get orders containing their products
    // This would require a more complex query in a real implementation
    return await this.find({}, userRole, requestUserId);
  }

  /**
   * Cancel an order
   * Users can cancel their own orders if they're in certain statuses
   * Admins can cancel orders containing their products
   * Company can cancel any order
   */
  async cancelOrder(orderId: string, reason: string, userRole: UserRole, userId: string): Promise<IOrder | null> {
    // Get the order
    const order = await this.findById(orderId, userRole, userId);
    if (!order) {
      throw new Error('Order not found');
    }

    // Check if order can be cancelled (based on status)
    const cancellableStatuses = [OrderStatus.PLACED, OrderStatus.CONFIRMED, OrderStatus.PROCESSING];
    if (!cancellableStatuses.includes(order.status)) {
      throw new Error(`Order cannot be cancelled when in ${order.status} status`);
    }

    // For regular users, check if they're cancelling their own order
    if (userRole === UserRole.USER && order.userId.toString() !== userId) {
      throw new Error('Access denied: Users can only cancel their own orders');
    }

    // For admin users, check if they're allowed to cancel this order
    if (userRole === UserRole.ADMIN) {
      // In real implementation, check if order contains products from this admin
      // This is a simplified version
      const adminCanCancelOrder = true; // Replace with actual logic
      if (!adminCanCancelOrder) {
        throw new Error('Access denied: You can only cancel orders containing your products');
      }
    }

    // Update order status to cancelled and add to history
    const cancelledOrder = await this.updateOrderStatus(
      orderId,
      OrderStatus.CANCELLED,
      reason || 'Order cancelled',
      userRole,
      userId,
      ''
    );

    // Restore product stock
    if (cancelledOrder && cancelledOrder.items) {
      for (const item of cancelledOrder.items) {
        await Product.findByIdAndUpdate(item.id, {
          $inc: { stock: item.quantity }
        });
      }
    }

    return cancelledOrder;
  }
}