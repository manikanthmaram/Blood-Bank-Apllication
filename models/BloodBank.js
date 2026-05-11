const mongoose = require('mongoose');

const bloodBankSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Blood bank name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  licenseNumber: {
    type: String,
    required: [true, 'License number is required'],
    unique: true
  },
  registrationNumber: {
    type: String,
    required: [true, 'Registration number is required'],
    unique: true
  },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    country: { type: String, default: 'India' },
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  contact: {
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit phone number']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    },
    website: String,
    emergencyContact: {
      phone: String,
      person: String
    }
  },
  operatingHours: {
    monday: { open: String, close: String, closed: { type: Boolean, default: false } },
    tuesday: { open: String, close: String, closed: { type: Boolean, default: false } },
    wednesday: { open: String, close: String, closed: { type: Boolean, default: false } },
    thursday: { open: String, close: String, closed: { type: Boolean, default: false } },
    friday: { open: String, close: String, closed: { type: Boolean, default: false } },
    saturday: { open: String, close: String, closed: { type: Boolean, default: false } },
    sunday: { open: String, close: String, closed: { type: Boolean, default: true } }
  },
  services: [{
    type: String,
    enum: [
      'whole_blood_collection',
      'component_separation',
      'apheresis',
      'blood_grouping',
      'tti_screening',
      'antibody_screening',
      'cross_matching',
      'blood_transfusion',
      'mobile_camps'
    ]
  }],
  facilities: [{
    type: String,
    enum: [
      'blood_storage',
      'component_preparation',
      'testing_laboratory',
      'transfusion_service',
      'emergency_services',
      'ambulance_service',
      'parking',
      'wheelchair_accessibility'
    ]
  }],
  staff: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['manager', 'technician', 'counselor', 'phlebotomist', 'lab_technician']
    },
    joinDate: Date,
    isActive: { type: Boolean, default: true }
  }],
  certifications: [{
    name: String,
    issuedBy: String,
    issuedDate: Date,
    expiryDate: Date,
    certificateNumber: String
  }],
  inventory: [{
    bloodGroup: {
      type: String,
      required: true,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    },
    component: {
      type: String,
      required: true,
      enum: ['Whole Blood', 'Red Blood Cells', 'Plasma', 'Platelets', 'Cryoprecipitate']
    },
    units: {
      type: Number,
      required: true,
      min: 0
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  }],
  equipment: [{
    name: String,
    model: String,
    serialNumber: String,
    purchaseDate: Date,
    lastMaintenanceDate: Date,
    nextMaintenanceDate: Date,
    status: {
      type: String,
      enum: ['active', 'maintenance', 'out_of_order'],
      default: 'active'
    }
  }],
  statistics: {
    totalDonations: { type: Number, default: 0 },
    totalBloodIssued: { type: Number, default: 0 },
    activeDonors: { type: Number, default: 0 },
    monthlyDonations: [{
      month: String,
      year: Number,
      count: Number
    }],
    monthlyIssuance: [{
      month: String,
      year: Number,
      count: Number
    }]
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationDate: Date,
  rating: {
    average: { type: Number, min: 0, max: 5, default: 0 },
    count: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Index for geospatial queries
bloodBankSchema.index({ 'address.coordinates': '2dsphere' });

// Generate blood bank ID
bloodBankSchema.pre('save', async function(next) {
  if (this.isNew) {
    const count = await this.constructor.countDocuments();
    this.licenseNumber = `BB${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

module.exports = mongoose.model('BloodBank', bloodBankSchema);
