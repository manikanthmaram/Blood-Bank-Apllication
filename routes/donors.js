const express = require('express');
const { body, validationResult } = require('express-validator');
const Donor = require('../models/Donor');
const User = require('../models/User');
const Donation = require('../models/Donation');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/donors
// @desc    Get all donors (with filters)
// @access  Private (Admin/Blood Bank Staff)
router.get('/', protect, authorize('admin', 'bloodbank_staff'), async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      bloodGroup,
      city,
      isAvailable,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build filter
    const filter = {};
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (isAvailable !== undefined) filter.isAvailable = isAvailable === 'true';

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const donors = await Donor.find(filter)
      .populate('userId', 'name email phone')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Donor.countDocuments(filter);

    res.json({
      success: true,
      data: {
        donors,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get donors error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/donors/search
// @desc    Search donors by name, phone, or donor ID
// @access  Private (Admin/Blood Bank Staff)
router.get('/search', protect, authorize('admin', 'bloodbank_staff'), async (req, res) => {
  try {
    const { query } = req.query;

    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const donors = await Donor.find({
      $or: [
        { donorId: new RegExp(query, 'i') },
        { 'address.city': new RegExp(query, 'i') },
        { bloodGroup: new RegExp(query, 'i') }
      ]
    }).populate('userId', 'name email phone');

    res.json({
      success: true,
      data: donors
    });
  } catch (error) {
    console.error('Search donors error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/donors/:id
// @desc    Get donor by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const donor = await Donor.findById(req.params.id)
      .populate('userId', 'name email phone avatar')
      .populate('preferences.preferredDonationCenter', 'name address');

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: 'Donor not found'
      });
    }

    // Check authorization - donors can only view their own profile
    if (req.user.role === 'donor' && donor.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this donor profile'
      });
    }

    res.json({
      success: true,
      data: donor
    });
  } catch (error) {
    console.error('Get donor error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/donors
// @desc    Create/update donor profile
// @access  Private (Donor)
router.post('/', protect, authorize('donor'), [
  body('bloodGroup').isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).withMessage('Invalid blood group'),
  body('age').isInt({ min: 18, max: 65 }).withMessage('Age must be between 18 and 65'),
  body('gender').isIn(['male', 'female', 'other']).withMessage('Invalid gender'),
  body('weight').isFloat({ min: 45 }).withMessage('Weight must be at least 45 kg'),
  body('address.street').notEmpty().withMessage('Street address is required'),
  body('address.city').notEmpty().withMessage('City is required'),
  body('address.state').notEmpty().withMessage('State is required'),
  body('address.pincode').matches(/^\d{6}$/).withMessage('Invalid pincode')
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

    const donorData = req.body;

    // Check if donor profile already exists
    let donor = await Donor.findOne({ userId: req.user._id });

    if (donor) {
      // Update existing profile
      donor = await Donor.findOneAndUpdate(
        { userId: req.user._id },
        donorData,
        { new: true, runValidators: true }
      );
    } else {
      // Create new profile
      donor = new Donor({
        ...donorData,
        userId: req.user._id
      });
      await donor.save();
    }

    res.json({
      success: true,
      message: 'Donor profile saved successfully',
      data: donor
    });
  } catch (error) {
    console.error('Save donor profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/donors/:id
// @desc    Update donor profile
// @access  Private (Admin/Blood Bank Staff or own profile)
router.put('/:id', protect, async (req, res) => {
  try {
    const donor = await Donor.findById(req.params.id);

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: 'Donor not found'
      });
    }

    // Check authorization
    if (req.user.role === 'donor' && donor.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this donor profile'
      });
    }

    const updatedDonor = await Donor.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('userId', 'name email phone');

    res.json({
      success: true,
      message: 'Donor profile updated successfully',
      data: updatedDonor
    });
  } catch (error) {
    console.error('Update donor error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/donors/:id/donations
// @desc    Get donor's donation history
// @access  Private
router.get('/:id/donations', protect, async (req, res) => {
  try {
    const donor = await Donor.findById(req.params.id);

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: 'Donor not found'
      });
    }

    // Check authorization
    if (req.user.role === 'donor' && donor.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this donor\'s donations'
      });
    }

    const { page = 1, limit = 10 } = req.query;

    const donations = await Donation.find({ donorId: req.params.id })
      .populate('bloodBankId', 'name address')
      .sort({ donationDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Donation.countDocuments({ donorId: req.params.id });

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
    console.error('Get donor donations error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/donors/eligible
// @desc    Get eligible donors for blood request
// @access  Private (Blood Bank Staff)
router.get('/eligible/:bloodGroup', protect, authorize('bloodbank_staff', 'admin'), async (req, res) => {
  try {
    const { bloodGroup } = req.params;
    const { city, limit = 20 } = req.query;

    if (!['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].includes(bloodGroup)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blood group'
      });
    }

    // Find compatible blood groups
    const compatibleGroups = getCompatibleBloodGroups(bloodGroup);

    // Build filter
    const filter = {
      bloodGroup: { $in: compatibleGroups },
      isAvailable: true
    };

    if (city) {
      filter['address.city'] = new RegExp(city, 'i');
    }

    const donors = await Donor.find(filter)
      .populate('userId', 'name email phone')
      .sort({ totalDonations: -1 })
      .limit(parseInt(limit));

    // Filter by eligibility
    const eligibleDonors = donors.filter(donor => donor.isEligibleToDonate());

    res.json({
      success: true,
      data: eligibleDonors
    });
  } catch (error) {
    console.error('Get eligible donors error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/donors/:id/availability
// @desc    Update donor availability
// @access  Private (Donor)
router.put('/:id/availability', protect, authorize('donor'), async (req, res) => {
  try {
    const { isAvailable } = req.body;

    const donor = await Donor.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: 'Donor not found'
      });
    }

    donor.isAvailable = isAvailable;
    await donor.save();

    res.json({
      success: true,
      message: 'Availability updated successfully',
      data: { isAvailable: donor.isAvailable }
    });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Helper function to get compatible blood groups
function getCompatibleBloodGroups(bloodGroup) {
  const compatibility = {
    'A+': ['A+', 'A-', 'O+', 'O-'],
    'A-': ['A-', 'O-'],
    'B+': ['B+', 'B-', 'O+', 'O-'],
    'B-': ['B-', 'O-'],
    'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    'AB-': ['A-', 'B-', 'AB-', 'O-'],
    'O+': ['O+', 'O-'],
    'O-': ['O-']
  };

  return compatibility[bloodGroup] || [];
}

module.exports = router;
