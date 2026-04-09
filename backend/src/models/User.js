const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  walletAddress: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['student', 'university', 'employer', 'admin'],
    default: 'student'
  },
  profile: {
    firstName: String,
    lastName: String,
    phone: String,
    country: String,
    dateOfBirth: Date,
    profileImage: String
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
      type: String, // URLs to stored documents
      uploadedAt: {
        type: Date,
        default: Date.now
      }
    }],
    verifiedAt: Date
  },
  university: {
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'University'
    },
    position: String,
    department: String,
    employeeId: String
  },
  employer: {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employer'
    },
    position: String,
    department: String
  },
  preferences: {
    emailNotifications: {
      type: Boolean,
      default: true
    },
    publicProfile: {
      type: Boolean,
      default: false
    },
    allowCertificateSharing: {
      type: Boolean,
      default: true
    }
  },
  lastLogin: Date,
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for performance
userSchema.index({ walletAddress: 1 });
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ 'verification.isVerified': 1 });

// Methods
userSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.__v;
  return user;
};

userSchema.methods.getFullName = function() {
  if (this.profile.firstName && this.profile.lastName) {
    return `${this.profile.firstName} ${this.profile.lastName}`;
  }
  return this.name;
};

userSchema.methods.isUniversityAdmin = function() {
  return this.role === 'university' && this.verification.verificationLevel === 'institutional';
};

userSchema.methods.canIssueCertificates = function() {
  return (this.role === 'university' && this.verification.isVerified) || this.role === 'admin';
};

// Static methods
userSchema.statics.findByWalletAddress = function(walletAddress) {
  return this.findOne({ walletAddress: walletAddress.toLowerCase() });
};

userSchema.statics.findVerifiedUniversities = function() {
  return this.find({
    role: 'university',
    'verification.isVerified': true,
    isActive: true
  });
};

module.exports = mongoose.model('User', userSchema);
