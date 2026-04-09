const express = require('express');
const Employer = require('../models/Employer');
const { authenticate, authorize, asyncHandler } = require('../middleware/auth');
const { ValidationError, NotFoundError, ConflictError } = require('../middleware/errorHandler');
const logger = require('../../config/logger');

const router = express.Router();

// @route   GET /api/employers
// @desc    Get all verified employers
// @access  Public
router.get('/', asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, industry, search } = req.query;
  const skip = (page - 1) * limit;

  // Build query
  const query = { 
    'verification.isVerified': true, 
    isActive: true 
  };

  if (industry) {
    query.industry = industry;
  }

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { shortName: { $regex: search, $options: 'i' } }
    ];
  }

  const employers = await Employer.find(query)
    .select('-authorizedUsers -verification.verificationDocuments')
    .skip(skip)
    .limit(parseInt(limit))
    .sort({ name: 1 });

  const total = await Employer.countDocuments(query);

  res.json({
    success: true,
    data: {
      employers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// @route   GET /api/employers/:id
// @desc    Get employer by ID
// @access  Public
router.get('/:id', asyncHandler(async (req, res) => {
  const employer = await Employer.findById(req.params.id)
    .select('-authorizedUsers -verification.verificationDocuments');

  if (!employer) {
    throw new NotFoundError('Employer');
  }

  res.json({
    success: true,
    data: {
      employer
    }
  });
}));

// @route   POST /api/employers
// @desc    Register a new employer
// @access  Public
router.post('/', asyncHandler(async (req, res) => {
  const {
    name,
    shortName,
    walletAddress,
    contact,
    industry,
    companySize
  } = req.body;

  // Validate required fields
  if (!name || !shortName || !walletAddress || !contact?.email || !industry) {
    throw new ValidationError('Name, short name, wallet address, contact email, and industry are required');
  }

  // Check if employer already exists
  const existingEmployer = await Employer.findOne({
    $or: [
      { walletAddress: walletAddress.toLowerCase() },
      { shortName: shortName.toLowerCase() },
      { 'contact.email': contact.email.toLowerCase() }
    ]
  });

  if (existingEmployer) {
    throw new ConflictError('Employer with this wallet address, short name, or email already exists');
  }

  // Create new employer
  const employer = new Employer({
    name,
    shortName: shortName.toLowerCase(),
    walletAddress: walletAddress.toLowerCase(),
    contact: {
      ...contact,
      email: contact.email.toLowerCase()
    },
    industry,
    companySize
  });

  await employer.save();

  logger.info(`New employer registered: ${employer.shortName}`);

  res.status(201).json({
    success: true,
    message: 'Employer registered successfully',
    data: {
      employer: employer.toJSON()
    }
  });
}));

// @route   PUT /api/employers/:id
// @desc    Update employer profile
// @access  Private (Employer admin only)
router.put('/:id', authenticate, asyncHandler(async (req, res) => {
  const employer = await Employer.findById(req.params.id);

  if (!employer) {
    throw new NotFoundError('Employer');
  }

  // Check if user is authorized
  const isAuthorized = employer.authorizedUsers.some(user => 
    user.walletAddress === req.user.walletAddress && 
    user.isActive &&
    user.permissions.includes('manage_users')
  );

  if (!isAuthorized && req.user.role !== 'admin') {
    throw new Error('You are not authorized to update this employer');
  }

  const {
    name,
    contact,
    settings,
    branding
  } = req.body;

  if (name) employer.name = name;
  if (contact) employer.contact = { ...employer.contact, ...contact };
  if (settings) employer.settings = { ...employer.settings, ...settings };
  if (branding) employer.branding = { ...employer.branding, ...branding };

  await employer.save();

  logger.info(`Employer updated: ${employer.shortName}`);

  res.json({
    success: true,
    message: 'Employer updated successfully',
    data: {
      employer: employer.toJSON()
    }
  });
}));

// @route   POST /api/employers/:id/users
// @desc    Add authorized user
// @access  Private (Employer admin only)
router.post('/:id/users', authenticate, asyncHandler(async (req, res) => {
  const employer = await Employer.findById(req.params.id);

  if (!employer) {
    throw new NotFoundError('Employer');
  }

  // Check if user is authorized
  const isAuthorized = employer.authorizedUsers.some(user => 
    user.walletAddress === req.user.walletAddress && 
    user.isActive &&
    user.permissions.includes('manage_users')
  );

  if (!isAuthorized && req.user.role !== 'admin') {
    throw new Error('You are not authorized to manage users for this employer');
  }

  const {
    walletAddress,
    name,
    email,
    position,
    department,
    permissions = ['verify_certificate']
  } = req.body;

  // Validate required fields
  if (!walletAddress || !name || !email) {
    throw new ValidationError('Wallet address, name, and email are required');
  }

  // Check if user already exists
  const existingUser = employer.authorizedUsers.find(user => 
    user.walletAddress === walletAddress.toLowerCase()
  );

  if (existingUser) {
    throw new ConflictError('User with this wallet address already exists');
  }

  // Add new user
  employer.authorizedUsers.push({
    walletAddress: walletAddress.toLowerCase(),
    name,
    email: email.toLowerCase(),
    position,
    department,
    permissions,
    addedAt: new Date()
  });

  await employer.save();

  logger.info(`New user added to employer ${employer.shortName}: ${name}`);

  res.status(201).json({
    success: true,
    message: 'Authorized user added successfully',
    data: {
      user: employer.authorizedUsers[employer.authorizedUsers.length - 1]
    }
  });
}));

// @route   PUT /api/employers/:id/users/:userId
// @desc    Update authorized user
// @access  Private (Employer admin only)
router.put('/:id/users/:userId', authenticate, asyncHandler(async (req, res) => {
  const employer = await Employer.findById(req.params.id);

  if (!employer) {
    throw new NotFoundError('Employer');
  }

  // Check if user is authorized
  const isAuthorized = employer.authorizedUsers.some(user => 
    user.walletAddress === req.user.walletAddress && 
    user.isActive &&
    user.permissions.includes('manage_users')
  );

  if (!isAuthorized && req.user.role !== 'admin') {
    throw new Error('You are not authorized to manage users for this employer');
  }

  const user = employer.authorizedUsers.id(req.params.userId);

  if (!user) {
    throw new NotFoundError('User');
  }

  const {
    name,
    email,
    position,
    department,
    permissions,
    isActive
  } = req.body;

  if (name) user.name = name;
  if (email) user.email = email.toLowerCase();
  if (position) user.position = position;
  if (department) user.department = department;
  if (permissions) user.permissions = permissions;
  if (isActive !== undefined) user.isActive = isActive;

  await employer.save();

  logger.info(`User updated in employer ${employer.shortName}: ${user.name}`);

  res.json({
    success: true,
    message: 'Authorized user updated successfully',
    data: {
      user
    }
  });
}));

// @route   GET /api/employers/:id/stats
// @desc    Get employer statistics
// @access  Private (Employer only)
router.get('/:id/stats', authenticate, asyncHandler(async (req, res) => {
  const employer = await Employer.findById(req.params.id);

  if (!employer) {
    throw new NotFoundError('Employer');
  }

  // Check if user is authorized
  const isAuthorized = employer.authorizedUsers.some(user => 
    user.walletAddress === req.user.walletAddress && user.isActive
  ) || req.user.role === 'admin';

  if (!isAuthorized) {
    throw new Error('You are not authorized to view statistics for this employer');
  }

  res.json({
    success: true,
    data: {
      statistics: employer.statistics
    }
  });
}));

// @route   GET /api/employers/industries
// @desc    Get list of industries
// @access  Public
router.get('/industries', asyncHandler(async (req, res) => {
  const industries = await Employer.distinct('industry');

  res.json({
    success: true,
    data: {
      industries: industries.sort()
    }
  });
}));

module.exports = router;
