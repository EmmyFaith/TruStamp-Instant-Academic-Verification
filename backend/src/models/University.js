const mongoose = require('mongoose');

const universitySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  shortName: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  walletAddress: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  contact: {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    phone: String,
    website: String,
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      postalCode: String
    }
  },
  verification: {
    isVerified: {
      type: Boolean,
      default: false
    },
    verificationLevel: {
      type: String,
      enum: ['none', 'basic', 'enhanced', 'institutional'],
      default: 'none'
    },
    verificationDocuments: [{
      name: String,
      url: String,
      hash: String,
      uploadedAt: {
        type: Date,
        default: Date.now
      }
    }],
    verifiedAt: Date,
    verifiedBy: String,
    accreditation: [{
      name: String,
      issuingBody: String,
      validFrom: Date,
      validUntil: Date,
      certificateUrl: String
    }]
  },
  settings: {
    autoVerifyCertificates: {
      type: Boolean,
      default: false
    },
    requireAdditionalVerification: {
      type: Boolean,
      default: true
    },
    allowedCertificateTypes: [{
      type: String,
      enum: ['degree', 'certification', 'certificate', 'diploma']
    }],
    defaultValidityPeriod: {
      type: Number, // in months
      default: 120 // 10 years
    }
  },
  authorizedSigners: [{
    walletAddress: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    },
    position: String,
    department: String,
    isActive: {
      type: Boolean,
      default: true
    },
    permissions: [{
      type: String,
      enum: ['issue_certificate', 'revoke_certificate', 'verify_certificate', 'manage_signers']
    }],
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  statistics: {
    totalCertificatesIssued: {
      type: Number,
      default: 0
    },
    activeCertificates: {
      type: Number,
      default: 0
    },
    revokedCertificates: {
      type: Number,
      default: 0
    },
    verificationRequests: {
      type: Number,
      default: 0
    },
    lastActivity: Date
  },
  branding: {
    logo: String,
    primaryColor: {
      type: String,
      default: '#1e40af'
    },
    secondaryColor: {
      type: String,
      default: '#64748b'
    },
    customTemplate: String
  },
  isActive: {
    type: Boolean,
    default: true
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'premium', 'enterprise'],
      default: 'free'
    },
    startDate: Date,
    endDate: Date,
    features: [{
      type: String
    }],
    limits: {
      certificatesPerMonth: {
        type: Number,
        default: 50
      },
      authorizedSigners: {
        type: Number,
        default: 3
      },
      storageGB: {
        type: Number,
        default: 1
      }
    }
  }
}, {
  timestamps: true
});

// Indexes for performance
universitySchema.index({ walletAddress: 1 });
universitySchema.index({ shortName: 1 });
universitySchema.index({ 'verification.isVerified': 1 });
universitySchema.index({ isActive: 1 });

// Methods
universitySchema.methods.toJSON = function() {
  const university = this.toObject();
  delete university.__v;
  return university;
};

universitySchema.methods.isAuthorizedSigner = function(walletAddress) {
  return this.authorizedSigners.some(signer => 
    signer.walletAddress === walletAddress && signer.isActive
  );
};

universitySchema.methods.getSignerPermissions = function(walletAddress) {
  const signer = this.authorizedSigners.find(s => s.walletAddress === walletAddress && s.isActive);
  return signer ? signer.permissions : [];
};

universitySchema.methods.canIssueCertificate = function(walletAddress) {
  const permissions = this.getSignerPermissions(walletAddress);
  return permissions.includes('issue_certificate');
};

universitySchema.methods.canRevokeCertificate = function(walletAddress) {
  const permissions = this.getSignerPermissions(walletAddress);
  return permissions.includes('revoke_certificate');
};

universitySchema.methods.updateStatistics = async function() {
  const Certificate = mongoose.model('Certificate');
  
  const stats = await Certificate.aggregate([
    { $match: { 'issuer.institutionId': this._id } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  const statusCounts = stats.reduce((acc, stat) => {
    acc[stat._id] = stat.count;
    return acc;
  }, {});

  this.statistics.totalCertificatesIssued = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);
  this.statistics.activeCertificates = statusCounts.issued || 0;
  this.statistics.revokedCertificates = statusCounts.revoked || 0;
  this.statistics.lastActivity = new Date();

  return this.save();
};

universitySchema.methods.isWithinLimits = function() {
  if (this.subscription.plan === 'enterprise') return true;
  
  const currentMonth = new Date();
  const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  
  // This would need to be implemented to check actual certificate count for current month
  // For now, return true
  return true;
};

// Static methods
universitySchema.statics.findByWalletAddress = function(walletAddress) {
  return this.findOne({ walletAddress: walletAddress.toLowerCase() });
};

universitySchema.statics.findVerified = function() {
  return this.find({
    'verification.isVerified': true,
    isActive: true
  });
};

universitySchema.statics.findByShortName = function(shortName) {
  return this.findOne({ shortName: shortName.toLowerCase() });
};

module.exports = mongoose.model('University', universitySchema);
