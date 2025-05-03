import PanCard from '../models/panCardModel.js';
import asyncHandler from 'express-async-handler';

// @desc    Get PAN card info for a user
// @route   GET /api/pancard
// @access  Private
const getUserPanCard = asyncHandler(async (req, res) => {
  const panCard = await PanCard.findOne({ user: req.user._id });
  
  if (panCard) {
    res.json(panCard);
  } else {
    res.status(404);
    throw new Error('PAN card information not found');
  }
});

// @desc    Create or update PAN card info
// @route   POST /api/pancard
// @access  Private
const createOrUpdatePanCard = asyncHandler(async (req, res) => {
  const { fullName, panNumber } = req.body;

  // Check if PAN card info already exists for this user
  let panCard = await PanCard.findOne({ user: req.user._id });

  if (panCard) {
    // Update existing PAN card info
    panCard.fullName = fullName;
    panCard.panNumber = panNumber;
    panCard.isVerified = false; // Reset verification status on update
    
    const updatedPanCard = await panCard.save();
    res.json(updatedPanCard);
  } else {
    // Create new PAN card info
    panCard = new PanCard({
      user: req.user._id,
      fullName,
      panNumber,
      isVerified: false,
    });

    const createdPanCard = await panCard.save();
    res.status(201).json(createdPanCard);
  }
});

// @desc    Admin - verify PAN card info
// @route   PUT /api/pancard/:id/verify
// @access  Private/Admin
const verifyPanCard = asyncHandler(async (req, res) => {
  const panCard = await PanCard.findById(req.params.id);

  if (panCard) {
    panCard.isVerified = true;
    
    const updatedPanCard = await panCard.save();
    res.json(updatedPanCard);
  } else {
    res.status(404);
    throw new Error('PAN card information not found');
  }
});

export { getUserPanCard, createOrUpdatePanCard, verifyPanCard }; 