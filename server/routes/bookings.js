const express = require('express');
const crypto = require('crypto');
const Booking = require('../models/Booking');
const ParkingListing = require('../models/ParkingListing');
const ParkingSlot = require('../models/ParkingSlot');
const Payment = require('../models/Payment');
const IndividualOwner = require('../models/IndividualOwner');
const CommercialBusiness = require('../models/CommercialBusiness');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');
const {
  getPlatformConfig,
  calculateBookingPrice,
  getSlotAvailability,
  syncCompletedBookings,
} = require('../utils/bookingHelpers');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// Simple per-slot in-process lock to prevent concurrent double-booking race conditions
const slotLocks = new Map();
async function withSlotLock(slotKey, fn) {
  while (slotLocks.has(slotKey)) {
    await slotLocks.get(slotKey);
  }
  let release;
  const promise = new Promise((resolve) => {
    release = resolve;
  });
  slotLocks.set(slotKey, promise);
  try {
    return await fn();
  } finally {
    slotLocks.delete(slotKey);
    release();
  }
}

/**
 * POST /api/bookings/quote
 * Calculates exact price and checks slot availability for a date/time window.
 */
router.post('/quote', async (req, res) => {
  try {
    const { listingId, vehicleType = 'car', startTime, endTime } = req.body;
    if (!listingId || !startTime || !endTime) {
      return res.status(400).json({ error: 'Listing, start time, and end time are required.' });
    }
    const start = new Date(startTime);
    const end = new Date(endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return res.status(400).json({ error: 'End time must be after start time.' });
    }

    const listing = await ParkingListing.findById(listingId);
    if (!listing || listing.approvalStatus !== 'approved' || !listing.isActive) {
      return res.status(404).json({ error: 'Parking space is unavailable.' });
    }
    if (!listing.vehicleTypes.includes(vehicleType)) {
      return res.status(400).json({ error: `This space only supports ${listing.vehicleTypes.join(' & ')} parking.` });
    }

    const config = await getPlatformConfig();
    const pricing = calculateBookingPrice({ listing, vehicleType, startTime: start, endTime: end, config });
    const { slots, availableCount } = await getSlotAvailability(listing._id, start, end, vehicleType);

    res.json({
      pricing,
      availableSlotsCount: availableCount,
      slots,
      cancellationPolicy: {
        freeHoursBeforeStart: config.cancellationFreeHours,
        lateRefundPercent: config.lateCancellationRefundPercent,
      },
    });
  } catch (err) {
    console.error('[Booking Quote]', err);
    res.status(500).json({ error: 'Failed to calculate booking quote.' });
  }
});

/**
 * POST /api/bookings
 * Creates a Pending booking (awaiting payment) while reserving the slot and preventing overlap.
 */
router.post('/', authenticate, async (req, res) => {
  try {
    const { listingId, slotId, vehicleType = 'car', vehicleNumber, startTime, endTime, notes = '' } = req.body;

    if (!listingId || !vehicleNumber || !startTime || !endTime) {
      return res.status(400).json({ error: 'Parking space, vehicle number, start time, and end time are required.' });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return res.status(400).json({ error: 'End time must be after start time.' });
    }
    if (start.getTime() < Date.now() - 15 * 60 * 1000) {
      return res.status(400).json({ error: 'Booking start time cannot be in the past.' });
    }

    const listing = await ParkingListing.findById(listingId);
    if (!listing || listing.approvalStatus !== 'approved' || !listing.isActive) {
      return res.status(404).json({ error: 'This parking space is currently unavailable.' });
    }

    if (listing.ownerId.toString() === req.user._id.toString()) {
      return res.status(400).json({ error: 'You cannot book your own parking space.' });
    }

    if (!listing.vehicleTypes.includes(vehicleType)) {
      return res.status(400).json({ error: `This parking space does not support ${vehicleType}.` });
    }

    const config = await getPlatformConfig();
    const pricing = calculateBookingPrice({ listing, vehicleType, startTime: start, endTime: end, config });

    const lockKey = slotId ? `${listing._id}:${slotId}` : `${listing._id}:auto`;

    const booking = await withSlotLock(lockKey, async () => {
      const { slots } = await getSlotAvailability(listing._id, start, end, vehicleType);
      let chosenSlot = null;

      if (slotId) {
        chosenSlot = slots.find((s) => s._id.toString() === slotId && s.isAvailable);
        if (!chosenSlot) {
          throw Object.assign(new Error('Selected parking slot is no longer available for this time window.'), {
            statusCode: 409,
          });
        }
      } else {
        chosenSlot = slots.find((s) => s.isAvailable);
        if (!chosenSlot) {
          throw Object.assign(new Error('No parking slots are available for the selected date and time.'), {
            statusCode: 409,
          });
        }
      }

      // Double-check DB directly for overlapping bookings on chosenSlot
      const overlap = await Booking.findOne({
        slotId: chosenSlot._id,
        status: { $in: ['Pending', 'Confirmed'] },
        startTime: { $lt: end },
        endTime: { $gt: start },
      });
      if (overlap) {
        throw Object.assign(new Error('Slot was just booked by another driver. Please choose another slot or time.'), {
          statusCode: 409,
        });
      }

      const bookingCode = `SP-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`;
      const qrToken = crypto.randomBytes(16).toString('hex');

      return Booking.create({
        bookingCode,
        customerId: req.user._id,
        listingId: listing._id,
        slotId: chosenSlot._id,
        ownerId: listing.ownerId,
        vehicleType,
        vehicleNumber: String(vehicleNumber).trim().toUpperCase(),
        startTime: start,
        endTime: end,
        durationHours: pricing.durationHours,
        pricingMode: pricing.pricingMode,
        baseAmount: pricing.baseAmount,
        platformFee: pricing.platformFee,
        totalAmount: pricing.totalAmount,
        commissionRate: pricing.commissionRate,
        commissionAmount: pricing.commissionAmount,
        ownerEarnings: pricing.ownerEarnings,
        status: 'Pending',
        ownerDecision: listing.requiresOwnerApproval ? 'pending' : 'auto',
        qrToken,
        notes: String(notes || '').trim(),
      });
    });

    const populated = await Booking.findById(booking._id)
      .populate('listingId', 'title address city area photos lat lng')
      .populate('slotId', 'slotNumber zone')
      .populate('ownerId', 'fullName mobile email');

    res.status(201).json({
      message: 'Slot reserved. Please complete payment to confirm your booking.',
      booking: populated,
    });
  } catch (err) {
    const code = err.statusCode || 500;
    res.status(code).json({ error: err.message || 'Failed to create booking.' });
  }
});

/**
 * GET /api/bookings/my
 * Customer's booking history & stats.
 */
router.get('/my', authenticate, async (req, res) => {
  try {
    await syncCompletedBookings();
    const bookings = await Booking.find({ customerId: req.user._id })
      .populate('listingId', 'title address city area photos lat lng hourlyRate dailyRate ownerType')
      .populate('slotId', 'slotNumber zone')
      .populate('ownerId', 'fullName mobile email')
      .sort({ createdAt: -1 })
      .lean();

    const payments = await Payment.find({ customerId: req.user._id }).lean();
    const paymentByBooking = new Map(payments.map((p) => [p.bookingId.toString(), p]));

    const enriched = bookings.map((b) => ({
      ...b,
      payment: paymentByBooking.get(b._id.toString()) || null,
    }));

    const now = new Date();
    const stats = {
      total: enriched.length,
      upcoming: enriched.filter((b) => ['Pending', 'Confirmed'].includes(b.status) && new Date(b.endTime) >= now).length,
      completed: enriched.filter((b) => b.status === 'Completed').length,
      cancelled: enriched.filter((b) => b.status === 'Cancelled').length,
    };

    res.json({ bookings: enriched, stats });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load your bookings.' });
  }
});

/**
 * GET /api/bookings/owner
 * Owner's incoming & historical bookings.
 */
router.get('/owner', authenticate, authorize('individual_owner', 'commercial_owner'), async (req, res) => {
  try {
    await syncCompletedBookings();
    const bookings = await Booking.find({ ownerId: req.user._id })
      .populate('listingId', 'title address city area')
      .populate('slotId', 'slotNumber zone')
      .populate('customerId', 'fullName mobile email')
      .sort({ createdAt: -1 })
      .lean();

    const payments = await Payment.find({ ownerId: req.user._id }).lean();
    const paymentByBooking = new Map(payments.map((p) => [p.bookingId.toString(), p]));

    const enriched = bookings.map((b) => ({
      ...b,
      payment: paymentByBooking.get(b._id.toString()) || null,
    }));

    res.json({ bookings: enriched });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load owner bookings.' });
  }
});

/**
 * PATCH /api/bookings/:id/owner-decision
 * Owner accepts or rejects a booking request (when listing requires approval or pending).
 */
router.patch(
  '/:id/owner-decision',
  authenticate,
  authorize('individual_owner', 'commercial_owner'),
  async (req, res) => {
    try {
      const { decision, reason = '' } = req.body;
      if (!['approved', 'rejected'].includes(decision)) {
        return res.status(400).json({ error: 'Decision must be approved or rejected.' });
      }

      const booking = await Booking.findOne({ _id: req.params.id, ownerId: req.user._id }).populate(
        'listingId',
        'title'
      );
      if (!booking) return res.status(404).json({ error: 'Booking not found.' });
      if (booking.status === 'Cancelled' || booking.status === 'Completed') {
        return res.status(400).json({ error: `Cannot change a ${booking.status.toLowerCase()} booking.` });
      }

      booking.ownerDecision = decision;
      if (decision === 'approved') {
        const payment = await Payment.findOne({ bookingId: booking._id, status: 'paid' });
        if (payment) booking.status = 'Confirmed';
        await createNotification({
          userId: booking.customerId,
          type: 'booking_confirmed',
          title: `Booking Request Accepted (${booking.bookingCode})`,
          message: `The owner accepted your parking request at ${booking.listingId?.title || 'SmartPark space'}.`,
          link: '/dashboard/customer',
        });
      } else {
        booking.status = 'Cancelled';
        booking.cancelledBy = 'owner';
        booking.cancelledAt = new Date();
        booking.cancellationReason = reason || 'Declined by parking owner';

        const payment = await Payment.findOne({ bookingId: booking._id, status: 'paid' });
        if (payment) {
          payment.status = 'refunded';
          payment.refundAmount = payment.amount;
          payment.refundStatus = 'processed';
          payment.refundedAt = new Date();
          await payment.save();
          await adjustOwnerEarnings(booking.ownerId, -booking.ownerEarnings);
        }

        await createNotification({
          userId: booking.customerId,
          type: 'booking_cancelled',
          title: `Booking Request Declined (${booking.bookingCode})`,
          message: `Your request was declined by the owner. ${payment ? 'A full refund has been initiated.' : ''}`,
          link: '/dashboard/customer',
        });
      }

      await booking.save();
      res.json({ message: `Booking ${decision}.`, booking });
    } catch (err) {
      res.status(500).json({ error: 'Failed to process booking decision.' });
    }
  }
);

/**
 * POST /api/bookings/:id/cancel
 * Customer or Admin cancels booking according to cancellation policy and releases slot.
 */
router.post('/:id/cancel', authenticate, async (req, res) => {
  try {
    const { reason = 'Cancelled by user' } = req.body;
    const booking = await Booking.findById(req.params.id).populate('listingId', 'title');
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    const isCustomer = booking.customerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isCustomer && !isAdmin) {
      return res.status(403).json({ error: 'You cannot cancel this booking.' });
    }

    if (booking.status === 'Cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled.' });
    }
    if (booking.status === 'Completed') {
      return res.status(400).json({ error: 'Completed bookings cannot be cancelled.' });
    }

    const config = await getPlatformConfig();
    const hoursUntilStart = (new Date(booking.startTime).getTime() - Date.now()) / (1000 * 60 * 60);

    const payment = await Payment.findOne({ bookingId: booking._id, status: 'paid' });
    let refundAmount = 0;

    if (payment) {
      if (isAdmin || hoursUntilStart >= config.cancellationFreeHours) {
        refundAmount = payment.amount;
      } else if (hoursUntilStart > 0) {
        refundAmount = Number(((payment.amount * config.lateCancellationRefundPercent) / 100).toFixed(2));
      } else {
        refundAmount = 0;
      }

      if (refundAmount > 0) {
        payment.status = 'refunded';
        payment.refundAmount = refundAmount;
        payment.refundStatus = 'processed';
        payment.refundedAt = new Date();
        await payment.save();
      }

      // Deduct owner earnings proportionally
      const reversalRatio = payment.amount > 0 ? refundAmount / payment.amount : 1;
      await adjustOwnerEarnings(booking.ownerId, -Number((booking.ownerEarnings * reversalRatio).toFixed(2)));
    }

    booking.status = 'Cancelled';
    booking.cancelledBy = isAdmin ? 'admin' : 'customer';
    booking.cancelledAt = new Date();
    booking.cancellationReason = String(reason).trim();
    await booking.save();

    await createNotification({
      userId: booking.customerId,
      type: 'booking_cancelled',
      title: `Booking Cancelled (${booking.bookingCode})`,
      message:
        refundAmount > 0
          ? `Your booking at ${booking.listingId?.title} is cancelled. Refund of ₹${refundAmount} processed.`
          : `Your booking at ${booking.listingId?.title} is cancelled and the slot has been released.`,
      link: '/dashboard/customer',
    });

    await createNotification({
      userId: booking.ownerId,
      type: 'booking_cancelled',
      title: `Booking Cancelled (${booking.bookingCode})`,
      message: `Customer cancelled booking ${booking.bookingCode} at ${booking.listingId?.title}. Slot is now open again.`,
      link: '/dashboard',
    });

    res.json({
      message: 'Booking cancelled and slot released.',
      booking,
      refundAmount,
    });
  } catch (err) {
    console.error('[Cancel Booking]', err);
    res.status(500).json({ error: 'Failed to cancel booking.' });
  }
});

async function adjustOwnerEarnings(ownerUserId, delta) {
  if (!delta) return;
  const user = await User.findById(ownerUserId);
  if (!user) return;
  if (user.role === 'individual_owner') {
    const owner = await IndividualOwner.findOne({ userId: ownerUserId });
    if (owner) {
      owner.totalEarnings = Math.max(0, Number((owner.totalEarnings + delta).toFixed(2)));
      await owner.save();
    }
  } else if (user.role === 'commercial_owner') {
    const biz = await CommercialBusiness.findOne({ userId: ownerUserId });
    if (biz) {
      biz.totalEarnings = Math.max(0, Number((biz.totalEarnings + delta).toFixed(2)));
      await biz.save();
    }
  }
}

module.exports = router;
module.exports.adjustOwnerEarnings = adjustOwnerEarnings;
