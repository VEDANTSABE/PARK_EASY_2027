const express = require('express');
const User = require('../models/User');
const IndividualOwner = require('../models/IndividualOwner');
const CommercialBusiness = require('../models/CommercialBusiness');
const ParkingListing = require('../models/ParkingListing');
const ParkingSlot = require('../models/ParkingSlot');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const Complaint = require('../models/Complaint');
const PlatformConfig = require('../models/PlatformConfig');
const { authenticate, authorize } = require('../middleware/auth');
const { getPlatformConfig, syncCompletedBookings } = require('../utils/bookingHelpers');
const { createNotification } = require('../utils/notify');

const router = express.Router();

router.use(authenticate, authorize('admin'));

/**
 * GET /api/admin/overview
 */
router.get('/overview', async (_req, res) => {
  try {
    await syncCompletedBookings();

    const [
      totalUsers,
      individualOwners,
      commercialBusinesses,
      listings,
      slots,
      bookings,
      payments,
      complaints,
      reviews,
      config,
    ] = await Promise.all([
      User.find().select('-passwordHash').sort({ createdAt: -1 }).lean(),
      IndividualOwner.find().populate('userId', 'fullName email mobile isSuspended createdAt').sort({ createdAt: -1 }).lean(),
      CommercialBusiness.find().populate('userId', 'fullName email mobile isSuspended createdAt').sort({ createdAt: -1 }).lean(),
      ParkingListing.find().populate('ownerId', 'fullName email mobile role').sort({ createdAt: -1 }).lean(),
      ParkingSlot.find().lean(),
      Booking.find()
        .populate('customerId', 'fullName email mobile')
        .populate('listingId', 'title city area')
        .populate('slotId', 'slotNumber')
        .sort({ createdAt: -1 })
        .lean(),
      Payment.find()
        .populate('customerId', 'fullName email')
        .populate('ownerId', 'fullName email')
        .populate('bookingId', 'bookingCode')
        .sort({ createdAt: -1 })
        .lean(),
      Complaint.find().sort({ createdAt: -1 }).lean(),
      Review.find()
        .populate('customerId', 'fullName email')
        .populate('listingId', 'title city')
        .sort({ createdAt: -1 })
        .lean(),
      getPlatformConfig(),
    ]);

    const paidPayments = payments.filter((p) => p.status === 'paid');
    const totalGrossVolume = Number(paidPayments.reduce((s, p) => s + p.amount, 0).toFixed(2));
    const totalPlatformRevenue = Number(paidPayments.reduce((s, p) => s + p.platformCommission, 0).toFixed(2));
    const availableSlotsCount = slots.filter((s) => s.isActive && !s.isOccupiedManual).length;

    res.json({
      stats: {
        totalUsers: totalUsers.length,
        totalCustomers: totalUsers.filter((u) => u.role === 'customer').length,
        totalIndividualOwners: individualOwners.length,
        totalCommercialBusinesses: commercialBusinesses.length,
        totalOwners: individualOwners.length + commercialBusinesses.length,
        totalListings: listings.length,
        pendingListings: listings.filter((l) => l.approvalStatus === 'pending').length,
        totalSlots: slots.length,
        availableSlots: availableSlotsCount,
        totalBookings: bookings.length,
        totalGrossVolume,
        totalRevenue: totalPlatformRevenue,
        openComplaints: complaints.filter((c) => c.status !== 'resolved').length,
      },
      users: totalUsers,
      individualOwners,
      commercialBusinesses,
      listings,
      bookings,
      payments,
      complaints,
      reviews,
      config,
    });
  } catch (err) {
    console.error('[Admin Overview]', err);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

/**
 * PATCH /api/admin/owners/:type/:id/approval
 */
router.patch('/owners/:type/:id/approval', async (req, res) => {
  try {
    const { type, id } = req.params;
    const { approvalStatus, rejectionReason = '' } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(approvalStatus)) {
      return res.status(400).json({ error: 'Invalid approval status.' });
    }

    const Model = type === 'commercial' ? CommercialBusiness : IndividualOwner;
    const owner = await Model.findByIdAndUpdate(
      id,
      { approvalStatus, rejectionReason: approvalStatus === 'rejected' ? rejectionReason : '' },
      { new: true }
    );
    if (!owner) return res.status(404).json({ error: 'Owner profile not found.' });

    await createNotification({
      userId: owner.userId,
      type: 'system',
      title: `Owner Verification ${approvalStatus === 'approved' ? 'Approved' : 'Updated'}`,
      message:
        approvalStatus === 'approved'
          ? 'Your parking owner account is verified! Your approved listings can now accept bookings.'
          : `Your verification status was updated to ${approvalStatus}. ${rejectionReason}`,
      link: type === 'commercial' ? '/dashboard/commercial-owner' : '/dashboard/individual-owner',
    });

    res.json({ message: `Owner ${approvalStatus}.`, owner });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update owner approval.' });
  }
});

/**
 * PATCH /api/admin/listings/:id/approval
 */
router.patch('/listings/:id/approval', async (req, res) => {
  try {
    const { approvalStatus, rejectionReason = '', isActive } = req.body;
    const updates = {};
    if (approvalStatus) updates.approvalStatus = approvalStatus;
    if (rejectionReason !== undefined) updates.rejectionReason = rejectionReason;
    if (isActive !== undefined) updates.isActive = Boolean(isActive);

    const listing = await ParkingListing.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!listing) return res.status(404).json({ error: 'Listing not found.' });

    if (approvalStatus) {
      await createNotification({
        userId: listing.ownerId,
        type: 'listing_approval',
        title: `Listing ${approvalStatus === 'approved' ? 'Approved' : 'Updated'}: ${listing.title}`,
        message:
          approvalStatus === 'approved'
            ? `"${listing.title}" is now live on SmartPark and visible to drivers!`
            : `"${listing.title}" status: ${approvalStatus}. ${rejectionReason}`,
        link: '/dashboard',
      });
    }

    res.json({ message: 'Listing updated.', listing });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update listing.' });
  }
});

/**
 * PATCH /api/admin/users/:id/suspend
 */
router.patch('/users/:id/suspend', async (req, res) => {
  try {
    const { isSuspended, suspensionReason = '' } = req.body;
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ error: 'You cannot suspend your own admin account.' });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isSuspended: Boolean(isSuspended), suspensionReason: Boolean(isSuspended) ? suspensionReason : '' },
      { new: true }
    ).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found.' });

    res.json({ message: user.isSuspended ? 'Account suspended.' : 'Account reinstated.', user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update account status.' });
  }
});

/**
 * PATCH /api/admin/complaints/:id
 */
router.patch('/complaints/:id', async (req, res) => {
  try {
    const { status, adminNotes } = req.body;
    const ticket = await Complaint.findByIdAndUpdate(
      req.params.id,
      { ...(status ? { status } : {}), ...(adminNotes !== undefined ? { adminNotes } : {}) },
      { new: true }
    );
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });
    res.json({ message: 'Complaint updated.', ticket });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update complaint.' });
  }
});

/**
 * PATCH /api/admin/reviews/:id
 */
router.patch('/reviews/:id', async (req, res) => {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isHidden: Boolean(req.body.isHidden) },
      { new: true }
    );
    if (!review) return res.status(404).json({ error: 'Review not found.' });

    const visible = await Review.find({ listingId: review.listingId, isHidden: false });
    const avg =
      visible.length > 0 ? Number((visible.reduce((s, r) => s + r.rating, 0) / visible.length).toFixed(1)) : 0;
    await ParkingListing.findByIdAndUpdate(review.listingId, {
      averageRating: avg,
      totalReviews: visible.length,
    });

    res.json({ message: 'Review visibility updated.', review });
  } catch (err) {
    res.status(500).json({ error: 'Failed to moderate review.' });
  }
});

/**
 * PUT /api/admin/config
 * Update platform commission rate, service fee, and cancellation rules.
 */
router.put('/config', async (req, res) => {
  try {
    const { commissionRate, platformFeeRate, cancellationFreeHours, lateCancellationRefundPercent, autoApproveOwners, autoApproveListings } =
      req.body;

    const config = await getPlatformConfig();
    if (commissionRate !== undefined) config.commissionRate = Math.min(0.5, Math.max(0, Number(commissionRate)));
    if (platformFeeRate !== undefined) config.platformFeeRate = Math.min(0.25, Math.max(0, Number(platformFeeRate)));
    if (cancellationFreeHours !== undefined) config.cancellationFreeHours = Math.max(0, Number(cancellationFreeHours));
    if (lateCancellationRefundPercent !== undefined)
      config.lateCancellationRefundPercent = Math.min(100, Math.max(0, Number(lateCancellationRefundPercent)));
    if (autoApproveOwners !== undefined) config.autoApproveOwners = Boolean(autoApproveOwners);
    if (autoApproveListings !== undefined) config.autoApproveListings = Boolean(autoApproveListings);

    await config.save();
    res.json({ message: 'Platform configuration saved.', config });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update platform configuration.' });
  }
});

/**
 * GET /api/admin/report.csv
 * Downloads a CSV summary report of bookings and revenue.
 */
router.get('/report.csv', async (_req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('customerId', 'fullName email')
      .populate('listingId', 'title city')
      .sort({ createdAt: -1 })
      .lean();

    const header = 'BookingCode,Customer,Email,ParkingSpace,City,VehicleType,VehicleNumber,StartTime,EndTime,TotalAmount,Commission,OwnerEarnings,Status\n';
    const rows = bookings
      .map((b) =>
        [
          b.bookingCode,
          `"${(b.customerId?.fullName || '').replace(/"/g, '""')}"`,
          b.customerId?.email || '',
          `"${(b.listingId?.title || '').replace(/"/g, '""')}"`,
          b.listingId?.city || '',
          b.vehicleType,
          b.vehicleNumber,
          new Date(b.startTime).toISOString(),
          new Date(b.endTime).toISOString(),
          b.totalAmount,
          b.commissionAmount,
          b.ownerEarnings,
          b.status,
        ].join(',')
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="smartpark-bookings-report.csv"');
    res.send(header + rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate CSV report.' });
  }
});

module.exports = router;
