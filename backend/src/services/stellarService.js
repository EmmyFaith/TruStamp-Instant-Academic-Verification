const StellarSdk = require('stellar-sdk');
const { getNetworkConfig, CERTIFICATE_CONTRACT, TRANSACTION_CONFIG } = require('../../config/stellar');
const logger = require('../../config/logger');
const { StellarError } = require('../middleware/errorHandler');

class StellarService {
  constructor() {
    this.networkConfig = getNetworkConfig();
    this.server = this.networkConfig.server;
    this.networkPassphrase = this.networkConfig.networkPassphrase;
  }

  // Create a new account on testnet using friendbot
  async createTestnetAccount() {
    try {
      if (this.networkConfig.networkPassphrase !== StellarSdk.Networks.TESTNET) {
        throw new StellarError('Friendbot is only available on testnet');
      }

      const keypair = StellarSdk.Keypair.random();
      const publicKey = keypair.publicKey();
      
      const response = await fetch(`${this.networkConfig.friendbotUrl}?addr=${publicKey}`);
      
      if (!response.ok) {
        throw new StellarError('Failed to create testnet account');
      }

      const accountData = await response.json();
      
      return {
        publicKey,
        secretKey: keypair.secret(),
        accountData
      };
    } catch (error) {
      logger.error('Error creating testnet account:', error);
      throw new StellarError('Failed to create testnet account', error);
    }
  }

  // Get account information
  async getAccount(publicKey) {
    try {
      const account = await this.server.loadAccount(publicKey);
      return account;
    } catch (error) {
      logger.error('Error loading account:', error);
      throw new StellarError('Failed to load account', error);
    }
  }

  // Build and submit a certificate issuance transaction
  async issueCertificate(issuerSecret, recipientPublicKey, certificateData) {
    try {
      const issuerKeypair = StellarSdk.Keypair.fromSecret(issuerSecret);
      const issuerPublicKey = issuerKeypair.publicKey();
      
      // Load issuer account
      const account = await this.getAccount(issuerPublicKey);
      
      // Create transaction
      const transaction = new StellarSdk.TransactionBuilder(account, {
        fee: TRANSACTION_CONFIG.baseFee,
        networkPassphrase: this.networkPassphrase
      });

      // Add certificate issuance operation
      // This would be a smart contract call in a real implementation
      const manageDataOp = StellarSdk.Operation.manageData({
        name: `cert_${Date.now()}`,
        value: JSON.stringify({
          type: 'certificate_issuance',
          recipient: recipientPublicKey,
          certificate: certificateData,
          timestamp: new Date().toISOString()
        })
      });

      transaction.addOperation(manageDataOp);
      
      // Add memo for certificate identification
      transaction.addMemo(StellarSdk.Memo.text(`CERT:${certificateData.certificateId}`));
      
      // Build transaction
      const builtTransaction = transaction.setTimeout(TRANSACTION_CONFIG.timeout).build();
      
      // Sign transaction
      builtTransaction.sign(issuerKeypair);
      
      // Submit transaction
      const result = await this.server.submitTransaction(builtTransaction);
      
      return {
        success: true,
        transactionHash: result.hash,
        ledger: result.ledger,
        certificateId: certificateData.certificateId
      };
    } catch (error) {
      logger.error('Error issuing certificate:', error);
      throw new StellarError('Failed to issue certificate', error);
    }
  }

  // Verify certificate on blockchain
  async verifyCertificate(certificateId, transactionHash) {
    try {
      // Get transaction details
      const transaction = await this.server.transactions()
        .transaction(transactionHash)
        .call();

      // Verify transaction structure
      if (!transaction.operations || transaction.operations.length === 0) {
        throw new StellarError('Invalid transaction: No operations found');
      }

      // Check for certificate issuance operation
      const certificateOp = transaction.operations.find(op => 
        op.type === 'manageData' && op.name.startsWith('cert_')
      );

      if (!certificateOp) {
        throw new StellarError('Certificate operation not found in transaction');
      }

      // Parse certificate data
      const certificateData = JSON.parse(certificateOp.value.toString('utf8'));
      
      // Verify certificate ID matches
      if (certificateData.certificate.certificateId !== certificateId) {
        throw new StellarError('Certificate ID mismatch');
      }

      // Verify transaction is successful
      if (!transaction.successful) {
        throw new StellarError('Transaction was not successful');
      }

      return {
        isValid: true,
        certificateData,
        transaction: {
          hash: transaction.hash,
          ledger: transaction.ledger,
          createdAt: transaction.created_at,
          sourceAccount: transaction.source_account
        }
      };
    } catch (error) {
      logger.error('Error verifying certificate:', error);
      
      if (error instanceof StellarError) {
        throw error;
      }
      
      return {
        isValid: false,
        error: error.message
      };
    }
  }

  // Revoke certificate
  async revokeCertificate(issuerSecret, certificateId, reason) {
    try {
      const issuerKeypair = StellarSdk.Keypair.fromSecret(issuerSecret);
      const issuerPublicKey = issuerKeypair.publicKey();
      
      // Load issuer account
      const account = await this.getAccount(issuerPublicKey);
      
      // Create revocation transaction
      const transaction = new StellarSdk.TransactionBuilder(account, {
        fee: TRANSACTION_CONFIG.baseFee,
        networkPassphrase: this.networkPassphrase
      });

      // Add revocation operation
      const manageDataOp = StellarSdk.Operation.manageData({
        name: `revoke_${certificateId}`,
        value: JSON.stringify({
          type: 'certificate_revocation',
          certificateId,
          reason,
          timestamp: new Date().toISOString()
        })
      });

      transaction.addOperation(manageDataOp);
      transaction.addMemo(StellarSdk.Memo.text(`REVOKE:${certificateId}`));
      
      // Build and sign transaction
      const builtTransaction = transaction.setTimeout(TRANSACTION_CONFIG.timeout).build();
      builtTransaction.sign(issuerKeypair);
      
      // Submit transaction
      const result = await this.server.submitTransaction(builtTransaction);
      
      return {
        success: true,
        transactionHash: result.hash,
        ledger: result.ledger,
        certificateId
      };
    } catch (error) {
      logger.error('Error revoking certificate:', error);
      throw new StellarError('Failed to revoke certificate', error);
    }
  }

  // Get account balance
  async getBalance(publicKey) {
    try {
      const account = await this.getAccount(publicKey);
      const balances = account.balances.map(balance => ({
        asset_type: balance.asset_type,
        asset_code: balance.asset_code,
        asset_issuer: balance.asset_issuer,
        balance: balance.balance
      }));

      return balances;
    } catch (error) {
      logger.error('Error getting balance:', error);
      throw new StellarError('Failed to get account balance', error);
    }
  }

  // Send XLM between accounts
  async sendXLM(fromSecret, toPublicKey, amount, memo = '') {
    try {
      const fromKeypair = StellarSdk.Keypair.fromSecret(fromSecret);
      const fromPublicKey = fromKeypair.publicKey();
      
      // Load sender account
      const account = await this.getAccount(fromPublicKey);
      
      // Create payment transaction
      const transaction = new StellarSdk.TransactionBuilder(account, {
        fee: TRANSACTION_CONFIG.baseFee,
        networkPassphrase: this.networkPassphrase
      });

      const paymentOp = StellarSdk.Operation.payment({
        destination: toPublicKey,
        asset: StellarSdk.Asset.native(),
        amount: amount.toString()
      });

      transaction.addOperation(paymentOp);
      
      if (memo) {
        transaction.addMemo(StellarSdk.Memo.text(memo));
      }
      
      // Build and sign transaction
      const builtTransaction = transaction.setTimeout(TRANSACTION_CONFIG.timeout).build();
      builtTransaction.sign(fromKeypair);
      
      // Submit transaction
      const result = await this.server.submitTransaction(builtTransaction);
      
      return {
        success: true,
        transactionHash: result.hash,
        ledger: result.ledger,
        amount,
        from: fromPublicKey,
        to: toPublicKey
      };
    } catch (error) {
      logger.error('Error sending XLM:', error);
      throw new StellarError('Failed to send XLM', error);
    }
  }

  // Get transaction history for an account
  async getTransactionHistory(publicKey, limit = 10, cursor = null) {
    try {
      let callBuilder = this.server.transactions()
        .forAccount(publicKey)
        .limit(limit)
        .order('desc');

      if (cursor) {
        callBuilder = callBuilder.cursor(cursor);
      }

      const transactions = await callBuilder.call();
      
      return {
        transactions: transactions.records,
        cursor: transactions.next
      };
    } catch (error) {
      logger.error('Error getting transaction history:', error);
      throw new StellarError('Failed to get transaction history', error);
    }
  }

  // Validate Stellar address
  validateAddress(address) {
    try {
      StellarSdk.StrKey.decodeEd25519PublicKey(address);
      return true;
    } catch (error) {
      return false;
    }
  }

  // Generate keypair
  generateKeypair() {
    const keypair = StellarSdk.Keypair.random();
    return {
      publicKey: keypair.publicKey(),
      secretKey: keypair.secret()
    };
  }
}

module.exports = new StellarService();
