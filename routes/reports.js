const express = require('express');
const Donation = require('../models/Donation');
const BloodRequest = require('../models/BloodRequest');
const Donor = require('../models/Donor');
const BloodBank = require('../models/BloodBank');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/reports/dashboard
// @desc    Get dashboard statistics
// @access  Private (Admin)
router.get('/dashboard', protect, authorize('admin'), async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    
    switch (period) {
      case 'day':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        break;
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'month':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      case 'year':
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
      default:
        startDate = new Date(now.setMonth(now.getMonth() - 1));
    }

    // Get statistics
    const [
      totalDonors,
      activeDonors,
      totalDonations,
      totalRequests,
      pendingRequests,
      fulfilledRequests,
      totalBloodBanks
    ] = await Promise.all([
      Donor.countDocuments(),
      Donor.countDocuments({ isAvailable: true }),
      Donation.countDocuments({ donationDate: { $gte: startDate } }),
      BloodRequest.countDocuments({ createdAt: { $gte: startDate } }),
      BloodRequest.countDocuments({ 
        createdAt: { $gte: startDate }, 
        status: 'pending' 
      }),
      BloodRequest.countDocuments({ 
        createdAt: { $gte: startDate }, 
        status: 'fulfilled' 
      }),
      BloodBank.countDocuments({ isActive: true })
    ]);

    // Get blood group distribution
    const bloodGroupStats = await Donation.aggregate([
      { $match: { donationDate: { $gte: startDate } } },
      {
        $group: {
          _id: '$bloodGroup',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Get monthly donation trends
    const monthlyTrends = await Donation.aggregate([
      { $match: { donationDate: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$donationDate' },
            month: { $month: '$donationDate' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Get request status distribution
    const requestStatusStats = await BloodRequest.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        overview: {
          totalDonors,
          activeDonors,
          totalDonations,
          totalRequests,
          pendingRequests,
          fulfilledRequests,
          totalBloodBanks,
          fulfillmentRate: totalRequests > 0 ? ((fulfilledRequests / totalRequests) * 100).toFixed(2) : 0
        },
        bloodGroupDistribution: bloodGroupStats,
        monthlyTrends,
        requestStatusDistribution: requestStatusStats,
        period
      }
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/reports/bloodbank/:id
// @desc    Get blood bank specific reports
// @access  Private (Blood Bank Staff/Admin)
router.get('/bloodbank/:id', protect, async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    const bloodBankId = req.params.id;

    // Check authorization
    if (req.user.role === 'bloodbank_staff') {
      const bloodBank = await BloodBank.findOne({
        _id: bloodBankId,
        'staff.userId': req.user._id
      });
      if (!bloodBank) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to view this blood bank reports'
        });
      }
    }

    // Calculate date range
    const now = new Date();
    let startDate;
    
    switch (period) {
      case 'day':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        break;
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'month':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      case 'year':
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
      default:
        startDate = new Date(now.setMonth(now.getMonth() - 1));
    }

    // Get blood bank statistics
    const [
      totalDonations,
      approvedDonations,
      rejectedDonations,
      totalRequests,
      assignedRequests,
      fulfilledRequests
    ] = await Promise.all([
      Donation.countDocuments({ 
        bloodBankId, 
        donationDate: { $gte: startDate } 
      }),
      Donation.countDocuments({ 
        bloodBankId, 
        donationDate: { $gte: startDate },
        status: 'approved'
      }),
      Donation.countDocuments({ 
        bloodBankId, 
        donationDate: { $gte: startDate },
        status: 'rejected'
      }),
      BloodRequest.countDocuments({ 
        'assignedTo.bloodBankId': bloodBankId,
        createdAt: { $gte: startDate }
      }),
      BloodRequest.countDocuments({ 
        'assignedTo.bloodBankId': bloodBankId,
        status: 'assigned',
        createdAt: { $gte: startDate }
      }),
      BloodRequest.countDocuments({ 
        'assignedTo.bloodBankId': bloodBankId,
        status: 'fulfilled',
        createdAt: { $gte: startDate }
      })
    ]);

    // Get current inventory
    const bloodBank = await BloodBank.findById(bloodBankId, 'inventory');

    // Get donation trends
    const donationTrends = await Donation.aggregate([
      { $match: { bloodBankId, donationDate: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$donationDate' },
            month: { $month: '$donationDate' },
            day: { $dayOfMonth: '$donationDate' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    // Get component distribution
    const componentStats = await Donation.aggregate([
      { $match: { bloodBankId, status: 'approved' } },
      { $unwind: '$components' },
      {
        $group: {
          _id: '$components.type',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        overview: {
          totalDonations,
          approvedDonations,
          rejectedDonations,
          approvalRate: totalDonations > 0 ? ((approvedDonations / totalDonations) * 100).toFixed(2) : 0,
          totalRequests,
          assignedRequests,
          fulfilledRequests,
          fulfillmentRate: totalRequests > 0 ? ((fulfilledRequests / totalRequests) * 100).toFixed(2) : 0
        },
        currentInventory: bloodBank.inventory,
        donationTrends,
        componentDistribution: componentStats,
        period
      }
    });
  } catch (error) {
    console.error('Get blood bank reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/reports/donors
// @desc    Get donor statistics and reports
// @access  Private (Admin)
router.get('/donors', protect, authorize('admin'), async (req, res) => {
  try {
    const { period = 'month', bloodGroup, city } = req.query;

    // Calculate date range
    const now = new Date();
    let startDate;
    
    switch (period) {
      case 'day':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        break;
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'month':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      case 'year':
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
      default:
        startDate = new Date(now.setMonth(now.getMonth() - 1));
    }

    // Build filter
    const filter = {};
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (city) filter['address.city'] = new RegExp(city, 'i');

    // Get donor statistics
    const [
      totalDonors,
      newDonors,
      activeDonors,
      regularDonors,
      firstTimeDonors
    ] = await Promise.all([
      Donor.countDocuments(filter),
      Donor.countDocuments({ 
        ...filter,
        createdAt: { $gte: startDate }
      }),
      Donor.countDocuments({ 
        ...filter,
        isAvailable: true
      }),
      Donor.countDocuments({ 
        ...filter,
        totalDonations: { $gte: 5 }
      }),
      Donation.distinct('donorId', { 
        donationDate: { $gte: startDate }
      }).then(donorIds => donorIds.length)
    ]);

    // Get blood group distribution
    const bloodGroupDistribution = await Donor.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$bloodGroup',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Get age distribution
    const ageDistribution = await Donor.aggregate([
      { $match: filter },
      {
        $bucket: {
          groupBy: '$age',
          boundaries: [18, 25, 35, 45, 55, 65],
          default: '65+',
          output: {
            count: { $sum: 1 }
          }
        }
      }
    ]);

    // Get gender distribution
    const genderDistribution = await Donor.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$gender',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get city-wise distribution
    const cityDistribution = await Donor.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$address.city',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    res.json({
      success: true,
      data: {
        overview: {
          totalDonors,
          newDonors,
          activeDonors,
          regularDonors,
          firstTimeDonors,
          retentionRate: totalDonors > 0 ? ((regularDonors / totalDonors) * 100).toFixed(2) : 0
        },
        bloodGroupDistribution,
        ageDistribution,
        genderDistribution,
        cityDistribution,
        period
      }
    });
  } catch (error) {
    console.error('Get donor reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/reports/inventory
// @desc    Get inventory reports
// @access  Private (Admin)
router.get('/inventory', protect, authorize('admin'), async (req, res) => {
  try {
    // Get overall inventory status
    const inventorySummary = await BloodBank.aggregate([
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
      },
      { $sort: { bloodGroup: 1, component: 1 } }
    ]);

    // Get critical inventory levels
    const criticalInventory = await BloodBank.aggregate([
      { $match: { isActive: true, isVerified: true } },
      { $unwind: '$inventory' },
      { $match: { 'inventory.units': { $lt: 5 } } },
      {
        $project: {
          _id: 1,
          name: 1,
          address: 1,
          bloodGroup: '$inventory.bloodGroup',
          component: '$inventory.component',
          units: '$inventory.units',
          lastUpdated: '$inventory.lastUpdated'
        }
      },
      { $sort: { units: 1 } }
    ]);

    // Get expiry tracking (simplified - would need component expiry dates)
    const expiryTracking = await BloodBank.aggregate([
      { $match: { isActive: true, isVerified: true } },
      { $unwind: '$inventory' },
      {
        $group: {
          _id: '$inventory.bloodGroup',
          totalUnits: { $sum: '$inventory.units' },
          criticalUnits: {
            $sum: {
              $cond: [{ $lt: ['$inventory.units', 3] }, '$inventory.units', 0]
            }
          }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        inventorySummary,
        criticalInventory,
        expiryTracking
      }
    });
  } catch (error) {
    console.error('Get inventory reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
