import express from 'express';
import { 
  getUserAddresses, 
  createAddress, 
  getAddressById, 
  updateAddress, 
  deleteAddress 
} from '../controllers/addressController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Routes
router.route('/')
  .get(protect, getUserAddresses)
  .post(protect, createAddress);

router.route('/:id')
  .get(protect, getAddressById)
  .put(protect, updateAddress)
  .delete(protect, deleteAddress);

export default router;