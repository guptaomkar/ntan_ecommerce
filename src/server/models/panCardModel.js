import mongoose from 'mongoose';

const panCardSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  fullName: {
    type: String,
    required: true,
  },
  panNumber: {
    type: String,
    required: true,
    match: [/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Please enter a valid PAN number in the format ABCDE1234F'],
    unique: true,
  },
  isVerified: {
    type: Boolean,
    default: false,
  }
}, {
  timestamps: true,
});

const PanCard = mongoose.model('PanCard', panCardSchema);

export default PanCard; 