const express = require('express');
const stellarService = require('../services/stellarService');
const { authenticate, asyncHandler } = require('../middleware/auth');
const { ValidationError } = require('../middleware/errorHandler');
const logger = require('../../config/logger');

const router = express.Router();

// @route   POST /api/stellar/create-account
// @desc    Create a new Stellar testnet account
// @access  Private
router.post('/create-account', authenticate, asyncHandler(async (req, res) => {
  const account = await stellarService.createTestnetAccount();

  logger.info(`New Stellar account created: ${account.publicKey}`);

  res.status(201).json({
    success: true,
    message: 'Stellar account created successfully',
    data: {
      publicKey: account.publicKey,
      network: 'testnet'
    }
  });
}));

// @route   GET /api/stellar/balance/:publicKey
// @desc    Get account balance
// @access  Private
router.get('/balance/:publicKey', authenticate, asyncHandler(async (req, res) => {
  const { publicKey } = req.params;

  if (!stellarService.validateAddress(publicKey)) {
    throw new ValidationError('Invalid Stellar address');
  }

  const balances = await stellarService.getBalance(publicKey);

  res.json({
    success: true,
    data: {
      publicKey,
      balances
    }
  });
}));

// @route   GET /api/stellar/transactions/:publicKey
// @desc    Get transaction history for an account
// @access  Private
router.get('/transactions/:publicKey', authenticate, asyncHandler(async (req, res) => {
  const { publicKey } = req.params;
  const { limit = 10, cursor } = req.query;

  if (!stellarService.validateAddress(publicKey)) {
    throw new ValidationError('Invalid Stellar address');
  }

  const history = await stellarService.getTransactionHistory(
    publicKey, 
    parseInt(limit), 
    cursor
  );

  res.json({
    success: true,
    data: {
      publicKey,
      transactions: history.transactions,
      cursor: history.cursor
    }
  });
}));

// @route   POST /api/stellar/send-xlm
// @desc    Send XLM between accounts
// @access  Private
router.post('/send-xlm', authenticate, asyncHandler(async (req, res) => {
  const { fromSecret, toPublicKey, amount, memo } = req.body;

  if (!fromSecret || !toPublicKey || !amount) {
    throw new ValidationError('From secret, to public key, and amount are required');
  }

  if (!stellarService.validateAddress(toPublicKey)) {
    throw new ValidationError('Invalid recipient address');
  }

  const result = await stellarService.sendXLM(fromSecret, toPublicKey, amount, memo);

  logger.info(`XLM sent: ${amount} from ${result.from} to ${result.to}`);

  res.json({
    success: true,
    message: 'XLM sent successfully',
    data: result
  });
}));

// @route   GET /api/stellar/validate-address/:address
// @desc    Validate Stellar address
// @access  Public
router.get('/validate-address/:address', asyncHandler(async (req, res) => {
  const { address } = req.params;
  const isValid = stellarService.validateAddress(address);

  res.json({
    success: true,
    data: {
      address,
      isValid
    }
  });
}));

// @route   POST /api/stellar/generate-keypair
// @desc    Generate new Stellar keypair
// @access  Private
router.post('/generate-keypair', authenticate, asyncHandler(async (req, res) => {
  const keypair = stellarService.generateKeypair();

  logger.info(`New keypair generated: ${keypair.publicKey}`);

  res.json({
    success: true,
    message: 'Keypair generated successfully',
    data: {
      publicKey: keypair.publicKey
      // Note: Secret key is not returned for security
    }
  });
}));

module.exports = router;
