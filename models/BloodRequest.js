const mongoose = require('mongoose');

const bloodRequestSchema = new mongoose.Schema({
  requestId: {
    type: String,
    required: true,
    unique: true
  },
  patientName: {
    type: String,
    required: [true, 'Patient name is required'],
    trim: true
  },
  patientAge: {
    type: Number,
    required: [true, 'Patient age is required'],
    min: [0, 'Age cannot be negative'],
    max: [120, 'Age cannot exceed 120']
  },
  patientGender: {
    type: String,
    required: [true, 'Patient gender is required'],
    enum: ['male', 'female', 'other']
  },
  hospitalName: {
    type: String,
    required: [true, 'Hospital name is required'],
    trim: true
  },
  hospitalAddress: {
    street: String,
    city: String,
    state: String,
    pincode: String
  },
  requestingDoctor: {
    name: { type: String, required: true },
    registrationNumber: String,
    phone: String,
    email: String
  },
  bloodGroup: {
    type: String,
    required: [true, 'Blood group is required'],
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  },
  component: {
    type: String,
    required: [true, 'Blood component is required'],
    enum: ['Whole Blood', 'Red Blood Cells', 'Plasma', 'Platelets', 'Cryoprecipitate']
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [1, 'Quantity must be at least 1']
  },
  urgency: {
    type: String,
    required: [true, 'Urgency level is required'],
    enum: ['routine', 'urgent', 'emergency'],
    default: 'routine'
  },
  diagnosis: {
    type: String,
    required: [true, 'Diagnosis is required'],
    trim: true
  },
  indication: {
    type: String,
    required: [true, 'Indication for transfusion is required'],
    trim: true
  },
  specialRequirements: {
    irradiated: { type: Boolean, default: false },
    leukoreduced: { type: Boolean, default: false },
    washed: { type: Boolean, default: false },
    cmvNegative: { type: Boolean, default: false },
    hlaMatched: { type: Boolean, default: false },
    other: String
  },
  requestedBy: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['hospital_staff', 'bloodbank_staff', 'admin'],
      required: true
    }
  },
  assignedTo: {
    bloodBankId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodBank'
    },
    assignedDate: Date,
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  status: {
    type: String,
    enum: ['pending', 'assigned', 'in_progress', 'partially_fulfilled', 'fulfilled', 'cancelled', 'expired'],
    default: 'pending'
  },
  fulfillmentDetails: [{
    bloodBankId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodBank'
    },
    quantity: Number,
    issueDate: Date,
    batchNumber: String,
    expiryDate: Date,
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  documents: {
    prescription: String,
    labReports: [String],
    consentForm: String,
    idProof: String
  },
  notes: [{
    text: String,
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    addedAt: { type: Date, default: Date.now },
    isInternal: { type: Boolean, default: false }
  }],
  timeline: [{
    action: String,
    status: String,
    timestamp: { type: Date, default: Date.now },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    details: String
  }],
  priorityScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  expiryDate: {
    type: Date,
    default: function() {
      const expiryHours = this.urgency === 'emergency' ? 6 : this.urgency === 'urgent' ? 24 : 72;
      return new Date(Date.now() + (expiryHours * 60 * 60 * 1000));
    }
  },
  isEmergency: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Generate request ID
bloodRequestSchema.pre('save', async function(next) {
  if (this.isNew && !this.requestId) {
    const count = await this.constructor.countDocuments();
    this.requestId = `REQ${String(count + 1).padStart(8, '0')}`;
  }
  
  // Set emergency flag based on urgency
  this.isEmergency = this.urgency === 'emergency';
  
  // Calculate priority score
  if (this.isModified('urgency') || this.isModified('bloodGroup') || this.isModified('quantity')) {
    let score = 0;
    
    // Urgency scoring
    if (this.urgency === 'emergency') score += 50;
    else if (this.urgency === 'urgent') score += 30;
    else score += 10;
    
    // Blood group rarity scoring
    const rareGroups = ['O-', 'AB-', 'B-', 'A-'];
    if (rareGroups.includes(this.bloodGroup)) score += 20;
    
    // Quantity scoring
    score += Math.min(this.quantity * 2, 30);
    
    this.priorityScore = Math.min(score, 100);
  }
  
  next();
});

// Index for efficient queries
bloodRequestSchema.index({ status: 1, urgency: 1, priorityScore: -1 });
bloodRequestSchema.index({ bloodGroup: 1, component: 1 });
bloodRequestSchema.index({ expiryDate: 1 });

module.exports = mongoose.model('BloodRequest', bloodRequestSchema);
