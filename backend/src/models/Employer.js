const mongoose = require('mongoose');

const employerSchema = new mongoose.Schema({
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
      enum: ['none', 'basic', 'enhanced', 'enterprise'],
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
    businessLicense: String,
    taxId: String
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
    allowBulkVerification: {
      type: Boolean,
      default: false
    },
    verificationRetentionPeriod: {
      type: Number, // in months
      default: 24
    }
  },
  authorizedUsers: [{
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
      enum: ['verify_certificate', 'view_reports', 'manage_users', 'export_data']
    }],
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  statistics: {
    totalVerificationRequests: {
      type: Number,
      default: 0
    },
    successfulVerifications: {
      type: Number,
      default: 0
    },
    failedVerifications: {
      type: Number,
      default: 0
    },
    averageVerificationTime: {
      type: Number, // in seconds
      default: 0
    },
    lastActivity: Date
  },
  industry: {
    type: String,
    required: true
  },
  companySize: {
    type: String,
    enum: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+']
  },
  branding: {
    logo: String,
    primaryColor: {
      type: String,
      default: '#059669'
    },
    secondaryColor: {
      type: String,
      default: '#64748b'
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'starter', 'professional', 'enterprise'],
      default: 'free'
    },
    startDate: Date,
    endDate: Date,
    features: [{
      type: String
    }],
    limits: {
      verificationsPerMonth: {
        type: Number,
        default: 100
      },
      authorizedUsers: {
        type: Number,
        default: 5
      },
      apiCallsPerMonth: {
        type: Number,
        default: 1000
      }
    }
  }
}, {
  timestamps: true
});

// Indexes for performance
employerSchema.index({ walletAddress: 1 });
employerSchema.index({ shortName: 1 });
employerSchema.index({ 'verification.isVerified': 1 });
employerSchema.index({ isActive: 1 });
employerSchema.index({ industry: 1 });

// Methods
employerSchema.methods.toJSON = function() {
  const employer = this.toObject();
  delete employer.__v;
  return employer;
};

employerSchema.methods.isAuthorizedUser = function(walletAddress) {
  return this.authorizedUsers.some(user => 
    user.walletAddress === walletAddress && user.isActive
  );
};

employerSchema.methods.getUserPermissions = function(walletAddress) {
  const user = this.authorizedUsers.find(u => u.walletAddress === walletAddress && u.isActive);
  return user ? user.permissions : [];
};

employerSchema.methods.canVerifyCertificate = function(walletAddress) {
  const permissions = this.getUserPermissions(walletAddress);
  return permissions.includes('verify_certificate');
};

employerSchema.methods.updateStatistics = async function(success = true, verificationTime = 0) {
  this.statistics.totalVerificationRequests += 1;
  
  if (success) {
    this.statistics.successfulVerifications += 1;
  } else {
    this.statistics.failedVerifications += 1;
  }
  
  // Update average verification time
  const totalVerifications = this.statistics.successfulVerifications;
  if (totalVerifications > 0) {
    this.statistics.averageVerificationTime = 
      ((this.statistics.averageVerificationTime * (totalVerifications - 1)) + verificationTime) / totalVerifications;
  }
  
  this.statistics.lastActivity = new Date();
  
  return this.save();
};

employerSchema.methods.isWithinLimits = function() {
  if (this.subscription.plan === 'enterprise') return true;
  
  const currentMonth = new Date();
  const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  
  // This would need to be implemented to check actual verification count for current month
  // For now, return true
  return true;
};

// Static methods
employerSchema.statics.findByWalletAddress = function(walletAddress) {
  return this.findOne({ walletAddress: walletAddress.toLowerCase() });
};

employerSchema.statics.findVerified = function() {
  return this.find({
    'verification.isVerified': true,
    isActive: true
  });
};

employerSchema.statics.findByShortName = function(shortName) {
  return this.findOne({ shortName: shortName.toLowerCase() });
};

employerSchema.statics.getIndustryStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: '$industry',
        count: { $sum: 1 },
        totalVerifications: { $sum: '$statistics.totalVerificationRequests' }
      }
    },
    { $sort: { count: -1 } }
  ]);
};

module.exports = mongoose.model('Employer', employerSchema);
