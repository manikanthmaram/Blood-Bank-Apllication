const express = require('express');
const { body, validationResult } = require('express-validator');
const BloodBank = require('../models/BloodBank');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/bloodbanks
// @desc    Get all blood banks
// @access  Public
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      city,
      state,
      sortBy = 'name',
      sortOrder = 'asc'
    } = req.query;

    // Build filter
    const filter = { isActive: true, isVerified: true };
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (state) filter['address.state'] = new RegExp(state, 'i');

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const bloodBanks = await BloodBank.find(filter)
      .select('-staff -equipment -certifications')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await BloodBank.countDocuments(filter);

    res.json({
      success: true,
      data: {
        bloodBanks,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get blood banks error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/bloodbanks/nearby
// @desc    Get nearby blood banks
// @access  Public
router.get('/nearby', async (req, res) => {
  try {
    const { lat, lng, maxDistance = 50000 } = req.query; // maxDistance in meters (default 50km)

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    const bloodBanks = await BloodBank.find({
      isActive: true,
      isVerified: true,
      'address.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: parseInt(maxDistance)
        }
      }
    }).select('-staff -equipment -certifications');

    res.json({
      success: true,
      data: bloodBanks
    });
  } catch (error) {
    console.error('Get nearby blood banks error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/bloodbanks/:id
// @desc    Get blood bank by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const bloodBank = await BloodBank.findById(req.params.id)
      .populate('staff.userId', 'name email phone role');

    if (!bloodBank) {
      return res.status(404).json({
        success: false,
        message: 'Blood bank not found'
      });
    }

    // Don't return sensitive data to public
    const publicData = {
      ...bloodBank.toObject(),
      equipment: bloodBank.equipment.filter(eq => eq.status !== 'maintenance'),
      staff: bloodBank.staff.filter(staff => staff.isActive)
    };

    res.json({
      success: true,
      data: publicData
    });
  } catch (error) {
    console.error('Get blood bank error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/bloodbanks
// @desc    Create new blood bank
// @access  Private (Admin)
router.post('/', protect, authorize('admin'), [
  body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('address.street').notEmpty().withMessage('Street address is required'),
  body('address.city').notEmpty().withMessage('City is required'),
  body('address.state').notEmpty().withMessage('State is required'),
  body('address.pincode').matches(/^\d{6}$/).withMessage('Invalid pincode'),
  body('contact.phone').matches(/^[6-9]\d{9}$/).withMessage('Please provide a valid phone number'),
  body('contact.email').isEmail().withMessage('Please provide a valid email')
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

    const bloodBank = new BloodBank(req.body);
    await bloodBank.save();

    res.status(201).json({
      success: true,
      message: 'Blood bank created successfully',
      data: bloodBank
    });
  } catch (error) {
    console.error('Create blood bank error:', error);
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Blood bank with this license or registration number already exists'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/bloodbanks/:id
// @desc    Update blood bank
// @access  Private (Admin or Blood Bank Staff)
router.put('/:id', protect, async (req, res) => {
  try {
    const bloodBank = await BloodBank.findById(req.params.id);

    if (!bloodBank) {
      return res.status(404).json({
        success: false,
        message: 'Blood bank not found'
      });
    }

    // Check authorization
    if (req.user.role === 'bloodbank_staff') {
      const staffMember = bloodBank.staff.find(
        staff => staff.userId.toString() === req.user._id.toString()
      );
      if (!staffMember) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this blood bank'
        });
      }
    }

    const updatedBloodBank = await BloodBank.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Blood bank updated successfully',
      data: updatedBloodBank
    });
  } catch (error) {
    console.error('Update blood bank error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/bloodbanks/:id/inventory
// @desc    Get blood bank inventory
// @access  Public
router.get('/:id/inventory', async (req, res) => {
  try {
    const bloodBank = await BloodBank.findById(req.params.id, 'inventory name address');

    if (!bloodBank) {
      return res.status(404).json({
        success: false,
        message: 'Blood bank not found'
      });
    }

    res.json({
      success: true,
      data: {
        bloodBank: {
          name: bloodBank.name,
          address: bloodBank.address
        },
        inventory: bloodBank.inventory
      }
    });
  } catch (error) {
    console.error('Get inventory error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/bloodbanks/:id/inventory
// @desc    Update blood bank inventory
// @access  Private (Blood Bank Staff)
router.put('/:id/inventory', protect, authorize('bloodbank_staff', 'admin'), [
  body('bloodGroup').isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).withMessage('Invalid blood group'),
  body('component').isIn(['Whole Blood', 'Red Blood Cells', 'Plasma', 'Platelets', 'Cryoprecipitate']).withMessage('Invalid component'),
  body('units').isInt({ min: 0 }).withMessage('Units must be a positive integer')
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

    const { bloodGroup, component, units } = req.body;

    const bloodBank = await BloodBank.findById(req.params.id);

    if (!bloodBank) {
      return res.status(404).json({
        success: false,
        message: 'Blood bank not found'
      });
    }

    // Check if staff member works at this blood bank
    if (req.user.role === 'bloodbank_staff') {
      const staffMember = bloodBank.staff.find(
        staff => staff.userId.toString() === req.user._id.toString()
      );
      if (!staffMember) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this blood bank inventory'
        });
      }
    }

    // Find or create inventory item
    const inventoryItem = bloodBank.inventory.find(
      item => item.bloodGroup === bloodGroup && item.component === component
    );

    if (inventoryItem) {
      inventoryItem.units = units;
      inventoryItem.lastUpdated = new Date();
    } else {
      bloodBank.inventory.push({
        bloodGroup,
        component,
        units,
        lastUpdated: new Date()
      });
    }

    await bloodBank.save();

    res.json({
      success: true,
      message: 'Inventory updated successfully',
      data: bloodBank.inventory
    });
  } catch (error) {
    console.error('Update inventory error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/bloodbanks/:id/statistics
// @desc    Get blood bank statistics
// @access  Private (Blood Bank Staff/Admin)
router.get('/:id/statistics', protect, async (req, res) => {
  try {
    const bloodBank = await BloodBank.findById(req.params.id, 'statistics');

    if (!bloodBank) {
      return res.status(404).json({
        success: false,
        message: 'Blood bank not found'
      });
    }

    // Check authorization
    if (req.user.role === 'bloodbank_staff') {
      const staffMember = bloodBank.staff.find(
        staff => staff.userId.toString() === req.user._id.toString()
      );
      if (!staffMember) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to view these statistics'
        });
      }
    }

    res.json({
      success: true,
      data: bloodBank.statistics
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
