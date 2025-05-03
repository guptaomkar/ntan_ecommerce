import { BaseService } from './base.service';
import Payment, { IPayment } from '../models/payment.model';
import Order from '../models/order.model';
import { PaymentStatus, OrderStatus, UserRole } from '../models';
import { NotificationService } from './notification.service';
import { OrderService } from './order.service';

export class PaymentService extends BaseService<IPayment> {
  private notificationService: NotificationService;
  private orderService: OrderService;

  constructor() {
    super(Payment, 'payments');
    this.notificationService = new NotificationService();
    this.orderService = new OrderService();
  }

  /**
   * Process a payment for an order
   * Only regular users can initiate payments for their orders
   */
  async processPayment(paymentData: {
    orderId: string;
    amount: number;
    method: string;
    cardDetails?: string;
    transactionId: string;
  }, userRole: UserRole, userId: string): Promise<IPayment> {
    // Get the order
    const order = await Order.findById(paymentData.orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    // Check if the user is paying for their own order
    if (order.userId.toString() !== userId) {
      throw new Error('Access denied: Users can only pay for their own orders');
    }

    // Check if the amount matches the order total
    if (paymentData.amount !== order.total) {
      throw new Error('Payment amount does not match order total');
    }

    // Check if the order already has a successful payment
    const existingPayment = await Payment.findOne({
      orderId: paymentData.orderId,
      status: PaymentStatus.SUCCESSFUL
    });

    if (existingPayment) {
      throw new Error('Order has already been paid for');
    }

    // In a real app, process the payment with a payment gateway
    // This is a simplified demo version that assumes payment success

    // Create the payment record
    const payment = {
      orderId: paymentData.orderId,
      amount: paymentData.amount,
      method: paymentData.method,
      cardDetails: paymentData.cardDetails,
      status: PaymentStatus.SUCCESSFUL, // Simulate successful payment
      transactionId: paymentData.transactionId
    };

    const createdPayment = await this.create(payment, userRole, userId);

    // Update order status to confirmed
    await this.orderService.updateOrderStatus(
      paymentData.orderId,
      OrderStatus.CONFIRMED,
      'Payment received and confirmed',
      userRole,
      userId,
      ''
    );

    // Create notification for the user
    await this.notificationService.createOrderNotification(
      userId,
      paymentData.orderId,
      `Your payment of ${paymentData.amount} was successful.`,
      userRole,
      userId
    );

    // Create notification for admins (sellers) who have products in this order
    // In a real app, we'd identify the sellers involved in this order
    // For simplicity, this is a placeholder
    // const adminIds = [...]; // Get admin IDs with products in this order
    // for (const adminId of adminIds) {
    //   await this.notificationService.createAdminOrderNotification(
    //     adminId,
    //     paymentData.orderId,
    //     `New paid order received.`,
    //     userRole,
    //     userId
    //   );
    // }

    return createdPayment;
  }

  /**
   * Process a refund for a payment
   * Only admins and company users can initiate refunds
   */
  async processRefund(paymentId: string, reason: string, userRole: UserRole, userId: string): Promise<IPayment | null> {
    // Only admin and company users can process refunds
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Only sellers and company users can process refunds');
    }

    // Get the payment
    const payment = await this.findById(paymentId, userRole, userId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    // Check if payment is eligible for refund (already successful and not refunded)
    if (payment.status !== PaymentStatus.SUCCESSFUL) {
      throw new Error('Only successful payments can be refunded');
    }

    // Get the order
    const order = await Order.findById(payment.orderId);
    if (!order) {
      throw new Error('Associated order not found');
    }

    // Check if admin is allowed to refund this payment
    if (userRole === UserRole.ADMIN) {
      // In real implementation, check if order contains products from this admin
      // This is a simplified version
      const adminCanRefundPayment = true; // Replace with actual logic
      if (!adminCanRefundPayment) {
        throw new Error('Access denied: You can only refund payments for orders containing your products');
      }
    }

    // Update payment status to refunded
    const refundedPayment = await Payment.findByIdAndUpdate(
      paymentId,
      { status: PaymentStatus.REFUNDED },
      { new: true }
    );

    // Cancel the order
    await this.orderService.cancelOrder(
      payment.orderId.toString(),
      `Refunded: ${reason || 'No reason provided'}`,
      userRole,
      userId
    );

    // Create notification for the user
    if (order && refundedPayment) {
      await this.notificationService.createOrderNotification(
        order.userId.toString(),
        order._id.toString(),
        `Your payment has been refunded. Reason: ${reason || 'No reason provided'}`,
        userRole,
        userId
      );
    }

    return refundedPayment;
  }

  /**
   * Get all payments for a specific order
   */
  async getPaymentsByOrder(orderId: string, userRole: UserRole, userId: string): Promise<IPayment[]> {
    // Get the order to check permissions
    const order = await Order.findById(orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    // Regular users can only view payments for their own orders
    if (userRole === UserRole.USER && order.userId.toString() !== userId) {
      throw new Error('Access denied: Users can only view payments for their own orders');
    }

    // For admin users, check if they're allowed to view this order's payments
    if (userRole === UserRole.ADMIN) {
      // In real implementation, check if order contains products from this admin
      // This is a simplified version
      const adminCanViewPayments = true; // Replace with actual logic
      if (!adminCanViewPayments) {
        throw new Error('Access denied: You can only view payments for orders containing your products');
      }
    }

    // Get payments for this order
    return await this.find({ orderId }, userRole, userId);
  }
}