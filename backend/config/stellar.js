const StellarSdk = require('stellar-sdk');

// Stellar network configuration
const STELLAR_NETWORKS = {
  TESTNET: {
    server: new StellarSdk.Server('https://horizon-testnet.stellar.org'),
    networkPassphrase: StellarSdk.Networks.TESTNET,
    friendbotUrl: 'https://friendbot.stellar.org'
  },
  PUBLIC: {
    server: new StellarSdk.Server('https://horizon.stellar.org'),
    networkPassphrase: StellarSdk.Networks.PUBLIC
  }
};

// Get current network configuration
const getNetworkConfig = () => {
  const network = process.env.STELLAR_NETWORK || 'TESTNET';
  return STELLAR_NETWORKS[network];
};

// Certificate contract configuration
const CERTIFICATE_CONTRACT = {
  // This would be the deployed contract address
  address: process.env.CERTIFICATE_CONTRACT_ADDRESS || '',
  // Contract methods
  methods: {
    ISSUE_CERTIFICATE: 'issue_certificate',
    VERIFY_CERTIFICATE: 'verify_certificate',
    REVOKE_CERTIFICATE: 'revoke_certificate',
    TRANSFER_OWNERSHIP: 'transfer_ownership'
  }
};

// Asset configuration for certificate tokens
const CERTIFICATE_ASSET = {
  code: 'CERT',
  issuer: process.env.CERTIFICATE_ASSET_ISSUER || ''
};

// Transaction fee configuration
const TRANSACTION_CONFIG = {
  baseFee: process.env.STELLAR_BASE_FEE || '100',
  timeout: process.env.STELLAR_TIMEOUT || 30
};

module.exports = {
  STELLAR_NETWORKS,
  getNetworkConfig,
  CERTIFICATE_CONTRACT,
  CERTIFICATE_ASSET,
  TRANSACTION_CONFIG
};
