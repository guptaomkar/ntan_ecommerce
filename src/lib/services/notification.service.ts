import { BaseService } from './base.service';
import Notification, { INotification } from '../models/notification.model';
import { NotificationType, UserRole } from '../models';

export class NotificationService extends BaseService<INotification> {
  constructor() {
    super(Notification, 'notifications');
  }

  /**
   * Create a notification for a user
   */
  async createNotification(
    userId: string,
    type: NotificationType,
    message: string,
    relatedId: string | undefined,
    userRole: UserRole,
    creatorUserId: string
  ): Promise<INotification | null> {
    // Allow users to create notifications for themselves or admins/company for others
    if (userId !== creatorUserId && userRole !== UserRole.ADMIN && userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Cannot create notifications for other users');
    }

    const notification = {
      userId,
      type,
      message,
      read: false,
      relatedId
    };

    return await this.create(notification, userRole, creatorUserId);
  }

  /**
   * Create an order-related notification
   */
  async createOrderNotification(
    userId: string,
    orderId: string,
    message: string,
    userRole: UserRole,
    creatorUserId: string
  ): Promise<INotification | null> {
    return await this.createNotification(
      userId,
      NotificationType.ORDER_STATUS,
      message,
      orderId,
      userRole,
      creatorUserId
    );
  }

  /**
   * Create an admin notification for new orders
   */
  async createAdminOrderNotification(
    adminUserId: string,
    orderId: string,
    message: string,
    userRole: UserRole,
    creatorUserId: string
  ): Promise<INotification | null> {
    // Only allow system or admin users to create admin notifications
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Cannot create admin notifications');
    }

    return await this.createNotification(
      adminUserId,
      NotificationType.ADMIN_ORDER,
      message,
      orderId,
      userRole,
      creatorUserId
    );
  }

  /**
   * Get all unread notifications for a user
   */
  async getUnreadNotifications(userId: string, userRole: UserRole, requestUserId: string): Promise<INotification[]> {
    // Users can only get their own notifications
    if (userId !== requestUserId && userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Can only retrieve your own notifications');
    }

    const filter = { userId, read: false };
    return await this.find(filter, userRole, requestUserId);
  }

  /**
   * Mark a notification as read
   */
  async markAsRead(notificationId: string, userRole: UserRole, userId: string): Promise<INotification | null> {
    // Get the notification
    const notification = await this.findById(notificationId, userRole, userId);
    if (!notification) {
      throw new Error('Notification not found');
    }

    // Users can only mark their own notifications as read
    if (notification.userId.toString() !== userId && userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Can only mark your own notifications as read');
    }

    // Update the notification
    return await this.updateById(notificationId, { read: true }, userRole, userId);
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string, userRole: UserRole, requestUserId: string): Promise<boolean> {
    // Users can only mark their own notifications
    if (userId !== requestUserId && userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Can only mark your own notifications as read');
    }

    // Update all unread notifications
    await Notification.updateMany(
      { userId, read: false },
      { read: true }
    );

    return true;
  }
}