import React, { createContext, useContext, useState, useEffect } from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { notificationAPI } from "@/lib/api/apiService";

// Define Order Statuses
export enum OrderStatus {
  PLACED = "Placed",
  CONFIRMED = "Confirmed",
  PROCESSING = "Processing",
  SHIPPED = "Shipped",
  OUT_FOR_DELIVERY = "Out for Delivery",
  DELIVERED = "Delivered",
  CANCELLED = "Cancelled",
  REFUNDED = "Refunded"
}

// Define Notification Types
export enum NotificationType {
  ORDER_STATUS = "order_status",
  PAYMENT = "payment",
  ADMIN_ORDER = "admin_order",
  REVIEW = "review",
  GENERAL = "general",
  PROMOTIONAL = "promotional"
}

// Notification interface
export interface Notification {
  id: string;
  title: string;
  description: string;
  timestamp: Date;
  read: boolean;
  type: NotificationType;
  orderId?: string;
  orderStatus?: OrderStatus;
  paymentId?: string;
  reviewId?: string;
  link?: string;
}

interface NotificationsContextType {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Omit<Notification, "id" | "timestamp" | "read">) => void;
  markAsRead: (notificationId: string) => void;
  markAsUnread: (notificationId: string) => void;
  markAllAsRead: () => void;
  deleteNotification: (notificationId: string) => void;
  createOrderNotification: (orderId: string, status: OrderStatus, orderDetails?: any) => void;
  updateOrderStatusNotification: (orderId: string, status: OrderStatus, orderDetails?: any) => void;
  isAdminUser?: () => boolean;
}

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

export const NotificationsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { isLoggedIn, user, userRole } = useAuth();
  
  const isAdminUser = () => {
    return userRole === 'admin' || userRole === 'company';
  };

  // Fetch notifications from server when user logs in
  useEffect(() => {
    if (isLoggedIn && user?.id) {
      fetchNotifications();
    } else {
      // If user is not logged in, clear notifications
      setNotifications([]);
      setIsLoading(false);
    }
  }, [isLoggedIn, user?.id]);

  // Fetch notifications from API
  const fetchNotifications = async () => {
    setIsLoading(true);
    try {
      const response = await notificationAPI.getNotifications();
      
      if (response.data && response.data.notifications) {
        // Transform server response to match our Notification structure
        const serverNotifications: Notification[] = response.data.notifications.map((notif: any) => ({
          id: notif._id || notif.id,
          title: notif.title,
          description: notif.message,
          timestamp: new Date(notif.createdAt || notif.timestamp),
          read: notif.read,
          type: notif.type,
          orderId: notif.meta?.orderId,
          orderStatus: notif.meta?.orderStatus,
          paymentId: notif.meta?.paymentId,
          reviewId: notif.meta?.reviewId,
          link: notif.meta?.link
        }));
        
        setNotifications(serverNotifications);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate unread count based on user type
  const unreadCount = isAdminUser && isAdminUser()
    ? notifications.filter(n => !n.read && n.type === NotificationType.ADMIN_ORDER).length
    : notifications.filter(n => !n.read).length;

  // Add a new notification
  const addNotification = async (notification: Omit<Notification, "id" | "timestamp" | "read">) => {
    try {
      // Send notification to server
      const response = await notificationAPI.createNotification({
        title: notification.title,
        message: notification.description,
        type: notification.type,
        meta: {
          orderId: notification.orderId,
          orderStatus: notification.orderStatus,
          paymentId: notification.paymentId,
          reviewId: notification.reviewId,
          link: notification.link
        }
      });
      
      if (response.data) {
        // Format the server response into our notification format
        const newNotification: Notification = {
          id: response.data._id || response.data.id,
          title: notification.title,
          description: notification.description,
          timestamp: new Date(),
          read: false,
          type: notification.type,
          orderId: notification.orderId,
          orderStatus: notification.orderStatus,
          paymentId: notification.paymentId,
          reviewId: notification.reviewId,
          link: notification.link
        };
        
        setNotifications(prev => [newNotification, ...prev]);
        
        // Show toast for new notification
        toast.info(notification.title, {
          description: notification.description,
          position: 'top-right'
        });
      }
    } catch (error) {
      console.error("Error creating notification:", error);
    }
  };

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    try {
      await notificationAPI.markAsRead(notificationId);
      
      // Update local state
      setNotifications(prev => 
        prev.map(notif => 
          notif.id === notificationId ? { ...notif, read: true } : notif
        )
      );
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  // Mark notification as unread
  const markAsUnread = async (notificationId: string) => {
    try {
      // Note: This assumes you have an API endpoint for marking as unread
      // If not, you may need to create one on the backend
      // For now, just update the local state
      setNotifications(prev => 
        prev.map(notif => 
          notif.id === notificationId ? { ...notif, read: false } : notif
        )
      );
    } catch (error) {
      console.error("Error marking notification as unread:", error);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      
      // Update local state
      setNotifications(prev => 
        prev.map(notif => ({ ...notif, read: true }))
      );
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
    }
  };

  // Delete notification
  const deleteNotification = async (notificationId: string) => {
    try {
      await notificationAPI.deleteNotification(notificationId);
      
      // Update local state
      setNotifications(prev => prev.filter(notif => notif.id !== notificationId));
    } catch (error) {
      console.error("Error deleting notification:", error);
    }
  };

  // Create an order notification
  const createOrderNotification = (orderId: string, status: OrderStatus, orderDetails?: any) => {
    let title: string;
    let description: string;
    
    switch (status) {
      case OrderStatus.PLACED:
        title = "Order Placed";
        description = `Your order #${orderId} has been placed successfully.`;
        break;
      case OrderStatus.CONFIRMED:
        title = "Order Confirmed";
        description = `Your order #${orderId} has been confirmed. We're preparing your items!`;
        break;
      case OrderStatus.PROCESSING:
        title = "Order Processing";
        description = `We're processing your order #${orderId}.`;
        break;
      case OrderStatus.SHIPPED:
        title = "Order Shipped";
        description = `Your order #${orderId} has been shipped.`;
        break;
      case OrderStatus.OUT_FOR_DELIVERY:
        title = "Out for Delivery";
        description = `Your order #${orderId} is out for delivery.`;
        break;
      case OrderStatus.DELIVERED:
        title = "Order Delivered";
        description = `Your order #${orderId} has been delivered.`;
        break;
      case OrderStatus.CANCELLED:
        title = "Order Cancelled";
        description = `Your order #${orderId} has been cancelled.`;
        break;
      case OrderStatus.REFUNDED:
        title = "Order Refunded";
        description = `A refund has been processed for your order #${orderId}.`;
        break;
      default:
        title = "Order Update";
        description = `There is an update to your order #${orderId}.`;
    }
    
    addNotification({
      title,
      description,
      type: NotificationType.ORDER_STATUS,
      orderId,
      orderStatus: status,
      link: `/account/track-order?id=${orderId}`
    });
  };

  // Update order status notification
  const updateOrderStatusNotification = (orderId: string, status: OrderStatus, orderDetails?: any) => {
    createOrderNotification(orderId, status, orderDetails);
  };

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        addNotification,
        markAsRead,
        markAsUnread,
        markAllAsRead,
        deleteNotification,
        createOrderNotification,
        updateOrderStatusNotification,
        isAdminUser
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationsContext);
  if (context === undefined) {
    throw new Error("useNotifications must be used within a NotificationsProvider");
  }
  return context;
};