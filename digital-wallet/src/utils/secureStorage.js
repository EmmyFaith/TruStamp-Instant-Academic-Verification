import CryptoJS from 'crypto-js';

class SecureStorage {
  constructor() {
    this.storageKey = 'trustamp_wallets';
  }

  // Store wallet data securely
  async storeWallet(walletData) {
    try {
      // Get existing wallets
      const existingWallets = await this.getAllWallets();
      
      // Update or add wallet
      const walletIndex = existingWallets.findIndex(w => w.publicKey === walletData.publicKey);
      
      if (walletIndex >= 0) {
        existingWallets[walletIndex] = walletData;
      } else {
        existingWallets.push(walletData);
      }

      // Store in localStorage (in production, use more secure storage)
      const encryptedData = this.encryptData(JSON.stringify(existingWallets));
      localStorage.setItem(this.storageKey, encryptedData);
      
      return true;
    } catch (error) {
      console.error('Error storing wallet:', error);
      throw new Error('Failed to store wallet');
    }
  }

  // Get wallet by public key
  async getWallet(publicKey) {
    try {
      const wallets = await this.getAllWallets();
      return wallets.find(wallet => wallet.publicKey === publicKey);
    } catch (error) {
      console.error('Error getting wallet:', error);
      throw new Error('Failed to get wallet');
    }
  }

  // Get all wallets
  async getAllWallets() {
    try {
      const encryptedData = localStorage.getItem(this.storageKey);
      
      if (!encryptedData) {
        return [];
      }

      const decryptedData = this.decryptData(encryptedData);
      return JSON.parse(decryptedData);
    } catch (error) {
      console.error('Error getting all wallets:', error);
      return [];
    }
  }

  // Delete wallet
  async deleteWallet(publicKey) {
    try {
      const wallets = await this.getAllWallets();
      const filteredWallets = wallets.filter(wallet => wallet.publicKey !== publicKey);
      
      const encryptedData = this.encryptData(JSON.stringify(filteredWallets));
      localStorage.setItem(this.storageKey, encryptedData);
      
      return true;
    } catch (error) {
      console.error('Error deleting wallet:', error);
      throw new Error('Failed to delete wallet');
    }
  }

  // Clear all wallets
  async clearAllWallets() {
    try {
      localStorage.removeItem(this.storageKey);
      return true;
    } catch (error) {
      console.error('Error clearing wallets:', error);
      throw new Error('Failed to clear wallets');
    }
  }

  // Encrypt data
  encryptData(data) {
    const secretKey = this.getOrCreateSecretKey();
    return CryptoJS.AES.encrypt(data, secretKey).toString();
  }

  // Decrypt data
  decryptData(encryptedData) {
    try {
      const secretKey = this.getOrCreateSecretKey();
      const bytes = CryptoJS.AES.decrypt(encryptedData, secretKey);
      return bytes.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      console.error('Error decrypting data:', error);
      throw new Error('Failed to decrypt data');
    }
  }

  // Get or create secret key for encryption
  getOrCreateSecretKey() {
    const keyStorageKey = 'trustamp_encryption_key';
    let secretKey = localStorage.getItem(keyStorageKey);
    
    if (!secretKey) {
      // Generate a new secret key
      secretKey = CryptoJS.lib.WordArray.random(256/8).toString();
      localStorage.setItem(keyStorageKey, secretKey);
    }
    
    return secretKey;
  }

  // Store certificate separately for better organization
  async storeCertificate(publicKey, certificate) {
    try {
      const certificates = await this.getCertificates(publicKey);
      certificates.push(certificate);
      
      const storageKey = `certificates_${publicKey}`;
      const encryptedData = this.encryptData(JSON.stringify(certificates));
      localStorage.setItem(storageKey, encryptedData);
      
      return true;
    } catch (error) {
      console.error('Error storing certificate:', error);
      throw new Error('Failed to store certificate');
    }
  }

  // Get certificates for a wallet
  async getCertificates(publicKey) {
    try {
      const storageKey = `certificates_${publicKey}`;
      const encryptedData = localStorage.getItem(storageKey);
      
      if (!encryptedData) {
        return [];
      }

      const decryptedData = this.decryptData(encryptedData);
      return JSON.parse(decryptedData);
    } catch (error) {
      console.error('Error getting certificates:', error);
      return [];
    }
  }

  // Remove certificate
  async removeCertificate(publicKey, certificateId) {
    try {
      const certificates = await this.getCertificates(publicKey);
      const filteredCertificates = certificates.filter(cert => cert.id !== certificateId);
      
      const storageKey = `certificates_${publicKey}`;
      const encryptedData = this.encryptData(JSON.stringify(filteredCertificates));
      localStorage.setItem(storageKey, encryptedData);
      
      return true;
    } catch (error) {
      console.error('Error removing certificate:', error);
      throw new Error('Failed to remove certificate');
    }
  }

  // Export wallet data as JSON
  async exportWalletData(publicKey) {
    try {
      const wallet = await this.getWallet(publicKey);
      const certificates = await this.getCertificates(publicKey);
      
      return {
        wallet,
        certificates,
        exportedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error exporting wallet data:', error);
      throw new Error('Failed to export wallet data');
    }
  }

  // Import wallet data from JSON
  async importWalletData(walletData, certificates = []) {
    try {
      // Validate wallet data
      if (!walletData.publicKey || !walletData.encryptedSecret) {
        throw new Error('Invalid wallet data');
      }

      // Store wallet
      await this.storeWallet(walletData);
      
      // Store certificates
      for (const certificate of certificates) {
        await this.storeCertificate(walletData.publicKey, certificate);
      }
      
      return true;
    } catch (error) {
      console.error('Error importing wallet data:', error);
      throw new Error('Failed to import wallet data');
    }
  }

  // Check if wallet exists
  async walletExists(publicKey) {
    try {
      const wallet = await this.getWallet(publicKey);
      return wallet !== undefined;
    } catch (error) {
      return false;
    }
  }

  // Get wallet count
  async getWalletCount() {
    try {
      const wallets = await this.getAllWallets();
      return wallets.length;
    } catch (error) {
      return 0;
    }
  }

  // Backup all wallets
  async backupAllWallets() {
    try {
      const wallets = await this.getAllWallets();
      const backupData = {
        wallets,
        certificates: {},
        backupDate: new Date().toISOString(),
        version: '1.0'
      };

      // Collect all certificates
      for (const wallet of wallets) {
        const certificates = await this.getCertificates(wallet.publicKey);
        backupData.certificates[wallet.publicKey] = certificates;
      }

      return backupData;
    } catch (error) {
      console.error('Error backing up wallets:', error);
      throw new Error('Failed to backup wallets');
    }
  }

  // Restore from backup
  async restoreFromBackup(backupData) {
    try {
      // Validate backup data
      if (!backupData.wallets || !Array.isArray(backupData.wallets)) {
        throw new Error('Invalid backup data');
      }

      // Clear existing data
      await this.clearAllWallets();

      // Restore wallets
      for (const wallet of backupData.wallets) {
        await this.storeWallet(wallet);
      }

      // Restore certificates
      if (backupData.certificates) {
        for (const [publicKey, certificates] of Object.entries(backupData.certificates)) {
          for (const certificate of certificates) {
            await this.storeCertificate(publicKey, certificate);
          }
        }
      }

      return true;
    } catch (error) {
      console.error('Error restoring from backup:', error);
      throw new Error('Failed to restore from backup');
    }
  }
}

export default SecureStorage;
