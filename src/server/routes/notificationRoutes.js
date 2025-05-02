import express from 'express';
import Notification from '../models/notificationModel.js';
import User from '../models/userModel.js';
import { protect, admin, company } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get user notifications with pagination
// GET /api/notifications
router.get('/', protect, async (req, res) => {
  try {
    const pageSize = Number(req.query.pageSize) || 20;
    const page = Number(req.query.page) || 1;

    const count = await Notification.countDocuments({ user: req.user._id });
    const notifications = await Notification.find({ user: req.user._id })
      .limit(pageSize)
      .skip(pageSize * (page - 1))
      .sort({ createdAt: -1 });

    res.json({
      notifications,
      page,
      pages: Math.ceil(count / pageSize),
      totalCount: count,
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create a notification 
// POST /api/notifications
router.post('/', protect, async (req, res) => {
  try {
    const { title, message, type, meta } = req.body;
    
    // Default to the current user if no user ID is provided
    // Admins and companies can create notifications for other users
    const userId = req.user.isAdmin || req.user.isCompany 
      ? (req.body.userId || req.user._id) 
      : req.user._id;

    const notification = new Notification({
      user: userId,
      title,
      message,
      type,
      meta,
    });

    const createdNotification = await notification.save();
    res.status(201).json(createdNotification);
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get notifications by type
// GET /api/notifications/by-type/:type
router.get('/by-type/:type', protect, async (req, res) => {
  try {
    const pageSize = Number(req.query.pageSize) || 20;
    const page = Number(req.query.page) || 1;
    const type = req.params.type;

    const count = await Notification.countDocuments({ 
      user: req.user._id,
      type
    });
    
    const notifications = await Notification.find({ 
      user: req.user._id,
      type
    })
      .limit(pageSize)
      .skip(pageSize * (page - 1))
      .sort({ createdAt: -1 });

    res.json({
      notifications,
      page,
      pages: Math.ceil(count / pageSize),
      totalCount: count,
    });
  } catch (error) {
    console.error('Error fetching notifications by type:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create an order notification (convenience endpoint)
// POST /api/notifications/order
router.post('/order', protect, async (req, res) => {
  try {
    const { orderId, status, message } = req.body;
    
    // Default to current user if no userId provided 
    // (admins/companies can create for other users)
    const userId = req.user.isAdmin || req.user.isCompany 
      ? (req.body.userId || req.user._id) 
      : req.user._id;

    const notification = new Notification({
      user: userId,
      title: `Order ${status}`,
      message: message || `Your order status has been updated to ${status}.`,
      type: 'order_status',
      meta: {
        orderId,
        orderStatus: status,
      },
    });

    const createdNotification = await notification.save();
    res.status(201).json(createdNotification);
  } catch (error) {
    console.error('Error creating order notification:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create admin notification for new orders
// POST /api/notifications/admin-order
router.post('/admin-order', protect, async (req, res) => {
  try {
    const { orderId, message } = req.body;

    // Find all admin users to send notifications to
    const adminUsers = await User.find({ isAdmin: true }).select('_id');
    
    const notificationPromises = adminUsers.map(admin => {
      const notification = new Notification({
        user: admin._id,
        title: 'New Order Request',
        message: message || `Order #${orderId} has been placed and is waiting for confirmation`,
        type: 'admin_order',
        meta: {
          orderId,
          orderStatus: 'Placed',
        },
      });
      
      return notification.save();
    });
    
    const createdNotifications = await Promise.all(notificationPromises);
    res.status(201).json({ 
      message: `Created notifications for ${createdNotifications.length} admins`,
      notifications: createdNotifications 
    });
  } catch (error) {
    console.error('Error creating admin notifications:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark notification as read
// PUT /api/notifications/:id/read
router.put('/:id/read', protect, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    // Verify notification belongs to user or user is admin/company
    if (notification.user.toString() !== req.user._id.toString() && 
        !req.user.isAdmin && !req.user.isCompany) {
      return res.status(403).json({ message: 'Not authorized to update this notification' });
    }
    
    notification.read = true;
    const updatedNotification = await notification.save();
    
    res.json(updatedNotification);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark all notifications as read
// PUT /api/notifications/read-all
router.put('/read-all', protect, async (req, res) => {
  try {
    // Options object to return info about the update operation
    const options = { new: true };
    
    // Update all unread notifications for this user
    const result = await Notification.updateMany(
      { user: req.user._id, read: false },
      { $set: { read: true } },
      options
    );
    
    res.json({ 
      message: 'All notifications marked as read',
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete a notification
// DELETE /api/notifications/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    // Verify notification belongs to user or user is admin/company
    if (notification.user.toString() !== req.user._id.toString() && 
        !req.user.isAdmin && !req.user.isCompany) {
      return res.status(403).json({ message: 'Not authorized to delete this notification' });
    }
    
    await notification.remove();
    
    res.json({ message: 'Notification removed' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get unread notification count
// GET /api/notifications/unread-count
router.get('/unread-count', protect, async (req, res) => {
  try {
    const count = await Notification.countDocuments({ 
      user: req.user._id, 
      read: false 
    });
    
    res.json({ count });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;