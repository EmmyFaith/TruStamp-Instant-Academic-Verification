const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../../config/logger');

// Authentication middleware
const authenticate = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-preferences');
    
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token or user not found.'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token.'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired.'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Internal server error during authentication.'
    });
  }
};

// Role-based authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions.'
      });
    }

    next();
  };
};

// University verification middleware
const requireUniversityVerification = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (req.user.role !== 'university') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. University role required.'
      });
    }

    if (!req.user.verification.isVerified) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. University account not verified.'
      });
    }

    next();
  } catch (error) {
    logger.error('University verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during verification.'
    });
  }
};

// Employer verification middleware
const requireEmployerVerification = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (req.user.role !== 'employer') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Employer role required.'
      });
    }

    if (!req.user.verification.isVerified) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Employer account not verified.'
      });
    }

    next();
  } catch (error) {
    logger.error('Employer verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during verification.'
    });
  }
};

// Certificate ownership middleware
const requireCertificateOwnership = async (req, res, next) => {
  try {
    const Certificate = require('../models/Certificate');
    const certificateId = req.params.id || req.params.certificateId;
    
    if (!certificateId) {
      return res.status(400).json({
        success: false,
        message: 'Certificate ID is required.'
      });
    }

    const certificate = await Certificate.findById(certificateId);
    
    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: 'Certificate not found.'
      });
    }

    // Check if user is the recipient or issuer
    const isRecipient = certificate.recipient.walletAddress === req.user.walletAddress;
    const isIssuer = certificate.issuer.walletAddress === req.user.walletAddress;
    const isAdmin = req.user.role === 'admin';

    if (!isRecipient && !isIssuer && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to access this certificate.'
      });
    }

    req.certificate = certificate;
    next();
  } catch (error) {
    logger.error('Certificate ownership error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during ownership verification.'
    });
  }
};

// Rate limiting middleware for sensitive operations
const sensitiveOperationRateLimit = (maxRequests = 5, windowMs = 15 * 60 * 1000) => {
  const requests = new Map();
  
  return (req, res, next) => {
    const key = req.user ? req.user.walletAddress : req.ip;
    const now = Date.now();
    const windowStart = now - windowMs;
    
    // Clean old requests
    if (requests.has(key)) {
      const userRequests = requests.get(key).filter(time => time > windowStart);
      requests.set(key, userRequests);
    } else {
      requests.set(key, []);
    }
    
    const userRequests = requests.get(key);
    
    if (userRequests.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.'
      });
    }
    
    userRequests.push(now);
    next();
  };
};

module.exports = {
  authenticate,
  authorize,
  requireUniversityVerification,
  requireEmployerVerification,
  requireCertificateOwnership,
  sensitiveOperationRateLimit
};
