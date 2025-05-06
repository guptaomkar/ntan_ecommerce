import express from 'express';
import AdminRequest from '../models/adminRequestModel.js';
import User from '../models/userModel.js';
import { protect, admin } from '../middleware/authMiddleware.js';
import mongoose from 'mongoose';

const router = express.Router();

// Company owner constants - should match middleware
const COMPANY_OWNER_ID = 'company-owner-id-12345';

// Create new admin request
// POST /api/admin-requests
router.post('/', protect, async (req, res) => {
  try {
    // Safety check for req.user 
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'User not found or unauthorized' });
    }
    
    // Check if user already has a pending request
    const existingRequest = await AdminRequest.findOne({
      user: req.user._id,
      status: 'pending',
    });

    if (existingRequest) {
      return res.status(400).json({ message: 'You already have a pending request' });
    }

    const { companyInfo } = req.body;

    const adminRequest = new AdminRequest({
      user: req.user._id,
      name: req.user.name,
      email: req.user.email,
      companyInfo,
    });

    const createdRequest = await adminRequest.save();
    res.status(201).json(createdRequest);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all admin requests (admin only)
// GET /api/admin-requests
router.get('/', protect, admin, async (req, res) => {
  try {
    const pageSize = Number(req.query.pageSize) || 10;
    const page = Number(req.query.page) || 1;
    const status = req.query.status || '';
    
    const filterOptions = status ? { status } : {};
    
    const count = await AdminRequest.countDocuments(filterOptions);
    const requests = await AdminRequest.find(filterOptions)
      .limit(pageSize)
      .skip(pageSize * (page - 1))
      .sort({ createdAt: -1 });

    res.json({
      requests,
      page,
      pages: Math.ceil(count / pageSize),
      totalCount: count,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's admin requests
// GET /api/admin-requests/my-requests
router.get('/my-requests', protect, async (req, res) => {
  try {
    // Safety check for req.user 
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'User not found or unauthorized' });
    }
    
    // Special handling for company owner ID
    if (req.user._id === COMPANY_OWNER_ID) {
      // Return empty array for company owner - they don't need admin requests
      return res.json([]);
    }
    
    const requests = await AdminRequest.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    res.json(requests);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve admin request (admin only)
// PUT /api/admin-requests/:id/approve
router.put('/:id/approve', protect, admin, async (req, res) => {
  try {
    const adminRequest = await AdminRequest.findById(req.params.id);

    if (!adminRequest) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (adminRequest.status !== 'pending') {
      return res.status(400).json({ message: 'Request already processed' });
    }

    // Update request status
    adminRequest.status = 'approved';
    adminRequest.approvedAt = Date.now();
    adminRequest.tag = req.body.tag || 'New Seller';

    // Update user role to admin (not company owner)
    // Admins have isCompany=true but isAdmin=false
    const user = await User.findById(adminRequest.user);
    if (user) {
      user.isCompany = true;
      user.isAdmin = false;
      await user.save();
    }

    const updatedRequest = await adminRequest.save();
    res.json(updatedRequest);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Reject admin request (admin only)
// PUT /api/admin-requests/:id/reject
router.put('/:id/reject', protect, admin, async (req, res) => {
  try {
    const adminRequest = await AdminRequest.findById(req.params.id);

    if (!adminRequest) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (adminRequest.status !== 'pending') {
      return res.status(400).json({ message: 'Request already processed' });
    }

    // Update request status
    adminRequest.status = 'rejected';
    adminRequest.rejectedAt = Date.now();

    const updatedRequest = await adminRequest.save();
    res.json(updatedRequest);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;