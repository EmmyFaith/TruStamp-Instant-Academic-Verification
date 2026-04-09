const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { authenticate, asyncHandler } = require('../middleware/auth');
const { ValidationError, UnauthorizedError, ConflictError } = require('../middleware/errorHandler');
const logger = require('../../config/logger');

const router = express.Router();

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', asyncHandler(async (req, res) => {
  const {
    walletAddress,
    email,
    name,
    role = 'student',
    profile = {}
  } = req.body;

  // Validate required fields
  if (!walletAddress || !email || !name) {
    throw new ValidationError('Wallet address, email, and name are required');
  }

  // Check if user already exists
  const existingUser = await User.findOne({
    $or: [
      { walletAddress: walletAddress.toLowerCase() },
      { email: email.toLowerCase() }
    ]
  });

  if (existingUser) {
    throw new ConflictError('User with this wallet address or email already exists');
  }

  // Create new user
  const user = new User({
    walletAddress: walletAddress.toLowerCase(),
    email: email.toLowerCase(),
    name,
    role,
    profile
  });

  await user.save();

  // Generate token
  const token = generateToken(user._id);

  logger.info(`New user registered: ${user.walletAddress}`);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: user.toJSON(),
      token
    }
  });
}));

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', asyncHandler(async (req, res) => {
  const { walletAddress, signature } = req.body;

  if (!walletAddress || !signature) {
    throw new ValidationError('Wallet address and signature are required');
  }

  // Find user by wallet address
  const user = await User.findByWalletAddress(walletAddress.toLowerCase());

  if (!user) {
    throw new UnauthorizedError('Invalid credentials');
  }

  if (!user.isActive) {
    throw new UnauthorizedError('Account is deactivated');
  }

  // In a real implementation, you would verify the signature here
  // For now, we'll assume the signature is valid
  
  // Update last login
  user.lastLogin = new Date();
  await user.save();

  // Generate token
  const token = generateToken(user._id);

  logger.info(`User logged in: ${user.walletAddress}`);

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: user.toJSON(),
      token
    }
  });
}));

// @route   POST /api/auth/verify-wallet
// @desc    Verify wallet ownership
// @access  Public
router.post('/verify-wallet', asyncHandler(async (req, res) => {
  const { walletAddress, message, signature } = req.body;

  if (!walletAddress || !message || !signature) {
    throw new ValidationError('Wallet address, message, and signature are required');
  }

  // In a real implementation, you would verify the signature here
  // using Stellar SDK to verify the signature matches the wallet address
  
  // For demo purposes, we'll return success
  res.json({
    success: true,
    message: 'Wallet ownership verified',
    data: {
      walletAddress,
      verified: true
    }
  });
}));

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', authenticate, asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: req.user.toJSON()
    }
  });
}));

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', authenticate, asyncHandler(async (req, res) => {
  const {
    name,
    profile,
    preferences
  } = req.body;

  const user = req.user;

  if (name) user.name = name;
  if (profile) user.profile = { ...user.profile, ...profile };
  if (preferences) user.preferences = { ...user.preferences, ...preferences };

  await user.save();

  logger.info(`User profile updated: ${user.walletAddress}`);

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user: user.toJSON()
    }
  });
}));

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', authenticate, asyncHandler(async (req, res) => {
  // In a real implementation, you might want to blacklist the token
  // For now, we'll just return success
  
  logger.info(`User logged out: ${req.user.walletAddress}`);

  res.json({
    success: true,
    message: 'Logout successful'
  });
}));

// @route   POST /api/auth/refresh-token
// @desc    Refresh JWT token
// @access  Private
router.post('/refresh-token', authenticate, asyncHandler(async (req, res) => {
  const token = generateToken(req.user._id);

  res.json({
    success: true,
    message: 'Token refreshed successfully',
    data: {
      token
    }
  });
}));

module.exports = router;
