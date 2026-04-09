const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
  certificateId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  transactionHash: {
    type: String,
    required: true,
    unique: true
  },
  recipient: {
    walletAddress: {
      type: String,
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    }
  },
  issuer: {
    walletAddress: {
      type: String,
      required: true,
      index: true
    },
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University',
      required: true
    },
    institutionName: {
      type: String,
      required: true
    },
    authorizedSigner: {
      type: String,
      required: true
    }
  },
  certificate: {
    title: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['degree', 'certification', 'certificate', 'diploma'],
      required: true
    },
    field: String,
    level: String,
    startDate: Date,
    issueDate: {
      type: Date,
      required: true
    },
    expirationDate: Date,
    description: String,
    grade: String,
    gpa: Number,
    credits: Number,
    duration: String,
    language: {
      type: String,
      default: 'en'
    }
  },
  metadata: {
    supportingDocuments: [{
      name: String,
      url: String,
      hash: String,
      uploadedAt: {
        type: Date,
        default: Date.now
      }
    }],
    additionalFields: mongoose.Schema.Types.Mixed,
    verificationCode: String,
    qrCode: String
  },
  status: {
    type: String,
    enum: ['issued', 'verified', 'revoked', 'expired'],
    default: 'issued',
    index: true
  },
  verification: {
    isVerified: {
      type: Boolean,
      default: false
    },
    verificationAttempts: {
      type: Number,
      default: 0
    },
    lastVerified: Date,
    verificationHistory: [{
      verifierAddress: String,
      timestamp: {
        type: Date,
        default: Date.now
      },
      result: String,
      ipAddress: String
    }]
  },
  sharing: {
    isPublic: {
      type: Boolean,
      default: false
    },
    sharedWith: [{
      walletAddress: String,
      sharedAt: {
        type: Date,
        default: Date.now
      },
      expiresAt: Date,
      accessLevel: {
        type: String,
        enum: ['basic', 'detailed', 'full'],
        default: 'basic'
      }
    }],
    shareCount: {
      type: Number,
      default: 0
    }
  },
  revocation: {
    isRevoked: {
      type: Boolean,
      default: false
    },
    revokedAt: Date,
    revokedBy: String,
    reason: String,
    publicReason: String
  },
  blockchain: {
    network: {
      type: String,
      required: true
    },
    contractAddress: String,
    tokenId: String,
    blockNumber: Number,
    blockTimestamp: Date
  }
}, {
  timestamps: true
});

// Compound indexes for performance
certificateSchema.index({ 'recipient.walletAddress': 1, status: 1 });
certificateSchema.index({ 'issuer.institutionId': 1, status: 1 });
certificateSchema.index({ certificateId: 1, status: 1 });
certificateSchema.index({ transactionHash: 1 });
certificateSchema.index({ 'certificate.issueDate': -1 });
certificateSchema.index({ createdAt: -1 });

// Virtual fields
certificateSchema.virtual('isExpired').get(function() {
  return this.certificate.expirationDate && this.certificate.expirationDate < new Date();
});

certificateSchema.virtual('canBeVerified').get(function() {
  return this.status === 'issued' && !this.isExpired && !this.revocation.isRevoked;
});

// Methods
certificateSchema.methods.toJSON = function() {
  const certificate = this.toObject();
  delete certificate.__v;
  delete certificate.metadata.supportingDocuments; // Don't expose file URLs by default
  return certificate;
};

certificateSchema.methods.verify = function(verifierAddress, ipAddress) {
  this.verification.isVerified = true;
  this.verification.lastVerified = new Date();
  this.verification.verificationAttempts += 1;
  this.verification.verificationHistory.push({
    verifierAddress,
    result: 'verified',
    ipAddress
  });
  return this.save();
};

certificateSchema.methods.revoke = function(revokedBy, reason, publicReason) {
  this.status = 'revoked';
  this.revocation.isRevoked = true;
  this.revocation.revokedAt = new Date();
  this.revocation.revokedBy = revokedBy;
  this.revocation.reason = reason;
  this.revocation.publicReason = publicReason;
  return this.save();
};

certificateSchema.methods.share = function(walletAddress, accessLevel = 'basic', expiresAt = null) {
  if (!this.sharing.sharedWith.some(share => share.walletAddress === walletAddress)) {
    this.sharing.sharedWith.push({
      walletAddress,
      accessLevel,
      expiresAt
    });
    this.sharing.shareCount += 1;
  }
  return this.save();
};

// Static methods
certificateSchema.statics.findByRecipient = function(walletAddress, options = {}) {
  const query = { 'recipient.walletAddress': walletAddress };
  if (options.status) {
    query.status = options.status;
  }
  return this.find(query).sort({ createdAt: -1 });
};

certificateSchema.statics.findByIssuer = function(institutionId, options = {}) {
  const query = { 'issuer.institutionId': institutionId };
  if (options.status) {
    query.status = options.status;
  }
  return this.find(query).sort({ createdAt: -1 });
};

certificateSchema.statics.findByCertificateId = function(certificateId) {
  return this.findOne({ certificateId });
};

certificateSchema.statics.findByTransactionHash = function(transactionHash) {
  return this.findOne({ transactionHash });
};

certificateSchema.statics.getVerificationStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);
};

module.exports = mongoose.model('Certificate', certificateSchema);
