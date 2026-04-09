import * as StellarSdk from '@stellar/stellar-sdk';
import CryptoJS from 'crypto-js';
import { SecureStorage } from '../utils/secureStorage';

class WalletService {
  constructor() {
    this.network = StellarSdk.Networks.TESTNET;
    this.server = new StellarSdk.Server('https://horizon-testnet.stellar.org');
    this.storage = new SecureStorage();
    this.currentKeypair = null;
  }

  // Create a new wallet
  async createWallet(password, walletName = 'TruStamp Wallet') {
    try {
      // Generate new keypair
      const keypair = StellarSdk.Keypair.random();
      
      // Encrypt the secret key
      const encryptedSecret = this.encryptSecret(keypair.secret(), password);
      
      // Store wallet information
      const walletData = {
        name: walletName,
        publicKey: keypair.publicKey(),
        encryptedSecret,
        network: this.network,
        createdAt: new Date().toISOString(),
        certificates: []
      };

      await this.storage.storeWallet(walletData);
      
      // Fund the account on testnet
      await this.fundTestnetAccount(keypair.publicKey());
      
      this.currentKeypair = keypair;
      
      return {
        publicKey: keypair.publicKey(),
        walletName,
        success: true
      };
    } catch (error) {
      console.error('Error creating wallet:', error);
      throw new Error('Failed to create wallet');
    }
  }

  // Import existing wallet
  async importWallet(secretKey, password, walletName = 'Imported Wallet') {
    try {
      // Validate secret key
      const keypair = StellarSdk.Keypair.fromSecret(secretKey);
      
      // Encrypt the secret key
      const encryptedSecret = this.encryptSecret(secretKey, password);
      
      // Store wallet information
      const walletData = {
        name: walletName,
        publicKey: keypair.publicKey(),
        encryptedSecret,
        network: this.network,
        createdAt: new Date().toISOString(),
        certificates: []
      };

      await this.storage.storeWallet(walletData);
      this.currentKeypair = keypair;
      
      return {
        publicKey: keypair.publicKey(),
        walletName,
        success: true
      };
    } catch (error) {
      console.error('Error importing wallet:', error);
      throw new Error('Failed to import wallet');
    }
  }

  // Load existing wallet
  async loadWallet(publicKey, password) {
    try {
      const walletData = await this.storage.getWallet(publicKey);
      
      if (!walletData) {
        throw new Error('Wallet not found');
      }

      // Decrypt the secret key
      const secretKey = this.decryptSecret(walletData.encryptedSecret, password);
      
      // Create keypair
      const keypair = StellarSdk.Keypair.fromSecret(secretKey);
      
      this.currentKeypair = keypair;
      
      return {
        publicKey: keypair.publicKey(),
        walletName: walletData.name,
        success: true
      };
    } catch (error) {
      console.error('Error loading wallet:', error);
      throw new Error('Failed to load wallet');
    }
  }

  // Get account balance
  async getBalance() {
    if (!this.currentKeypair) {
      throw new Error('No wallet loaded');
    }

    try {
      const account = await this.server.loadAccount(this.currentKeypair.publicKey());
      const balances = account.balances.map(balance => ({
        asset_type: balance.asset_type,
        asset_code: balance.asset_code,
        asset_issuer: balance.asset_issuer,
        balance: balance.balance
      }));

      return balances;
    } catch (error) {
      console.error('Error getting balance:', error);
      throw new Error('Failed to get balance');
    }
  }

  // Get transaction history
  async getTransactionHistory(limit = 10) {
    if (!this.currentKeypair) {
      throw new Error('No wallet loaded');
    }

    try {
      const transactions = await this.server.transactions()
        .forAccount(this.currentKeypair.publicKey())
        .limit(limit)
        .order('desc')
        .call();

      return transactions.records;
    } catch (error) {
      console.error('Error getting transaction history:', error);
      throw new Error('Failed to get transaction history');
    }
  }

  // Sign transaction
  async signTransaction(transactionXDR) {
    if (!this.currentKeypair) {
      throw new Error('No wallet loaded');
    }

    try {
      const transaction = StellarSdk.TransactionBuilder.fromXDR(transactionXDR, this.network);
      transaction.sign(this.currentKeypair);
      
      return transaction.toXDR();
    } catch (error) {
      console.error('Error signing transaction:', error);
      throw new Error('Failed to sign transaction');
    }
  }

  // Add certificate to wallet
  async addCertificate(certificateData) {
    if (!this.currentKeypair) {
      throw new Error('No wallet loaded');
    }

    try {
      const walletData = await this.storage.getWallet(this.currentKeypair.publicKey());
      
      if (!walletData) {
        throw new Error('Wallet not found');
      }

      // Add certificate to wallet
      const certificate = {
        id: certificateData.certificateId,
        title: certificateData.title,
        type: certificateData.type,
        issuer: certificateData.issuer,
        issueDate: certificateData.issueDate,
        transactionHash: certificateData.transactionHash,
        verificationCode: certificateData.verificationCode,
        addedAt: new Date().toISOString(),
        status: 'active'
      };

      walletData.certificates.push(certificate);
      await this.storage.storeWallet(walletData);

      return certificate;
    } catch (error) {
      console.error('Error adding certificate:', error);
      throw new Error('Failed to add certificate');
    }
  }

  // Get all certificates
  async getCertificates() {
    if (!this.currentKeypair) {
      throw new Error('No wallet loaded');
    }

    try {
      const walletData = await this.storage.getWallet(this.currentKeypair.publicKey());
      
      if (!walletData) {
        throw new Error('Wallet not found');
      }

      return walletData.certificates || [];
    } catch (error) {
      console.error('Error getting certificates:', error);
      throw new Error('Failed to get certificates');
    }
  }

  // Remove certificate from wallet
  async removeCertificate(certificateId) {
    if (!this.currentKeypair) {
      throw new Error('No wallet loaded');
    }

    try {
      const walletData = await this.storage.getWallet(this.currentKeypair.publicKey());
      
      if (!walletData) {
        throw new Error('Wallet not found');
      }

      walletData.certificates = walletData.certificates.filter(cert => cert.id !== certificateId);
      await this.storage.storeWallet(walletData);

      return true;
    } catch (error) {
      console.error('Error removing certificate:', error);
      throw new Error('Failed to remove certificate');
    }
  }

  // Export wallet
  async exportWallet(password) {
    if (!this.currentKeypair) {
      throw new Error('No wallet loaded');
    }

    try {
      const walletData = await this.storage.getWallet(this.currentKeypair.publicKey());
      
      if (!walletData) {
        throw new Error('Wallet not found');
      }

      // Create export data (without secret key for security)
      const exportData = {
        name: walletData.name,
        publicKey: walletData.publicKey,
        network: walletData.network,
        createdAt: walletData.createdAt,
        certificates: walletData.certificates,
        exportedAt: new Date().toISOString()
      };

      return exportData;
    } catch (error) {
      console.error('Error exporting wallet:', error);
      throw new Error('Failed to export wallet');
    }
  }

  // Generate QR code for receiving certificates
  generateReceiveQRCode() {
    if (!this.currentKeypair) {
      throw new Error('No wallet loaded');
    }

    const qrData = {
      type: 'certificate_receive',
      publicKey: this.currentKeypair.publicKey(),
      walletName: 'TruStamp Wallet',
      timestamp: new Date().toISOString()
    };

    return JSON.stringify(qrData);
  }

  // Generate QR code for sharing certificate
  generateShareQRCode(certificateId, accessLevel = 'basic') {
    if (!this.currentKeypair) {
      throw new Error('No wallet loaded');
    }

    const qrData = {
      type: 'certificate_share',
      publicKey: this.currentKeypair.publicKey(),
      certificateId,
      accessLevel,
      timestamp: new Date().toISOString()
    };

    return JSON.stringify(qrData);
  }

  // Helper methods
  encryptSecret(secret, password) {
    return CryptoJS.AES.encrypt(secret, password).toString();
  }

  decryptSecret(encryptedSecret, password) {
    const bytes = CryptoJS.AES.decrypt(encryptedSecret, password);
    return bytes.toString(CryptoJS.enc.Utf8);
  }

  async fundTestnetAccount(publicKey) {
    try {
      const response = await fetch(`https://friendbot.stellar.org?addr=${publicKey}`);
      if (!response.ok) {
        throw new Error('Failed to fund testnet account');
      }
      return await response.json();
    } catch (error) {
      console.error('Error funding testnet account:', error);
      throw error;
    }
  }

  // Get all stored wallets
  async getAllWallets() {
    try {
      return await this.storage.getAllWallets();
    } catch (error) {
      console.error('Error getting all wallets:', error);
      throw new Error('Failed to get wallets');
    }
  }

  // Delete wallet
  async deleteWallet(publicKey) {
    try {
      await this.storage.deleteWallet(publicKey);
      
      if (this.currentKeypair && this.currentKeypair.publicKey() === publicKey) {
        this.currentKeypair = null;
      }
      
      return true;
    } catch (error) {
      console.error('Error deleting wallet:', error);
      throw new Error('Failed to delete wallet');
    }
  }

  // Get current wallet info
  getCurrentWallet() {
    if (!this.currentKeypair) {
      return null;
    }

    return {
      publicKey: this.currentKeypair.publicKey(),
      network: this.network
    };
  }
}

export default WalletService;
