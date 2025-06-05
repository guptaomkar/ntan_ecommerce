import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Order',
    },
    paymentId: {
      type: String,
      required: true,
    },
    paymentOrderId: {
      type: String,
      required: true,
    },
    signature: {
      type: String,
    },
    amount: {
      type: Number,
      required: true,
    },
    platformFeeRate: {
      type: Number,
      default: 0.05,
      min: 0,
      max: 1
    },
    platformFee: {
      type: Number,
      default: 0
    },
    sellerAmount: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      required: true,
      default: 'INR',
    },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'pending',
    },
    paymentMethod: {
      type: String,
      required: true,
      default: 'PhonePe',
    },
    transactionId: {
      type: String,
      unique: true,
      sparse: true,
    },
    paymentDetails: {
      type: mongoose.Schema.Types.Mixed,
    },
    refundDetails: {
      type: mongoose.Schema.Types.Mixed,
    },
    notes: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

transactionSchema.index({ paymentId: 1 });
transactionSchema.index({ order: 1 });
transactionSchema.index({ user: 1 });
transactionSchema.index({ transactionId: 1 });
transactionSchema.index({ status: 1 });
transactionSchema.index({ createdAt: 1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction; 