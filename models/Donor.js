const mongoose = require('mongoose');

const donorSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  donorId: {
    type: String,
    required: true,
    unique: true
  },
  bloodGroup: {
    type: String,
    required: [true, 'Blood group is required'],
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  },
  age: {
    type: Number,
    required: [true, 'Age is required'],
    min: [18, 'Donor must be at least 18 years old'],
    max: [65, 'Donor must not be older than 65 years']
  },
  gender: {
    type: String,
    required: [true, 'Gender is required'],
    enum: ['male', 'female', 'other']
  },
  weight: {
    type: Number,
    required: [true, 'Weight is required'],
    min: [45, 'Donor must weigh at least 45 kg']
  },
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    country: { type: String, default: 'India' }
  },
  occupation: String,
  education: String,
  lastDonation: {
    type: Date,
    default: null
  },
  totalDonations: {
    type: Number,
    default: 0
  },
  nextEligibleDate: {
    type: Date
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  isRegularDonor: {
    type: Boolean,
    default: false
  },
  medicalHistory: {
    diseases: [{
      disease: String,
      diagnosedDate: Date,
      isCured: Boolean
    }],
    medications: [{
      name: String,
      dosage: String,
      duration: String
    }],
    surgeries: [{
      name: String,
      date: Date,
      hospital: String
    }],
    allergies: [String],
    chronicConditions: [String]
  },
  lifestyle: {
    smoking: {
      type: Boolean,
      default: false
    },
    alcohol: {
      type: Boolean,
      default: false
    },
    drugs: {
      type: Boolean,
      default: false
    }
  },
  emergencyContact: {
    name: String,
    relationship: String,
    phone: String
  },
  preferences: {
    preferredDonationCenter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodBank'
    },
    preferredTime: {
      type: String,
      enum: ['morning', 'afternoon', 'evening']
    },
    reminderFrequency: {
      type: String,
      enum: ['weekly', 'monthly', 'quarterly'],
      default: 'quarterly'
    }
  },
  achievements: [{
    type: {
      type: String,
      enum: ['first_donation', 'regular_donor', 'emergency_donor', 'milestone']
    },
    date: Date,
    description: String
  }],
  documents: {
    aadharNumber: String,
    aadharVerified: {
      type: Boolean,
      default: false
    },
    photoIdType: String,
    photoIdNumber: String,
    photoIdVerified: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Calculate next eligible donation date
donorSchema.pre('save', function(next) {
  if (this.lastDonation) {
    const daysToAdd = this.gender === 'male' ? 90 : 120;
    this.nextEligibleDate = new Date(this.lastDonation.getTime() + (daysToAdd * 24 * 60 * 60 * 1000));
  }
  next();
});

// Check if donor is eligible to donate
donorSchema.methods.isEligibleToDonate = function() {
  if (!this.isAvailable) return false;
  if (!this.nextEligibleDate) return true;
  return new Date() >= this.nextEligibleDate;
};

// Generate donor ID
donorSchema.pre('save', async function(next) {
  if (this.isNew && !this.donorId) {
    const count = await this.constructor.countDocuments();
    this.donorId = `DON${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Donor', donorSchema);
