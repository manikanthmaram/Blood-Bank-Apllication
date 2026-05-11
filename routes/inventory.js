const express = require('express');
const BloodBank = require('../models/BloodBank');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/inventory
// @desc    Get all blood banks inventory
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { bloodGroup, component, city } = req.query;

    // Build filter
    const filter = { isActive: true, isVerified: true };
    if (city) filter['address.city'] = new RegExp(city, 'i');

    // Build inventory filter
    const inventoryFilter = {};
    if (bloodGroup) inventoryFilter['inventory.bloodGroup'] = bloodGroup;
    if (component) inventoryFilter['inventory.component'] = component;

    const bloodBanks = await BloodBank.aggregate([
      { $match: filter },
      { $unwind: '$inventory' },
      ...(bloodGroup ? [{ $match: { 'inventory.bloodGroup': bloodGroup } }] : []),
      ...(component ? [{ $match: { 'inventory.component': component } }] : []),
      {
        $project: {
          _id: 1,
          name: 1,
          address: 1,
          contact: 1,
          inventory: 1,
          rating: 1
        }
      },
      { $sort: { 'inventory.units': -1 } }
    ]);

    res.json({
      success: true,
      data: bloodBanks
    });
  } catch (error) {
    console.error('Get inventory error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/inventory/summary
// @desc    Get inventory summary by location
// @access  Public
router.get('/summary', async (req, res) => {
  try {
    const { city, state } = req.query;

    // Build filter
    const filter = { isActive: true, isVerified: true };
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (state) filter['address.state'] = new RegExp(state, 'i');

    const summary = await BloodBank.aggregate([
      { $match: filter },
      { $unwind: '$inventory' },
      {
        $group: {
          _id: {
            bloodGroup: '$inventory.bloodGroup',
            component: '$inventory.component'
          },
          totalUnits: { $sum: '$inventory.units' },
          bloodBankCount: { $addToSet: '$_id' }
        }
      },
      {
        $project: {
          _id: 0,
          bloodGroup: '$_id.bloodGroup',
          component: '$_id.component',
          totalUnits: 1,
          availableAt: { $size: '$bloodBankCount' }
        }
      },
      { $sort: { bloodGroup: 1, component: 1 } }
    ]);

    // Group by blood group for better organization
    const groupedSummary = {};
    summary.forEach(item => {
      if (!groupedSummary[item.bloodGroup]) {
        groupedSummary[item.bloodGroup] = [];
      }
      groupedSummary[item.bloodGroup].push({
        component: item.component,
        totalUnits: item.totalUnits,
        availableAt: item.availableAt
      });
    });

    res.json({
      success: true,
      data: groupedSummary
    });
  } catch (error) {
    console.error('Get inventory summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/inventory/critical
// @desc    Get critical blood inventory levels
// @access  Private (Admin/Blood Bank Staff)
router.get('/critical', protect, authorize('admin', 'bloodbank_staff'), async (req, res) => {
  try {
    const bloodBanks = await BloodBank.aggregate([
      { $match: { isActive: true, isVerified: true } },
      { $unwind: '$inventory' },
      {
        $match: {
          'inventory.units': { $lt: 5 } // Critical level: less than 5 units
        }
      },
      {
        $project: {
          _id: 1,
          name: 1,
          address: 1,
          contact: 1,
          bloodGroup: '$inventory.bloodGroup',
          component: '$inventory.component',
          units: '$inventory.units',
          lastUpdated: '$inventory.lastUpdated'
        }
      },
      { $sort: { units: 1 } }
    ]);

    res.json({
      success: true,
      data: bloodBanks
    });
  } catch (error) {
    console.error('Get critical inventory error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/inventory/dashboard
// @desc    Get dashboard inventory data
// @access  Private (Blood Bank Staff)
router.get('/dashboard', protect, authorize('bloodbank_staff', 'admin'), async (req, res) => {
  try {
    // Get blood bank ID from user's staff assignment
    const BloodBank = require('../models/BloodBank');
    let bloodBankId = null;

    if (req.user.role === 'bloodbank_staff') {
      const bloodBank = await BloodBank.findOne({
        'staff.userId': req.user._id
      });
      bloodBankId = bloodBank ? bloodBank._id : null;
    }

    if (!bloodBankId && req.user.role === 'admin') {
      // For admin, return overall dashboard data
      const overallData = await BloodBank.aggregate([
        { $match: { isActive: true, isVerified: true } },
        { $unwind: '$inventory' },
        {
          $group: {
            _id: {
              bloodGroup: '$inventory.bloodGroup',
              component: '$inventory.component'
            },
            totalUnits: { $sum: '$inventory.units' },
            bloodBankCount: { $addToSet: '$_id' }
          }
        },
        {
          $project: {
            _id: 0,
            bloodGroup: '$_id.bloodGroup',
            component: '$_id.component',
            totalUnits: 1,
            availableAt: { $size: '$bloodBankCount' }
          }
        }
      ]);

      return res.json({
        success: true,
        data: {
          type: 'overall',
          inventory: overallData
        }
      });
    }

    if (!bloodBankId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view dashboard data'
      });
    }

    const bloodBank = await BloodBank.findById(bloodBankId);

    if (!bloodBank) {
      return res.status(404).json({
        success: false,
        message: 'Blood bank not found'
      });
    }

    res.json({
      success: true,
      data: {
        type: 'bloodbank',
        bloodBank: {
          name: bloodBank.name,
          address: bloodBank.address
        },
        inventory: bloodBank.inventory,
        statistics: bloodBank.statistics
      }
    });
  } catch (error) {
    console.error('Get dashboard inventory error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
