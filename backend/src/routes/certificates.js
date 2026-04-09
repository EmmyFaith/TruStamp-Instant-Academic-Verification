const express = require('express');
const multer = require('multer');
const Certificate = require('../models/Certificate');
const { authenticate, authorize, requireCertificateOwnership, asyncHandler } = require('../middleware/auth');
const { ValidationError, NotFoundError, ForbiddenError } = require('../middleware/errorHandler');
const stellarService = require('../services/stellarService');
const logger = require('../../config/logger');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, JPEG, and PNG are allowed.'));
    }
  }
});

// @route   GET /api/certificates
// @desc    Get certificates for authenticated user
// @access  Private
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const skip = (page - 1) * limit;

  let certificates;
  
  if (req.user.role === 'university') {
    // Universities can see certificates they issued
    certificates = await Certificate.findByIssuer(req.user.university.institutionId, { status })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('issuer.institutionId', 'name shortName')
      .sort({ createdAt: -1 });
  } else {
    // Students and employers can only see their own certificates
    certificates = await Certificate.findByRecipient(req.user.walletAddress, { status })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('issuer.institutionId', 'name shortName')
      .sort({ createdAt: -1 });
  }

  const total = await Certificate.countDocuments(
    req.user.role === 'university' 
      ? { 'issuer.institutionId': req.user.university.institutionId, ...(status && { status }) }
      : { 'recipient.walletAddress': req.user.walletAddress, ...(status && { status }) }
  );

  res.json({
    success: true,
    data: {
      certificates,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// @route   GET /api/certificates/:id
// @desc    Get certificate by ID
// @access  Private
router.get('/:id', authenticate, requireCertificateOwnership, asyncHandler(async (req, res) => {
  const certificate = await Certificate.findById(req.params.id)
    .populate('issuer.institutionId', 'name shortName logo')
    .populate('recipient.walletAddress', 'name email');

  if (!certificate) {
    throw new NotFoundError('Certificate');
  }

  res.json({
    success: true,
    data: {
      certificate
    }
  });
}));

// @route   POST /api/certificates
// @desc    Issue a new certificate
// @access  Private (University only)
router.post('/', 
  authenticate, 
  authorize('university', 'admin'), 
  upload.array('documents', 5),
  asyncHandler(async (req, res) => {
    const {
      recipientName,
      recipientEmail,
      recipientWallet,
      certificateTitle,
      certificateType,
      institution,
      issueDate,
      description,
      metadata = {}
    } = req.body;

    // Validate required fields
    if (!recipientName || !recipientEmail || !recipientWallet || !certificateTitle || !certificateType || !issueDate) {
      throw new ValidationError('Missing required certificate fields');
    }

    // Validate wallet address
    if (!stellarService.validateAddress(recipientWallet)) {
      throw new ValidationError('Invalid recipient wallet address');
    }

    // Check if user can issue certificates
    if (!req.user.canIssueCertificates()) {
      throw new ForbiddenError('You are not authorized to issue certificates');
    }

    // Generate certificate ID
    const certificateId = `CERT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Create certificate data
    const certificateData = {
      certificateId,
      recipient: {
        walletAddress: recipientWallet.toLowerCase(),
        name: recipientName,
        email: recipientEmail.toLowerCase()
      },
      issuer: {
        walletAddress: req.user.walletAddress,
        institutionId: req.user.university.institutionId,
        institutionName: institution || req.user.university.institutionId.name,
        authorizedSigner: req.user.walletAddress
      },
      certificate: {
        title: certificateTitle,
        type: certificateType,
        issueDate: new Date(issueDate),
        description,
        ...metadata
      },
      metadata: {
        supportingDocuments: req.files ? req.files.map(file => ({
          name: file.originalname,
          hash: file.buffer.toString('base64'),
          uploadedAt: new Date()
        })) : [],
        additionalFields: metadata.additionalFields || {}
      },
      blockchain: {
        network: process.env.STELLAR_NETWORK || 'TESTNET'
      }
    };

    // Issue certificate on blockchain
    const blockchainResult = await stellarService.issueCertificate(
      req.user.walletSecret, // This would need to be securely stored
      recipientWallet,
      certificateData
    );

    if (!blockchainResult.success) {
      throw new Error('Failed to issue certificate on blockchain');
    }

    // Update certificate with blockchain data
    certificateData.transactionHash = blockchainResult.transactionHash;
    certificateData.blockchain.blockNumber = blockchainResult.ledger;

    // Save certificate to database
    const certificate = new Certificate(certificateData);
    await certificate.save();

    // Update university statistics
    const University = require('../models/University');
    await University.findByIdAndUpdate(req.user.university.institutionId, {
      $inc: { 'statistics.totalCertificatesIssued': 1, 'statistics.activeCertificates': 1 }
    });

    logger.info(`Certificate issued: ${certificateId} by ${req.user.walletAddress}`);

    res.status(201).json({
      success: true,
      message: 'Certificate issued successfully',
      data: {
        certificate,
        transactionHash: blockchainResult.transactionHash
      }
    });
  })
);

// @route   PUT /api/certificates/:id/revoke
// @desc    Revoke a certificate
// @access  Private (Issuer only)
router.put('/:id/revoke', authenticate, asyncHandler(async (req, res) => {
  const { reason, publicReason } = req.body;
  const certificate = await Certificate.findById(req.params.id);

  if (!certificate) {
    throw new NotFoundError('Certificate');
  }

  // Check if user is authorized to revoke
  const isIssuer = certificate.issuer.walletAddress === req.user.walletAddress;
  const isAdmin = req.user.role === 'admin';

  if (!isIssuer && !isAdmin) {
    throw new ForbiddenError('You are not authorized to revoke this certificate');
  }

  // Revoke on blockchain
  const blockchainResult = await stellarService.revokeCertificate(
    req.user.walletSecret,
    certificate.certificateId,
    reason
  );

  if (!blockchainResult.success) {
    throw new Error('Failed to revoke certificate on blockchain');
  }

  // Revoke in database
  await certificate.revoke(req.user.walletAddress, reason, publicReason);

  logger.info(`Certificate revoked: ${certificate.certificateId} by ${req.user.walletAddress}`);

  res.json({
    success: true,
    message: 'Certificate revoked successfully',
    data: {
      certificate,
      transactionHash: blockchainResult.transactionHash
    }
  });
}));

// @route   POST /api/certificates/:id/share
// @desc    Share a certificate with another user
// @access  Private (Recipient only)
router.post('/:id/share', authenticate, asyncHandler(async (req, res) => {
  const { walletAddress, accessLevel = 'basic', expiresAt } = req.body;
  const certificate = await Certificate.findById(req.params.id);

  if (!certificate) {
    throw new NotFoundError('Certificate');
  }

  // Check if user is certificate recipient
  if (certificate.recipient.walletAddress !== req.user.walletAddress) {
    throw new ForbiddenError('Only certificate recipient can share certificates');
  }

  // Validate wallet address
  if (!stellarService.validateAddress(walletAddress)) {
    throw new ValidationError('Invalid wallet address');
  }

  // Share certificate
  await certificate.share(walletAddress, accessLevel, expiresAt ? new Date(expiresAt) : null);

  logger.info(`Certificate shared: ${certificate.certificateId} to ${walletAddress}`);

  res.json({
    success: true,
    message: 'Certificate shared successfully',
    data: {
      certificateId: certificate.certificateId,
      sharedWith: walletAddress,
      accessLevel
    }
  });
}));

// @route   GET /api/certificates/stats
// @desc    Get certificate statistics
// @access  Private
router.get('/stats', authenticate, asyncHandler(async (req, res) => {
  let stats;

  if (req.user.role === 'university') {
    // University statistics
    stats = await Certificate.aggregate([
      { $match: { 'issuer.institutionId': req.user.university.institutionId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
  } else {
    // Student statistics
    stats = await Certificate.aggregate([
      { $match: { 'recipient.walletAddress': req.user.walletAddress } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
  }

  const statsObject = stats.reduce((acc, stat) => {
    acc[stat._id] = stat.count;
    return acc;
  }, {});

  res.json({
    success: true,
    data: {
      stats: statsObject,
      total: Object.values(statsObject).reduce((sum, count) => sum + count, 0)
    }
  });
}));

// @route   GET /api/certificates/search
// @desc    Search certificates
// @access  Private
router.get('/search', authenticate, asyncHandler(async (req, res) => {
  const { q, type, status, page = 1, limit = 10 } = req.query;
  const skip = (page - 1) * limit;

  // Build search query
  const searchQuery = {};
  
  if (req.user.role === 'university') {
    searchQuery['issuer.institutionId'] = req.user.university.institutionId;
  } else {
    searchQuery['recipient.walletAddress'] = req.user.walletAddress;
  }

  if (q) {
    searchQuery.$or = [
      { 'certificate.title': { $regex: q, $options: 'i' } },
      { 'recipient.name': { $regex: q, $options: 'i' } },
      { 'issuer.institutionName': { $regex: q, $options: 'i' } }
    ];
  }

  if (type) {
    searchQuery['certificate.type'] = type;
  }

  if (status) {
    searchQuery.status = status;
  }

  const certificates = await Certificate.find(searchQuery)
    .skip(skip)
    .limit(parseInt(limit))
    .populate('issuer.institutionId', 'name shortName')
    .sort({ createdAt: -1 });

  const total = await Certificate.countDocuments(searchQuery);

  res.json({
    success: true,
    data: {
      certificates,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

module.exports = router;
