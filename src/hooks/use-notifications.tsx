import { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';

// Define notification types
export enum NotificationType {
  ORDER = "ORDER",
  TRANSACTION = "TRANSACTION",
  COMPLETION = "COMPLETION",
  ADMIN_ORDER = "ADMIN_ORDER"
}

// Define order status types
export enum OrderStatus {
  PLACED = "PLACED",
  CONFIRMED = "CONFIRMED",
  SHIPPED = "SHIPPED",
  OUT_FOR_DELIVERY = "OUT_FOR_DELIVERY",
  DELIVERED = "DELIVERED",
  CANCELLED = "CANCELLED"
}

export interface Notification {
  id: string;
  title: string;
  description: string;
  timestamp: Date;
  read: boolean;
  type: NotificationType;
  orderId?: string;
  orderStatus?: OrderStatus;
  link?: string;
}

interface NotificationsContextType {
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
  markAsRead: (id: string) => void;
  markAsUnread: (id: string) => void;
  markAllAsRead: () => void;
  deleteNotification: (id: string) => void;
  clearAllNotifications: () => void;
  unreadCount: number;
  createOrderNotification: (orderId: string, status: OrderStatus, orderDetails?: any) => void;
  updateOrderStatusNotification: (orderId: string, status: OrderStatus, orderDetails?: any) => void;
  getNotificationsByOrderId: (orderId: string) => Notification[];
}

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

export const NotificationsProvider = ({ children }: { children: ReactNode }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const { isAdminUser } = useAuth();

  // Load notifications from localStorage on initial render
  useEffect(() => {
    const storedNotifications = localStorage.getItem("userNotifications");
    if (storedNotifications) {
      try {
        const parsedNotifications = JSON.parse(storedNotifications);
        // Convert string timestamps back to Date objects
        const processedNotifications = parsedNotifications.map((notif: any) => ({
          ...notif,
          timestamp: new Date(notif.timestamp)
        }));
        setNotifications(processedNotifications);
      } catch (error) {
        console.error("Failed to parse notifications data:", error);
        // Use empty array if parsing fails
        setNotifications([]);
      }
    }
  }, []);

  // For admin users, also load notifications about new orders
  useEffect(() => {
    if (isAdminUser && isAdminUser()) {
      try {
        const ordersFromStorage = localStorage.getItem('userOrders');
        
        if (ordersFromStorage) {
          const orders = JSON.parse(ordersFromStorage);
          
          // Find orders with status "Placed" that don't have a corresponding admin notification
          const newOrders = orders.filter(order => 
            order.status === "Placed" || order.status === OrderStatus.PLACED
          );
          
          // Get existing admin notifications for orders
          const existingOrderNotifications = notifications.filter(
            notif => notif.type === NotificationType.ADMIN_ORDER
          );
          
          // Find orders that don't have notifications yet
          const ordersWithoutNotifications = newOrders.filter(order => 
            !existingOrderNotifications.some(notif => notif.orderId === order.id)
          );
          
          // Create admin notifications for new orders
          ordersWithoutNotifications.forEach(order => {
            const newNotification: Notification = {
              id: `admin-order-${order.id}`,
              title: 'New Order Request',
              description: `Order #${order.id} has been placed and is waiting for confirmation`,
              timestamp: new Date(order.createdAt || new Date()),
              read: false,
              type: NotificationType.ADMIN_ORDER,
              orderId: order.id,
              orderStatus: OrderStatus.PLACED,
              link: '/admin/orders'
            };
            
            setNotifications(prev => [newNotification, ...prev]);
          });
        }
      } catch (error) {
        console.error("Error loading admin order notifications:", error);
      }
    }
  }, [isAdminUser]);

  // Save to localStorage whenever notifications change
  useEffect(() => {
    localStorage.setItem("userNotifications", JSON.stringify(notifications));
  }, [notifications]);

  // Calculate unread count based on user type
  const unreadCount = isAdminUser && isAdminUser()
    ? notifications.filter(n => !n.read && n.type === NotificationType.ADMIN_ORDER).length
    : notifications.filter(n => !n.read && n.type !== NotificationType.ADMIN_ORDER).length;

  // Add a new notification
  const addNotification = (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: Date.now().toString(),
      timestamp: new Date(),
      read: false
    };

    setNotifications(prev => [newNotification, ...prev]);
    
    // Show toast for new notification
    toast.info(notification.title, {
      description: notification.description,
      position: 'top-right'
    });
  };

  // Mark notification as read
  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id ? { ...notification, read: true } : notification
      )
    );
  };

  // Mark notification as unread
  const markAsUnread = (id: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id ? { ...notification, read: false } : notification
      )
    );
  };

  // Mark all notifications as read
  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    );
  };

  // Delete a notification
  const deleteNotification = (id: string) => {
    setNotifications(prev => 
      prev.filter(notification => notification.id !== id)
    );
  };

  // Clear all notifications
  const clearAllNotifications = () => {
    setNotifications([]);
  };

  // Get notifications by order ID
  const getNotificationsByOrderId = (orderId: string): Notification[] => {
    return notifications.filter(notif => notif.orderId === orderId);
  };

  // Create an order-related notification
  const createOrderNotification = (orderId: string, status: OrderStatus, orderDetails?: any) => {
    let title = '';
    let description = '';
    let type = NotificationType.ORDER;
    let link = `/track-order?id=${orderId}`;

    // Set notification content based on order status
    switch (status) {
      case OrderStatus.PLACED:
        title = 'Order Placed';
        description = `Your order #${orderId} has been placed successfully.`;
        break;
      case OrderStatus.CONFIRMED:
        title = 'Order Confirmed';
        description = `Your order #${orderId} has been confirmed and is being processed.`;
        break;
      case OrderStatus.SHIPPED:
        title = 'Order Shipped';
        description = `Your order #${orderId} has been shipped. Expected delivery: ${orderDetails?.estimatedDelivery || '2-3 days'}.`;
        break;
      case OrderStatus.OUT_FOR_DELIVERY:
        title = 'Out for Delivery';
        description = `Your order #${orderId} is out for delivery and will arrive soon.`;
        break;
      case OrderStatus.DELIVERED:
        title = 'Order Delivered';
        description = `Your order #${orderId} has been delivered successfully.`;
        type = NotificationType.COMPLETION;
        link = `/account/reviews?orderId=${orderId}`;
        break;
      case OrderStatus.CANCELLED:
        title = 'Order Cancelled';
        description = `Your order #${orderId} has been cancelled.`;
        type = NotificationType.TRANSACTION;
        break;
      default:
        title = 'Order Update';
        description = `There's an update for your order #${orderId}.`;
    }

    // Add the notification
    addNotification({
      title,
      description,
      type,
      orderId,
      orderStatus: status,
      link
    });
  };

  // Update an existing order's status with a new notification
  const updateOrderStatusNotification = (orderId: string, status: OrderStatus, orderDetails?: any) => {
    // Create a new notification for the status update
    createOrderNotification(orderId, status, orderDetails);
  };

  const value = {
    notifications,
    addNotification,
    markAsRead,
    markAsUnread,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
    unreadCount,
    createOrderNotification,
    updateOrderStatusNotification,
    getNotificationsByOrderId
  };

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
};

export const useNotifications = () => {
  const context = useContext(NotificationsContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return context;
}; 