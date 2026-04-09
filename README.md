# TruStamp - Instant Academic Verification

A decentralized identity framework where universities and certifying bodies issue digital, tamper-proof certificates directly to a student's private digital wallet. Built on Stellar blockchain for fast, low-cost transactions.

## The Problem

Verifying a university degree or professional certification during a job hunt takes weeks of manual back-and-forth between HR departments and educational institutions. Resume fraud costs companies billions annually and damages hiring integrity.

## The Solution

TruStamp transforms weeks of manual verification into seconds of cryptographic certainty. Universities issue tamper-proof certificates directly to student wallets on Stellar blockchain, enabling instant verification with a single cryptographic signature.

## Key Features

- **Instant Verification**: Verify certificates in under 3 seconds
- **Tamper-Proof**: Blockchain-based certificates that cannot be forged
- **Private Wallet**: Students own and control their academic credentials
- **Zero Fraud**: Mathematical certainty eliminates fake credentials
- **Stellar Integration**: Fast, low-cost transactions on Stellar network
- **Multi-Platform**: Web app, mobile wallet, and API access

## Architecture

```
Frontend (React)     Backend (Node.js)     Stellar Network     Database
     |                    |                      |               |
  Web3 Wallet         API Server          Smart Contracts    MongoDB
     |                    |                      |               |
  User Interface   Certificate Mgmt   Certificate Logic   User Data
```

## Project Structure

```
TruStamp/
|-- frontend/                 # React Web3 application
|   |-- src/
|   |   |-- components/       # UI components
|   |   |-- hooks/           # Custom React hooks
|   |   |-- services/        # API and Stellar services
|   |   |-- utils/           # Helper functions
|   |   |-- pages/           # Page components
|   |   `-- App.js
|   |-- public/
|   `-- package.json
|
|-- backend/                  # Node.js API server
|   |-- src/
|   |   |-- controllers/     # Route controllers
|   |   |-- models/          # Database models
|   |   |-- services/        # Business logic
|   |   |-- middleware/      # Express middleware
|   |   |-- routes/          # API routes
|   |   `-- app.js
|   |-- config/              # Configuration files
|   `-- package.json
|
|-- smart-contracts/          # Stellar smart contracts
|   |-- src/
|   |   |-- lib.rs          # Main contract logic
|   |   |-- types.rs        # Type definitions
|   |   |-- certificate.rs  # Certificate operations
|   |   `-- errors.rs       # Error handling
|   |-- scripts/             # Deployment scripts
|   |-- Cargo.toml
|   `-- package.json
|
|-- digital-wallet/          # Standalone wallet app
|   |-- src/
|   |   |-- components/     # Wallet UI components
|   |   |-- screens/        # App screens
|   |   |-- services/       # Wallet services
|   |   `-- utils/          # Utility functions
|   `-- package.json
|
|-- docs/                    # Documentation
|   |-- api/                 # API documentation
|   |-- user-guide/          # User guides
|   `-- technical/           # Technical docs
|
`-- README.md
```

## Technology Stack

### Frontend
- **React 18** - Modern UI framework
- **TypeScript** - Type safety
- **TailwindCSS** - Utility-first styling
- **Stellar SDK** - Blockchain integration
- **React Query** - Data fetching
- **React Router** - Navigation

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **Stellar SDK** - Blockchain integration
- **JWT** - Authentication
- **Winston** - Logging

### Smart Contracts
- **Rust** - Smart contract language
- **Soroban** - Stellar smart contract platform
- **Stellar CLI** - Deployment tools

### Digital Wallet
- **React Native** - Mobile development
- **Stellar SDK** - Blockchain integration
- **Secure Storage** - Encrypted key management
- **QR Code** - Certificate sharing

## Getting Started

### Prerequisites

- Node.js 16+
- MongoDB
- Rust (for smart contracts)
- Stellar CLI

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/trustamp/trustamp.git
   cd trustamp
   ```

2. **Install dependencies**
   ```bash
   # Frontend
   cd frontend
   npm install
   
   # Backend
   cd ../backend
   npm install
   
   # Smart Contracts
   cd ../smart-contracts
   cargo build
   
   # Digital Wallet
   cd ../digital-wallet
   npm install
   ```

3. **Environment Setup**
   ```bash
   # Backend environment variables
   cd backend
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Database Setup**
   ```bash
   # Start MongoDB
   mongod
   
   # The backend will auto-connect
   ```

5. **Deploy Smart Contracts**
   ```bash
   cd smart-contracts
   npm run deploy
   ```

6. **Start the Applications**
   ```bash
   # Backend (Terminal 1)
   cd backend
   npm run dev
   
   # Frontend (Terminal 2)
   cd frontend
   npm start
   
   # Digital Wallet (Terminal 3)
   cd digital-wallet
   npm start
   ```

## API Documentation

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/verify-wallet` - Verify wallet ownership

### Certificates
- `GET /api/certificates` - Get user certificates
- `POST /api/certificates` - Issue new certificate
- `GET /api/certificates/:id` - Get certificate details
- `PUT /api/certificates/:id/revoke` - Revoke certificate

### Verification
- `POST /api/verification/verify` - Verify certificate
- `GET /api/verification/:id` - Get verification status
- `POST /api/verification/bulk` - Bulk verification

### Universities
- `GET /api/universities` - Get verified universities
- `POST /api/universities` - Register university
- `POST /api/universities/:id/signers` - Add authorized signer

### Employers
- `GET /api/employers` - Get verified employers
- `POST /api/employers` - Register employer
- `POST /api/employers/:id/users` - Add authorized user

## Smart Contract Functions

### Certificate Contract
```rust
// Core functions
fn issue_certificate(issuer: Address, recipient: Address, data: CertificateData) -> Result<u64>
fn verify_certificate(certificate_id: u64) -> Result<VerificationResult>
fn revoke_certificate(certificate_id: u64, issuer: Address, reason: String) -> Result<()>
fn get_certificate(certificate_id: u64) -> Result<Option<CertificateData>>
```

## Usage Examples

### Issuing a Certificate
```javascript
// Backend - Issue certificate
const certificateData = {
  title: "Bachelor of Computer Science",
  type: "degree",
  recipient: "G...",
  issueDate: "2024-01-15",
  description: "Computer Science degree"
};

const result = await stellarService.issueCertificate(issuerSecret, recipient, certificateData);
```

### Verifying a Certificate
```javascript
// Frontend - Verify certificate
const verification = await api.post('/verification/verify', {
  certificateId: 'CERT-123456789',
  transactionHash: '0x...'
});

if (verification.data.isValid) {
  console.log('Certificate is valid!');
}
```

### Mobile Wallet - Create Wallet
```javascript
// Digital Wallet - Create new wallet
const wallet = await walletService.createWallet(password, 'My Wallet');
console.log('Wallet created:', wallet.publicKey);
```

## Security Considerations

### Blockchain Security
- Multi-signature requirements for critical operations
- Time-locked transactions for enhanced security
- Asset authorization and validation
- Network selection (testnet/mainnet) controls

### Application Security
- JWT token expiration and refresh
- Rate limiting on sensitive endpoints
- Input validation and sanitization
- HTTPS enforcement in production
- Encrypted private key storage

### Wallet Security
- AES encryption for private keys
- Biometric authentication support
- Secure backup and recovery
- QR code-based sharing with access controls

## Development Phases

### Phase 1: Core Infrastructure (Weeks 1-2)
- [x] Project structure and documentation
- [x] Basic frontend/backend setup
- [x] Stellar testnet deployment
- [x] User authentication system

### Phase 2: Certificate System (Weeks 3-4)
- [x] Smart contract development
- [x] Certificate issuance logic
- [x] Basic verification system
- [x] Wallet integration

### Phase 3: Advanced Features (Weeks 5-6)
- [x] University onboarding
- [x] Employer verification
- [x] Advanced wallet features
- [x] UI/UX improvements

### Phase 4: Testing & Deployment (Weeks 7-8)
- [ ] Security auditing
- [ ] Performance testing
- [ ] Mainnet deployment
- [ ] Documentation completion

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Team

- **TruStamp Team** - Development and Architecture
- **Stellar Community** - Blockchain Integration Support
- **University Partners** - Use Case Development

## Contact

- **Website**: [trustamp.io](https://trustamp.io)
- **Email**: team@trustamp.io
- **Discord**: [Join our community](https://discord.gg/trustamp)
- **Twitter**: [@TruStamp](https://twitter.com/trustamp)

---

**TruStamp** - Transforming academic verification from weeks to seconds through blockchain technology.
