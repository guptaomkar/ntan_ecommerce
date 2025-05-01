import mongoose, { Document, Schema } from 'mongoose';
import { PaymentStatus } from './index';

// Define interface for Payment document
export interface IPayment extends Document {
  orderId: mongoose.Types.ObjectId;
  sellerId: mongoose.Types.ObjectId; // Reference to seller who receives this payment
  amount: number;
  status: PaymentStatus;
  method: string;
  cardDetails?: string;
  transactionId: string;
  platformFee?: number; // Fee taken by the platform
  sellerAmount?: number; // Amount that goes to seller after platform fee
  refundedAmount?: number; // For partial or full refunds
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      required: [true, 'Order ID is required'],
    },
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller ID is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
    status: {
      type: String,
      enum: Object.values(PaymentStatus),
      default: PaymentStatus.PENDING,
    },
    method: {
      type: String,
      required: [true, 'Payment method is required'],
    },
    cardDetails: {
      type: String,
    },
    transactionId: {
      type: String,
      required: [true, 'Transaction ID is required'],
      unique: true,
    },
    platformFee: {
      type: Number,
      min: [0, 'Platform fee cannot be negative'],
    },
    sellerAmount: {
      type: Number,
      min: [0, 'Seller amount cannot be negative'],
    },
    refundedAmount: {
      type: Number,
      min: [0, 'Refunded amount cannot be negative'],
    },
  },
  {
    timestamps: true,
  }
);

// Create indexes for better query performance
PaymentSchema.index({ orderId: 1 });
PaymentSchema.index({ status: 1 });
PaymentSchema.index({ transactionId: 1 }, { unique: true });
PaymentSchema.index({ createdAt: -1 });

const Payment = mongoose.models.Payment || mongoose.model<IPayment>('Payment', PaymentSchema);

export default Payment;