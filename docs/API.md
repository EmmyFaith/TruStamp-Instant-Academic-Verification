# TruStamp API Documentation

## Overview

The TruStamp API provides endpoints for managing certificates, users, universities, employers, and verification processes. All API requests are authenticated using JWT tokens unless otherwise noted.

## Base URL

```
Development: http://localhost:5000/api
Production: https://api.trustamp.io/api
```

## Authentication

Most endpoints require authentication via JWT token. Include the token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

## Response Format

All API responses follow this format:

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {
    // Response data
  }
}
```

Error responses:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error information"
}
```

## Endpoints

### Authentication

#### Register User
```http
POST /auth/register
```

**Request Body:**
```json
{
  "walletAddress": "G...",
  "email": "user@example.com",
  "name": "John Doe",
  "role": "student|university|employer",
  "profile": {
    "firstName": "John",
    "lastName": "Doe",
    "country": "US"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_id",
      "walletAddress": "G...",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "student"
    },
    "token": "jwt_token_here"
  }
}
```

#### Login User
```http
POST /auth/login
```

**Request Body:**
```json
{
  "walletAddress": "G...",
  "signature": "stellar_signature_here"
}
```

#### Verify Wallet
```http
POST /auth/verify-wallet
```

**Request Body:**
```json
{
  "walletAddress": "G...",
  "message": "Login to TruStamp",
  "signature": "stellar_signature_here"
}
```

### Certificates

#### Get Certificates
```http
GET /certificates?status=issued&page=1&limit=10
```

**Query Parameters:**
- `status`: Filter by status (issued, verified, revoked, expired)
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)

**Response:**
```json
{
  "success": true,
  "data": {
    "certificates": [
      {
        "id": "cert_id",
        "certificateId": "CERT-123456789",
        "title": "Bachelor of Computer Science",
        "type": "degree",
        "recipient": {
          "name": "John Doe",
          "walletAddress": "G..."
        },
        "issuer": {
          "institutionName": "Stanford University",
          "walletAddress": "G..."
        },
        "status": "issued",
        "issueDate": "2024-01-15T00:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "pages": 3
    }
  }
}
```

#### Issue Certificate
```http
POST /certificates
```

**Request Body:**
```json
{
  "recipientName": "John Doe",
  "recipientEmail": "john@example.com",
  "recipientWallet": "G...",
  "certificateTitle": "Bachelor of Computer Science",
  "certificateType": "degree",
  "institution": "Stanford University",
  "issueDate": "2024-01-15",
  "description": "Computer Science degree",
  "metadata": {
    "gpa": "3.8",
    "credits": "120"
  }
}
```

#### Get Certificate Details
```http
GET /certificates/{id}
```

#### Revoke Certificate
```http
PUT /certificates/{id}/revoke
```

**Request Body:**
```json
{
  "reason": "Academic misconduct",
  "publicReason": "Certificate revoked due to academic misconduct"
}
```

#### Share Certificate
```http
POST /certificates/{id}/share
```

**Request Body:**
```json
{
  "walletAddress": "G...",
  "accessLevel": "basic|detailed|full",
  "expiresAt": "2024-12-31T23:59:59.000Z"
}
```

#### Search Certificates
```http
GET /certificates/search?q=computer&type=degree&status=issued
```

**Query Parameters:**
- `q`: Search query
- `type`: Certificate type
- `status`: Certificate status
- `page`: Page number
- `limit`: Items per page

### Verification

#### Verify Certificate
```http
POST /verification/verify
```

**Request Body:**
```json
{
  "certificateId": "CERT-123456789",
  "transactionHash": "0x..."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "isValid": true,
    "certificate": {
      "id": "CERT-123456789",
      "title": "Bachelor of Computer Science",
      "recipient": "John Doe",
      "institution": "Stanford University",
      "issueDate": "2024-01-15T00:00:00.000Z",
      "status": "issued"
    },
    "verification": {
      "timestamp": "2024-01-20T10:30:00.000Z",
      "verifier": "TruStamp Network",
      "network": "TESTNET"
    }
  }
}
```

#### Get Verification Status
```http
GET /verification/{certificateId}
```

#### Bulk Verification
```http
POST /verification/bulk
```

**Request Body:**
```json
{
  "certificates": [
    {
      "certificateId": "CERT-123456789",
      "transactionHash": "0x..."
    },
    {
      "certificateId": "CERT-987654321",
      "transactionHash": "0x..."
    }
  ]
}
```

### Universities

#### Get Universities
```http
GET /universities?country=US&search=stanford&page=1&limit=20
```

**Response:**
```json
{
  "success": true,
  "data": {
    "universities": [
      {
        "id": "university_id",
        "name": "Stanford University",
        "shortName": "stanford",
        "walletAddress": "G...",
        "contact": {
          "email": "admin@stanford.edu",
          "website": "https://stanford.edu",
          "address": {
            "country": "US",
            "city": "Stanford"
          }
        },
        "verification": {
          "isVerified": true
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "pages": 8
    }
  }
}
```

#### Register University
```http
POST /universities
```

**Request Body:**
```json
{
  "name": "Stanford University",
  "shortName": "stanford",
  "walletAddress": "G...",
  "contact": {
    "email": "admin@stanford.edu",
    "phone": "+1-650-723-2300",
    "website": "https://stanford.edu",
    "address": {
      "street": "450 Serra Mall",
      "city": "Stanford",
      "state": "CA",
      "country": "US",
      "postalCode": "94305"
    }
  },
  "industry": "education"
}
```

#### Add Authorized Signer
```http
POST /universities/{id}/signers
```

**Request Body:**
```json
{
  "walletAddress": "G...",
  "name": "Jane Smith",
  "email": "jane@stanford.edu",
  "position": "Registrar",
  "department": "Office of the Registrar",
  "permissions": ["issue_certificate", "revoke_certificate"]
}
```

### Employers

#### Get Employers
```http
GET /employers?industry=technology&search=microsoft&page=1&limit=20
```

#### Register Employer
```http
POST /employers
```

**Request Body:**
```json
{
  "name": "Microsoft Corporation",
  "shortName": "microsoft",
  "walletAddress": "G...",
  "contact": {
    "email": "hr@microsoft.com",
    "phone": "+1-425-882-8080",
    "website": "https://microsoft.com",
    "address": {
      "street": "One Microsoft Way",
      "city": "Redmond",
      "state": "WA",
      "country": "US",
      "postalCode": "98052"
    }
  },
  "industry": "technology",
  "companySize": "100000+"
}
```

#### Add Authorized User
```http
POST /employers/{id}/users
```

**Request Body:**
```json
{
  "walletAddress": "G...",
  "name": "John Recruiter",
  "email": "john@microsoft.com",
  "position": "HR Manager",
  "department": "Human Resources",
  "permissions": ["verify_certificate", "view_reports"]
}
```

### Stellar Integration

#### Create Testnet Account
```http
POST /stellar/create-account
```

#### Get Account Balance
```http
GET /stellar/balance/{publicKey}
```

#### Get Transaction History
```http
GET /stellar/transactions/{publicKey}?limit=10&cursor=next_cursor
```

#### Send XLM
```http
POST /stellar/send-xlm
```

**Request Body:**
```json
{
  "fromSecret": "S...",
  "toPublicKey": "G...",
  "amount": "10.5",
  "memo": "Certificate verification"
}
```

#### Validate Address
```http
GET /stellar/validate-address/{address}
```

## Error Codes

| Code | Description |
|------|-------------|
| 400 | Bad Request - Invalid input data |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource not found |
| 409 | Conflict - Resource already exists |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error - Server error |

## Rate Limiting

- **General endpoints**: 100 requests per 15 minutes
- **Sensitive operations**: 5 requests per 15 minutes
- **Bulk operations**: 10 requests per hour

## Webhooks

TruStamp supports webhooks for real-time notifications:

### Certificate Events
- `certificate.issued` - New certificate issued
- `certificate.verified` - Certificate verified
- `certificate.revoked` - Certificate revoked

### Verification Events
- `verification.completed` - Verification completed
- `verification.failed` - Verification failed

**Webhook Configuration:**
```json
{
  "url": "https://your-webhook-url.com/webhook",
  "events": ["certificate.issued", "certificate.verified"],
  "secret": "webhook_secret_here"
}
```

## SDKs and Libraries

### JavaScript/Node.js
```bash
npm install trustamp-sdk
```

```javascript
import { TruStampAPI } from 'trustamp-sdk';

const api = new TruStampAPI({
  baseURL: 'https://api.trustamp.io/api',
  apiKey: 'your_api_key'
});

// Verify certificate
const result = await api.verification.verify({
  certificateId: 'CERT-123456789',
  transactionHash: '0x...'
});
```

### Python
```bash
pip install trustamp-python
```

```python
from trustamp import TruStampAPI

api = TruStampAPI(
    base_url='https://api.trustamp.io/api',
    api_key='your_api_key'
)

# Verify certificate
result = api.verification.verify(
    certificate_id='CERT-123456789',
    transaction_hash='0x...'
)
```

## Testing

### Test Environment
- **Base URL**: `https://api-test.trustamp.io/api`
- **Network**: Stellar Testnet
- **Test Accounts**: Available via friendbot

### Test Data
Use the following test data for development:

```javascript
// Test university
const testUniversity = {
  name: "Test University",
  shortName: "test-university",
  walletAddress: "G...",
  contact: {
    email: "test@university.edu"
  }
};

// Test certificate
const testCertificate = {
  recipientName: "Test Student",
  recipientEmail: "student@test.com",
  recipientWallet: "G...",
  certificateTitle: "Test Certificate",
  certificateType: "certificate",
  institution: "Test University",
  issueDate: "2024-01-15"
};
```

## Support

- **Documentation**: [docs.trustamp.io](https://docs.trustamp.io)
- **API Status**: [status.trustamp.io](https://status.trustamp.io)
- **Support Email**: api-support@trustamp.io
- **Developer Discord**: [discord.gg/trustamp](https://discord.gg/trustamp)
