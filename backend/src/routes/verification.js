const express = require('express');
const Certificate = require('../models/Certificate');
const { authenticate, authorize, asyncHandler } = require('../middleware/auth');
const { ValidationError, NotFoundError } = require('../middleware/errorHandler');
const stellarService = require('../services/stellarService');
const logger = require('../../config/logger');

const router = express.Router();

// @route   POST /api/verification/verify
// @desc    Verify a certificate
// @access  Public
router.post('/verify', asyncHandler(async (req, res) => {
  const { certificateId, transactionHash } = req.body;

  if (!certificateId || !transactionHash) {
    throw new ValidationError('Certificate ID and transaction hash are required');
  }

  // First check if certificate exists in our database
  const certificate = await Certificate.findByCertificateId(certificateId);
  
  if (!certificate) {
    return res.json({
      success: false,
      message: 'Certificate not found in database',
      data: {
        isValid: false,
        error: 'Certificate not found'
      }
    });
  }

  // Verify on blockchain
  const blockchainResult = await stellarService.verifyCertificate(certificateId, transactionHash);

  if (!blockchainResult.isValid) {
    return res.json({
      success: false,
      message: 'Certificate verification failed on blockchain',
      data: {
        isValid: false,
        error: blockchainResult.error,
        certificate: {
          id: certificate.certificateId,
          title: certificate.certificate.title,
          institution: certificate.issuer.institutionName
        }
      }
    });
  }

  // Update verification statistics
  await certificate.verify(req.ip || 'unknown', req.ip);

  logger.info(`Certificate verified: ${certificateId}`);

  res.json({
    success: true,
    message: 'Certificate verified successfully',
    data: {
      isValid: true,
      certificate: {
        id: certificate.certificateId,
        title: certificate.certificate.title,
        type: certificate.certificate.type,
        recipient: certificate.recipient.name,
        institution: certificate.issuer.institutionName,
        issueDate: certificate.certificate.issueDate,
        status: certificate.status,
        blockchain: blockchainResult.transaction
      },
      verification: {
        timestamp: new Date(),
        verifier: 'TruStamp Network',
        network: process.env.STELLAR_NETWORK || 'TESTNET'
      }
    }
  });
}));

// @route   GET /api/verification/:certificateId
// @desc    Get certificate verification status
// @access  Public
router.get('/:certificateId', asyncHandler(async (req, res) => {
  const { certificateId } = req.params;

  const certificate = await Certificate.findByCertificateId(certificateId);

  if (!certificate) {
    throw new NotFoundError('Certificate');
  }

  // Return public verification information
  res.json({
    success: true,
    data: {
      certificate: {
        id: certificate.certificateId,
        title: certificate.certificate.title,
        type: certificate.certificate.type,
        institution: certificate.issuer.institutionName,
        issueDate: certificate.certificate.issueDate,
        status: certificate.status,
        isRevoked: certificate.revocation.isRevoked,
        verificationAttempts: certificate.verification.verificationAttempts,
        lastVerified: certificate.verification.lastVerified
      }
    }
  });
}));

// @route   POST /api/verification/bulk
// @desc    Verify multiple certificates
// @access  Private (Employer only)
router.post('/bulk', authenticate, authorize('employer'), asyncHandler(async (req, res) => {
  const { certificates } = req.body;

  if (!certificates || !Array.isArray(certificates)) {
    throw new ValidationError('Certificates array is required');
  }

  if (certificates.length > 50) {
    throw new ValidationError('Maximum 50 certificates can be verified at once');
  }

  const results = [];

  for (const cert of certificates) {
    try {
      const certificate = await Certificate.findByCertificateId(cert.certificateId);
      
      if (!certificate) {
        results.push({
          certificateId: cert.certificateId,
          isValid: false,
          error: 'Certificate not found'
        });
        continue;
      }

      const blockchainResult = await stellarService.verifyCertificate(cert.certificateId, cert.transactionHash);

      if (blockchainResult.isValid) {
        await certificate.verify(req.user.walletAddress, req.ip);
        results.push({
          certificateId: cert.certificateId,
          isValid: true,
          certificate: {
            title: certificate.certificate.title,
            recipient: certificate.recipient.name,
            institution: certificate.issuer.institutionName
          }
        });
      } else {
        results.push({
          certificateId: cert.certificateId,
          isValid: false,
          error: blockchainResult.error
        });
      }
    } catch (error) {
      results.push({
        certificateId: cert.certificateId,
        isValid: false,
        error: error.message
      });
    }
  }

  // Update employer statistics
  const successfulVerifications = results.filter(r => r.isValid).length;
  const failedVerifications = results.filter(r => !r.isValid).length;
  
  const Employer = require('../models/Employer');
  await Employer.findByIdAndUpdate(req.user.employer.companyId, {
    $inc: { 
      'statistics.totalVerificationRequests': results.length,
      'statistics.successfulVerifications': successfulVerifications,
      'statistics.failedVerifications': failedVerifications
    },
    'statistics.lastActivity': new Date()
  });

  logger.info(`Bulk verification completed: ${successfulVerifications}/${results.length} successful`);

  res.json({
    success: true,
    message: `Verified ${results.length} certificates`,
    data: {
      results,
      summary: {
        total: results.length,
        successful: successfulVerifications,
        failed: failedVerifications
      }
    }
  });
}));

// @route   GET /api/verification/stats
// @desc    Get verification statistics
// @access  Private (Admin only)
router.get('/stats', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
  const stats = await Certificate.getVerificationStats();
  
  res.json({
    success: true,
    data: {
      stats
    }
  });
}));

module.exports = router;
