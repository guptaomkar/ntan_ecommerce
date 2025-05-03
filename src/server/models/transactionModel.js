import mongoose from 'mongoose';

const paymentMethodSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['card', 'upi', 'netbanking', 'wallet', 'cod'],
  },
  details: {
    cardType: String,
    last4: String,
    bankName: String,
    upiId: String,
  },
  isDefault: {
    type: Boolean,
    default: false,
  }
});

const transactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Order',
  },
  amount: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    required: true,
    enum: ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'],
    default: 'PENDING',
  },
  method: paymentMethodSchema,
  transactionId: {
    type: String,
    unique: true,
  },
  platformFee: {
    type: Number,
    default: 0,
  },
  sellerAmount: {
    type: Number,
    default: 0,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
  }
}, {
  timestamps: true,
});

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction; 