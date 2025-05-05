import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['order', 'order_status', 'payment', 'admin_order', 'review', 'general', 'promotional'],
      default: 'general',
    },
    read: {
      type: Boolean,
      default: false,
    },
    meta: {
      orderId: String,
      orderStatus: String,
      estimatedDelivery: Date,
      paymentId: String,
      reviewId: String,
    },
  },
  {
    timestamps: true,
  }
);

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;