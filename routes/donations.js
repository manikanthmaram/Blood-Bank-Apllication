const express = require('express');
const { body, validationResult } = require('express-validator');
const Donation = require('../models/Donation');
const Donor = require('../models/Donor');
const BloodBank = require('../models/BloodBank');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/donations
// @desc    Get all donations
// @access  Private (Blood Bank Staff/Admin)
router.get('/', protect, authorize('bloodbank_staff', 'admin'), async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      bloodGroup,
      bloodBankId,
      dateFrom,
      dateTo,
      sortBy = 'donationDate',
      sortOrder = 'desc'
    } = req.query;

    // Build filter
    const filter = {};
    if (status) filter.status = status;
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (bloodBankId) filter.bloodBankId = bloodBankId;
    
    if (dateFrom || dateTo) {
      filter.donationDate = {};
      if (dateFrom) filter.donationDate.$gte = new Date(dateFrom);
      if (dateTo) filter.donationDate.$lte = new Date(dateTo);
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const donations = await Donation.find(filter)
      .populate('donorId', 'donorId bloodGroup')
      .populate('bloodBankId', 'name address')
      .populate('collectionDetails.staffId', 'name')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Donation.countDocuments(filter);

    res.json({
      success: true,
      data: {
        donations,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get donations error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/donations/:id
// @desc    Get donation by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate('donorId', 'donorId bloodGroup userId')
      .populate('bloodBankId', 'name address')
      .populate('collectionDetails.staffId', 'name')
      .populate('issuedTo.requestId', 'requestId')
      .populate('donorId.userId', 'name email phone');

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found'
      });
    }

    // Check authorization - donors can only view their own donations
    if (req.user.role === 'donor' && 
        donation.donorId.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this donation'
      });
    }

    res.json({
      success: true,
      data: donation
    });
  } catch (error) {
    console.error('Get donation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/donations
// @desc    Create new donation
// @access  Private (Blood Bank Staff)
router.post('/', protect, authorize('bloodbank_staff'), [
  body('donorId').notEmpty().withMessage('Donor ID is required'),
  body('bloodGroup').isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).withMessage('Invalid blood group'),
  body('volume').isFloat({ min: 350, max: 500 }).withMessage('Volume must be between 350-500ml'),
  body('donationType').isIn(['voluntary', 'replacement', 'directed', 'apheresis']).withMessage('Invalid donation type'),
  body('healthScreening.hemoglobin').isFloat({ min: 12.5 }).withMessage('Hemoglobin must be at least 12.5 g/dl'),
  body('healthScreening.weight').isFloat({ min: 45 }).withMessage('Weight must be at least 45 kg'),
  body('healthScreening.bloodPressure.systolic').isInt({ min: 90, max: 180 }).withMessage('Invalid systolic BP'),
  body('healthScreening.bloodPressure.diastolic').isInt({ min: 60, max: 120 }).withMessage('Invalid diastolic BP'),
  body('healthScreening.pulse').isInt({ min: 60, max: 100 }).withMessage('Pulse must be between 60-100'),
  body('healthScreening.temperature').isFloat({ min: 36.5, max: 37.5 }).withMessage('Temperature must be between 36.5-37.5°C')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { donorId, ...donationData } = req.body;

    // Verify donor exists and is eligible
    const donor = await Donor.findById(donorId);
    if (!donor) {
      return res.status(404).json({
        success: false,
        message: 'Donor not found'
      });
    }

    if (!donor.isEligibleToDonate()) {
      return res.status(400).json({
        success: false,
        message: 'Donor is not eligible to donate'
      });
    }

    // Get blood bank ID from staff member
    const bloodBank = await BloodBank.findOne({
      'staff.userId': req.user._id
    });

    if (!bloodBank) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to create donations'
      });
    }

    // Create donation
    const donation = new Donation({
      ...donationData,
      donorId,
      bloodBankId: bloodBank._id,
      collectionDetails: {
        ...donationData.collectionDetails,
        staffId: req.user._id,
        collectionTime: new Date()
      }
    });

    await donation.save();

    // Update donor's last donation date
    donor.lastDonation = donation.donationDate;
    donor.totalDonations += 1;
    await donor.save();

    // Update blood bank statistics
    bloodBank.statistics.totalDonations += 1;
    await bloodBank.save();

    res.status(201).json({
      success: true,
      message: 'Donation recorded successfully',
      data: donation
    });
  } catch (error) {
    console.error('Create donation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/donations/:id/testing
// @desc    Update donation testing results
// @access  Private (Blood Bank Staff)
router.put('/:id/testing', protect, authorize('bloodbank_staff'), [
  body('bloodGrouping.abo').notEmpty().withMessage('ABO group is required'),
  body('bloodGrouping.rh').isIn(['positive', 'negative']).withMessage('Rh factor is required'),
  body('ttiScreening.hiv.result').isIn(['negative', 'positive', 'pending']).withMessage('Invalid HIV result'),
  body('ttiScreening.hcv.result').isIn(['negative', 'positive', 'pending']).withMessage('Invalid HCV result'),
  body('ttiScreening.hbsag.result').isIn(['negative', 'positive', 'pending']).withMessage('Invalid HBsAg result')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found'
      });
    }

    // Update testing results
    donation.testing = {
      ...donation.testing,
      ...req.body,
      completed: true,
      completedDate: new Date()
    };

    // Check if all TTI tests are negative for approval
    const ttiTests = ['hiv', 'hcv', 'hbsag', 'syphilis', 'malaria'];
    const allNegative = ttiTests.every(test => 
      donation.testing.ttiScreening[test].result === 'negative'
    );

    if (allNegative && donation.testing.bloodGrouping.confirmed) {
      donation.status = 'approved';
      
      // Create components
      const components = [
        { type: 'Red Blood Cells', volume: Math.round(donation.volume * 0.6) },
        { type: 'Plasma', volume: Math.round(donation.volume * 0.3) },
        { type: 'Platelets', volume: Math.round(donation.volume * 0.1) }
      ];

      donation.components = components.map(comp => ({
        ...comp,
        bagNumber: `${donation.donationId}-${comp.type.substring(0, 3).toUpperCase()}`,
        expiryDate: new Date(Date.now() + (comp.type === 'Platelets' ? 5 : 35) * 24 * 60 * 60 * 1000),
        status: 'available'
      }));

      // Update blood bank inventory
      const bloodBank = await BloodBank.findById(donation.bloodBankId);
      donation.components.forEach(component => {
        const inventoryItem = bloodBank.inventory.find(
          item => item.bloodGroup === donation.bloodGroup && 
                  item.component === component.type
        );
        if (inventoryItem) {
          inventoryItem.units += 1;
          inventoryItem.lastUpdated = new Date();
        } else {
          bloodBank.inventory.push({
            bloodGroup: donation.bloodGroup,
            component: component.type,
            units: 1,
            lastUpdated: new Date()
          });
        }
      });
      await bloodBank.save();
    } else {
      donation.status = 'rejected';
      donation.rejectionReason = 'TTI screening positive or blood grouping not confirmed';
    }

    await donation.save();

    res.json({
      success: true,
      message: 'Testing results updated successfully',
      data: donation
    });
  } catch (error) {
    console.error('Update testing error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/donations/my-donations
// @desc    Get donor's donation history
// @access  Private (Donor)
router.get('/my-donations', protect, authorize('donor'), async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    // Get donor profile
    const donor = await Donor.findOne({ userId: req.user._id });
    if (!donor) {
      return res.status(404).json({
        success: false,
        message: 'Donor profile not found'
      });
    }

    const donations = await Donation.find({ donorId: donor._id })
      .populate('bloodBankId', 'name address')
      .sort({ donationDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Donation.countDocuments({ donorId: donor._id });

    res.json({
      success: true,
      data: {
        donations,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        },
        donorStats: {
          totalDonations: donor.totalDonations,
          lastDonation: donor.lastDonation,
          nextEligibleDate: donor.nextEligibleDate
        }
      }
    });
  } catch (error) {
    console.error('Get my donations error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/donations/:id/issue
// @desc    Issue blood components
// @access  Private (Blood Bank Staff)
router.put('/:id/issue', protect, authorize('bloodbank_staff'), [
  body('componentType').isIn(['Whole Blood', 'Red Blood Cells', 'Plasma', 'Platelets', 'Cryoprecipitate']).withMessage('Invalid component type'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('requestId').notEmpty().withMessage('Request ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { componentType, quantity, requestId } = req.body;

    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found'
      });
    }

    if (donation.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Donation must be approved before issuing'
      });
    }

    // Find component
    const component = donation.components.find(
      comp => comp.type === componentType && comp.status === 'available'
    );

    if (!component) {
      return res.status(400).json({
        success: false,
        message: 'Component not available'
      });
    }

    // Update component status
    component.status = 'issued';

    // Update issued to information
    donation.issuedTo = {
      requestId,
      issueDate: new Date(),
      issuedBy: req.user._id
    };

    await donation.save();

    // Update blood bank inventory
    const bloodBank = await BloodBank.findById(donation.bloodBankId);
    const inventoryItem = bloodBank.inventory.find(
      item => item.bloodGroup === donation.bloodGroup && 
              item.component === componentType
    );
    if (inventoryItem) {
      inventoryItem.units -= quantity;
      inventoryItem.lastUpdated = new Date();
    }
    await bloodBank.save();

    res.json({
      success: true,
      message: 'Blood component issued successfully',
      data: donation
    });
  } catch (error) {
    console.error('Issue blood error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
