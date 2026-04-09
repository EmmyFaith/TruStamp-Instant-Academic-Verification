const express = require('express');
const University = require('../models/University');
const { authenticate, authorize, asyncHandler } = require('../middleware/auth');
const { ValidationError, NotFoundError, ConflictError } = require('../middleware/errorHandler');
const logger = require('../../config/logger');

const router = express.Router();

// @route   GET /api/universities
// @desc    Get all verified universities
// @access  Public
router.get('/', asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, country, search } = req.query;
  const skip = (page - 1) * limit;

  // Build query
  const query = { 
    'verification.isVerified': true, 
    isActive: true 
  };

  if (country) {
    query['contact.address.country'] = country;
  }

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { shortName: { $regex: search, $options: 'i' } }
    ];
  }

  const universities = await University.find(query)
    .select('-authorizedSigners -verification.verificationDocuments')
    .skip(skip)
    .limit(parseInt(limit))
    .sort({ name: 1 });

  const total = await University.countDocuments(query);

  res.json({
    success: true,
    data: {
      universities,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// @route   GET /api/universities/:id
// @desc    Get university by ID
// @access  Public
router.get('/:id', asyncHandler(async (req, res) => {
  const university = await University.findById(req.params.id)
    .select('-authorizedSigners -verification.verificationDocuments');

  if (!university) {
    throw new NotFoundError('University');
  }

  res.json({
    success: true,
    data: {
      university
    }
  });
}));

// @route   POST /api/universities
// @desc    Register a new university
// @access  Public
router.post('/', asyncHandler(async (req, res) => {
  const {
    name,
    shortName,
    walletAddress,
    contact,
    industry = 'education'
  } = req.body;

  // Validate required fields
  if (!name || !shortName || !walletAddress || !contact?.email) {
    throw new ValidationError('Name, short name, wallet address, and contact email are required');
  }

  // Check if university already exists
  const existingUniversity = await University.findOne({
    $or: [
      { walletAddress: walletAddress.toLowerCase() },
      { shortName: shortName.toLowerCase() },
      { 'contact.email': contact.email.toLowerCase() }
    ]
  });

  if (existingUniversity) {
    throw new ConflictError('University with this wallet address, short name, or email already exists');
  }

  // Create new university
  const university = new University({
    name,
    shortName: shortName.toLowerCase(),
    walletAddress: walletAddress.toLowerCase(),
    contact: {
      ...contact,
      email: contact.email.toLowerCase()
    }
  });

  await university.save();

  logger.info(`New university registered: ${university.shortName}`);

  res.status(201).json({
    success: true,
    message: 'University registered successfully',
    data: {
      university: university.toJSON()
    }
  });
}));

// @route   PUT /api/universities/:id
// @desc    Update university profile
// @access  Private (University admin only)
router.put('/:id', authenticate, asyncHandler(async (req, res) => {
  const university = await University.findById(req.params.id);

  if (!university) {
    throw new NotFoundError('University');
  }

  // Check if user is authorized
  const isAuthorized = university.authorizedSigners.some(signer => 
    signer.walletAddress === req.user.walletAddress && 
    signer.isActive &&
    signer.permissions.includes('manage_signers')
  );

  if (!isAuthorized && req.user.role !== 'admin') {
    throw new Error('You are not authorized to update this university');
  }

  const {
    name,
    contact,
    settings,
    branding
  } = req.body;

  if (name) university.name = name;
  if (contact) university.contact = { ...university.contact, ...contact };
  if (settings) university.settings = { ...university.settings, ...settings };
  if (branding) university.branding = { ...university.branding, ...branding };

  await university.save();

  logger.info(`University updated: ${university.shortName}`);

  res.json({
    success: true,
    message: 'University updated successfully',
    data: {
      university: university.toJSON()
    }
  });
}));

// @route   POST /api/universities/:id/signers
// @desc    Add authorized signer
// @access  Private (University admin only)
router.post('/:id/signers', authenticate, asyncHandler(async (req, res) => {
  const university = await University.findById(req.params.id);

  if (!university) {
    throw new NotFoundError('University');
  }

  // Check if user is authorized
  const isAuthorized = university.authorizedSigners.some(signer => 
    signer.walletAddress === req.user.walletAddress && 
    signer.isActive &&
    signer.permissions.includes('manage_signers')
  );

  if (!isAuthorized && req.user.role !== 'admin') {
    throw new Error('You are not authorized to manage signers for this university');
  }

  const {
    walletAddress,
    name,
    email,
    position,
    department,
    permissions = ['issue_certificate']
  } = req.body;

  // Validate required fields
  if (!walletAddress || !name || !email) {
    throw new ValidationError('Wallet address, name, and email are required');
  }

  // Check if signer already exists
  const existingSigner = university.authorizedSigners.find(signer => 
    signer.walletAddress === walletAddress.toLowerCase()
  );

  if (existingSigner) {
    throw new ConflictError('Signer with this wallet address already exists');
  }

  // Add new signer
  university.authorizedSigners.push({
    walletAddress: walletAddress.toLowerCase(),
    name,
    email: email.toLowerCase(),
    position,
    department,
    permissions,
    addedAt: new Date()
  });

  await university.save();

  logger.info(`New signer added to university ${university.shortName}: ${name}`);

  res.status(201).json({
    success: true,
    message: 'Authorized signer added successfully',
    data: {
      signer: university.authorizedSigners[university.authorizedSigners.length - 1]
    }
  });
}));

// @route   PUT /api/universities/:id/signers/:signerId
// @desc    Update authorized signer
// @access  Private (University admin only)
router.put('/:id/signers/:signerId', authenticate, asyncHandler(async (req, res) => {
  const university = await University.findById(req.params.id);

  if (!university) {
    throw new NotFoundError('University');
  }

  // Check if user is authorized
  const isAuthorized = university.authorizedSigners.some(signer => 
    signer.walletAddress === req.user.walletAddress && 
    signer.isActive &&
    signer.permissions.includes('manage_signers')
  );

  if (!isAuthorized && req.user.role !== 'admin') {
    throw new Error('You are not authorized to manage signers for this university');
  }

  const signer = university.authorizedSigners.id(req.params.signerId);

  if (!signer) {
    throw new NotFoundError('Signer');
  }

  const {
    name,
    email,
    position,
    department,
    permissions,
    isActive
  } = req.body;

  if (name) signer.name = name;
  if (email) signer.email = email.toLowerCase();
  if (position) signer.position = position;
  if (department) signer.department = department;
  if (permissions) signer.permissions = permissions;
  if (isActive !== undefined) signer.isActive = isActive;

  await university.save();

  logger.info(`Signer updated in university ${university.shortName}: ${signer.name}`);

  res.json({
    success: true,
    message: 'Authorized signer updated successfully',
    data: {
      signer
    }
  });
}));

// @route   GET /api/universities/:id/stats
// @desc    Get university statistics
// @access  Private (University only)
router.get('/:id/stats', authenticate, asyncHandler(async (req, res) => {
  const university = await University.findById(req.params.id);

  if (!university) {
    throw new NotFoundError('University');
  }

  // Check if user is authorized
  const isAuthorized = university.authorizedSigners.some(signer => 
    signer.walletAddress === req.user.walletAddress && signer.isActive
  ) || req.user.role === 'admin';

  if (!isAuthorized) {
    throw new Error('You are not authorized to view statistics for this university');
  }

  // Update statistics
  await university.updateStatistics();

  res.json({
    success: true,
    data: {
      statistics: university.statistics
    }
  });
}));

module.exports = router;
