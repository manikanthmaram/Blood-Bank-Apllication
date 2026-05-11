const express = require('express');
const { body, validationResult } = require('express-validator');
const BloodRequest = require('../models/BloodRequest');
const BloodBank = require('../models/BloodBank');
const Donor = require('../models/Donor');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/requests
// @desc    Get all blood requests
// @access  Private (Admin/Blood Bank Staff)
router.get('/', protect, authorize('admin', 'bloodbank_staff'), async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      urgency,
      bloodGroup,
      city,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build filter
    const filter = {};
    if (status) filter.status = status;
    if (urgency) filter.urgency = urgency;
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (city) filter['hospitalAddress.city'] = new RegExp(city, 'i');

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const requests = await BloodRequest.find(filter)
      .populate('assignedTo.bloodBankId', 'name address contact')
      .populate('requestedBy.userId', 'name email phone')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await BloodRequest.countDocuments(filter);

    res.json({
      success: true,
      data: {
        requests,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/requests/:id
// @desc    Get blood request by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const request = await BloodRequest.findById(req.params.id)
      .populate('assignedTo.bloodBankId', 'name address contact')
      .populate('requestedBy.userId', 'name email phone')
      .populate('fulfillmentDetails.bloodBankId', 'name address');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found'
      });
    }

    // Check authorization
    if (req.user.role === 'hospital_staff' && 
        request.requestedBy.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this request'
      });
    }

    res.json({
      success: true,
      data: request
    });
  } catch (error) {
    console.error('Get request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/requests
// @desc    Create new blood request
// @access  Private (Hospital Staff/Admin)
router.post('/', protect, authorize('hospital_staff', 'admin'), [
  body('patientName').trim().isLength({ min: 2 }).withMessage('Patient name is required'),
  body('patientAge').isInt({ min: 0, max: 120 }).withMessage('Invalid patient age'),
  body('patientGender').isIn(['male', 'female', 'other']).withMessage('Invalid gender'),
  body('hospitalName').trim().isLength({ min: 2 }).withMessage('Hospital name is required'),
  body('bloodGroup').isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).withMessage('Invalid blood group'),
  body('component').isIn(['Whole Blood', 'Red Blood Cells', 'Plasma', 'Platelets', 'Cryoprecipitate']).withMessage('Invalid component'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('urgency').isIn(['routine', 'urgent', 'emergency']).withMessage('Invalid urgency level'),
  body('diagnosis').trim().isLength({ min: 2 }).withMessage('Diagnosis is required'),
  body('indication').trim().isLength({ min: 2 }).withMessage('Indication is required')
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

    const requestData = {
      ...req.body,
      requestedBy: {
        userId: req.user._id,
        role: req.user.role
      }
    };

    const request = new BloodRequest(requestData);
    await request.save();

    // Add initial timeline entry
    request.timeline.push({
      action: 'created',
      status: 'pending',
      performedBy: req.user._id,
      details: 'Blood request created successfully'
    });
    await request.save();

    // Find available blood banks
    const availableBloodBanks = await BloodBank.find({
      isActive: true,
      isVerified: true,
      'inventory.bloodGroup': requestData.bloodGroup,
      'inventory.component': requestData.component,
      'inventory.units': { $gte: requestData.quantity }
    }).select('name address contact');

    // For emergency requests, auto-assign to nearest available blood bank
    if (requestData.urgency === 'emergency' && availableBloodBanks.length > 0) {
      request.assignedTo = {
        bloodBankId: availableBloodBanks[0]._id,
        assignedDate: new Date(),
        assignedBy: req.user._id
      };
      request.status = 'assigned';
      
      request.timeline.push({
        action: 'auto_assigned',
        status: 'assigned',
        performedBy: req.user._id,
        details: `Auto-assigned to ${availableBloodBanks[0].name} due to emergency status`
      });
      
      await request.save();
    }

    // Send notifications (implement notification service)
    // await notificationService.notifyBloodBanks(request, availableBloodBanks);

    res.status(201).json({
      success: true,
      message: 'Blood request created successfully',
      data: {
        request,
        availableBloodBanks: availableBloodBanks.length
      }
    });
  } catch (error) {
    console.error('Create request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/requests/:id/assign
// @desc    Assign blood request to blood bank
// @access  Private (Blood Bank Staff/Admin)
router.put('/:id/assign', protect, authorize('bloodbank_staff', 'admin'), [
  body('bloodBankId').notEmpty().withMessage('Blood bank ID is required')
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

    const { bloodBankId } = req.body;

    const request = await BloodRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found'
      });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Request cannot be assigned in current status'
      });
    }

    const bloodBank = await BloodBank.findById(bloodBankId);
    if (!bloodBank) {
      return res.status(404).json({
        success: false,
        message: 'Blood bank not found'
      });
    }

    // Check if blood bank has sufficient inventory
    const inventoryItem = bloodBank.inventory.find(
      item => item.bloodGroup === request.bloodGroup && 
              item.component === request.component
    );

    if (!inventoryItem || inventoryItem.units < request.quantity) {
      return res.status(400).json({
        success: false,
        message: 'Blood bank does not have sufficient inventory'
      });
    }

    request.assignedTo = {
      bloodBankId: bloodBankId,
      assignedDate: new Date(),
      assignedBy: req.user._id
    };
    request.status = 'assigned';

    request.timeline.push({
      action: 'assigned',
      status: 'assigned',
      performedBy: req.user._id,
      details: `Assigned to ${bloodBank.name}`
    });

    await request.save();

    res.json({
      success: true,
      message: 'Blood request assigned successfully',
      data: request
    });
  } catch (error) {
    console.error('Assign request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/requests/:id/status
// @desc    Update request status
// @access  Private (Blood Bank Staff/Admin)
router.put('/:id/status', protect, authorize('bloodbank_staff', 'admin'), [
  body('status').isIn(['pending', 'assigned', 'in_progress', 'partially_fulfilled', 'fulfilled', 'cancelled', 'expired']).withMessage('Invalid status'),
  body('notes').optional().trim()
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

    const { status, notes } = req.body;

    const request = await BloodRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found'
      });
    }

    const oldStatus = request.status;
    request.status = status;

    // Add timeline entry
    request.timeline.push({
      action: 'status_changed',
      status: status,
      performedBy: req.user._id,
      details: `Status changed from ${oldStatus} to ${status}${notes ? ': ' + notes : ''}`
    });

    // Add notes if provided
    if (notes) {
      request.notes.push({
        text: notes,
        addedBy: req.user._id,
        isInternal: false
      });
    }

    await request.save();

    res.json({
      success: true,
      message: 'Request status updated successfully',
      data: request
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/requests/my-requests
// @desc    Get user's blood requests (Hospital Staff)
// @access  Private (Hospital Staff)
router.get('/my-requests', protect, authorize('hospital_staff'), async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;

    const filter = { 'requestedBy.userId': req.user._id };
    if (status) filter.status = status;

    const requests = await BloodRequest.find(filter)
      .populate('assignedTo.bloodBankId', 'name address contact')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await BloodRequest.countDocuments(filter);

    res.json({
      success: true,
      data: {
        requests,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get my requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
