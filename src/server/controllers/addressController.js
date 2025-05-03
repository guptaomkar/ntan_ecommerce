import Address from '../models/addressModel.js';
import asyncHandler from 'express-async-handler';

// @desc    Get all addresses for a user
// @route   GET /api/addresses
// @access  Private
const getUserAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id });
  res.json(addresses);
});

// @desc    Create a new address
// @route   POST /api/addresses
// @access  Private
const createAddress = asyncHandler(async (req, res) => {
  const { name, addressLine1, addressLine2, city, state, pincode, phone, isDefault } = req.body;

  // If this address is set as default, remove default from all other addresses
  if (isDefault) {
    await Address.updateMany(
      { user: req.user._id },
      { $set: { isDefault: false } }
    );
  }

  const address = new Address({
    user: req.user._id,
    name,
    addressLine1,
    addressLine2,
    city,
    state,
    pincode,
    phone,
    isDefault,
  });

  const createdAddress = await address.save();
  res.status(201).json(createdAddress);
});

// @desc    Get address by ID
// @route   GET /api/addresses/:id
// @access  Private
const getAddressById = asyncHandler(async (req, res) => {
  const address = await Address.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (address) {
    res.json(address);
  } else {
    res.status(404);
    throw new Error('Address not found');
  }
});

// @desc    Update an address
// @route   PUT /api/addresses/:id
// @access  Private
const updateAddress = asyncHandler(async (req, res) => {
  const { name, addressLine1, addressLine2, city, state, pincode, phone, isDefault } = req.body;

  const address = await Address.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (address) {
    // If this address is being set as default, remove default from all other addresses
    if (isDefault && !address.isDefault) {
      await Address.updateMany(
        { user: req.user._id, _id: { $ne: address._id } },
        { $set: { isDefault: false } }
      );
    }

    address.name = name || address.name;
    address.addressLine1 = addressLine1 || address.addressLine1;
    address.addressLine2 = addressLine2 || address.addressLine2;
    address.city = city || address.city;
    address.state = state || address.state;
    address.pincode = pincode || address.pincode;
    address.phone = phone || address.phone;
    address.isDefault = isDefault !== undefined ? isDefault : address.isDefault;

    const updatedAddress = await address.save();
    res.json(updatedAddress);
  } else {
    res.status(404);
    throw new Error('Address not found');
  }
});

// @desc    Delete an address
// @route   DELETE /api/addresses/:id
// @access  Private
const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (address) {
    await address.remove();
    
    // If the deleted address was the default, set another address as default
    if (address.isDefault) {
      const anotherAddress = await Address.findOne({ user: req.user._id });
      if (anotherAddress) {
        anotherAddress.isDefault = true;
        await anotherAddress.save();
      }
    }
    
    res.json({ message: 'Address removed' });
  } else {
    res.status(404);
    throw new Error('Address not found');
  }
});

export { getUserAddresses, createAddress, getAddressById, updateAddress, deleteAddress }; 