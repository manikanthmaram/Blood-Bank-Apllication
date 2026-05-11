const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema({
  donationId: {
    type: String,
    required: true,
    unique: true
  },
  donorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Donor',
    required: true
  },
  bloodBankId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BloodBank',
    required: true
  },
  donationDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  donationType: {
    type: String,
    enum: ['voluntary', 'replacement', 'directed', 'apheresis'],
    default: 'voluntary'
  },
  bloodGroup: {
    type: String,
    required: true,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  },
  volume: {
    type: Number,
    required: true,
    min: [350, 'Minimum volume is 350ml'],
    max: [500, 'Maximum volume is 500ml']
  },
  healthScreening: {
    hemoglobin: {
      type: Number,
      required: true,
      min: [12.5, 'Hemoglobin must be at least 12.5 g/dl']
    },
    weight: {
      type: Number,
      required: true,
      min: [45, 'Weight must be at least 45 kg']
    },
    bloodPressure: {
      systolic: { type: Number, required: true },
      diastolic: { type: Number, required: true }
    },
    pulse: {
      type: Number,
      required: true,
      min: [60, 'Pulse rate must be at least 60'],
      max: [100, 'Pulse rate must not exceed 100']
    },
    temperature: {
      type: Number,
      required: true,
      min: [36.5, 'Temperature must be at least 36.5°C'],
      max: [37.5, 'Temperature must not exceed 37.5°C']
    },
    medicalQuestions: [{
      question: String,
      answer: String,
      isEligible: Boolean
    }],
    isEligible: {
      type: Boolean,
      required: true
    },
    deferralReason: String,
    deferralPeriod: Number // in days
  },
  collectionDetails: {
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    collectionTime: Date,
    bagNumber: String,
    needleType: String,
    complications: String,
    adverseReaction: String
  },
  testing: {
    bloodGrouping: {
      abo: String,
      rh: String,
      confirmed: { type: Boolean, default: false }
    },
    ttiScreening: {
      hiv: {
        tested: { type: Boolean, default: false },
        result: { type: String, enum: ['negative', 'positive', 'pending'] },
        testDate: Date
      },
      hcv: {
        tested: { type: Boolean, default: false },
        result: { type: String, enum: ['negative', 'positive', 'pending'] },
        testDate: Date
      },
      hbsag: {
        tested: { type: Boolean, default: false },
        result: { type: String, enum: ['negative', 'positive', 'pending'] },
        testDate: Date
      },
      syphilis: {
        tested: { type: Boolean, default: false },
        result: { type: String, enum: ['negative', 'positive', 'pending'] },
        testDate: Date
      },
      malaria: {
        tested: { type: Boolean, default: false },
        result: { type: String, enum: ['negative', 'positive', 'pending'] },
        testDate: Date
      }
    },
    antibodyScreening: {
      tested: { type: Boolean, default: false },
      result: { type: String, enum: ['negative', 'positive', 'pending'] },
      antibodies: [String]
    },
    completed: {
      type: Boolean,
      default: false
    },
    completedDate: Date
  },
  components: [{
    type: {
      type: String,
      enum: ['Whole Blood', 'Red Blood Cells', 'Plasma', 'Platelets', 'Cryoprecipitate'],
      required: true
    },
    volume: Number,
    bagNumber: String,
    expiryDate: Date,
    storageConditions: String,
    status: {
      type: String,
      enum: ['available', 'issued', 'expired', 'discarded'],
      default: 'available'
    }
  }],
  status: {
    type: String,
    enum: ['screening', 'testing', 'approved', 'rejected', 'discarded'],
    default: 'screening'
  },
  rejectionReason: String,
  issuedTo: {
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodRequest'
    },
    patientName: String,
    hospitalName: String,
    issueDate: Date,
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  qualityControl: {
    visualInspection: {
      passed: { type: Boolean, default: false },
      notes: String
    },
    volumeCheck: {
      passed: { type: Boolean, default: false },
      actualVolume: Number
    },
    labels: {
      correct: { type: Boolean, default: false },
      issues: [String]
    }
  },
  compensation: {
    certificateIssued: { type: Boolean, default: false },
    certificateDate: Date,
    refreshmentProvided: { type: Boolean, default: false },
    reimbursementAmount: Number,
    reimbursementDate: Date
  },
  followUp: {
    nextDonationDate: Date,
    reminderSent: { type: Boolean, default: false },
    feedback: {
      satisfaction: { type: Number, min: 1, max: 5 },
      experience: String,
      suggestions: String,
      wouldRecommend: Boolean
    }
  }
}, {
  timestamps: true
});

// Generate donation ID
donationSchema.pre('save', async function(next) {
  if (this.isNew && !this.donationId) {
    const count = await this.constructor.countDocuments();
    this.donationId = `DON${String(count + 1).padStart(8, '0')}`;
  }
  next();
});

// Update donor's next eligible date
donationSchema.post('save', async function() {
  if (this.status === 'approved') {
    const Donor = mongoose.model('Donor');
    await Donor.findByIdAndUpdate(this.donorId, {
      lastDonation: this.donationDate,
      $inc: { totalDonations: 1 }
    });
  }
});

// Index for efficient queries
donationSchema.index({ donorId: 1, donationDate: -1 });
donationSchema.index({ bloodBankId: 1, donationDate: -1 });
donationSchema.index({ status: 1 });
donationSchema.index({ 'testing.ttiScreening.hiv.result': 1 });

module.exports = mongoose.model('Donation', donationSchema);
