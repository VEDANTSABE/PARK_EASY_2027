const express = require('express');
const crypto = require('crypto');
const IndividualOwner = require('../models/IndividualOwner');
const CommercialBusiness = require('../models/CommercialBusiness');
const ParkingListing = require('../models/ParkingListing');
const Booking = require('../models/Booking');
const PayoutWithdrawal = require('../models/PayoutWithdrawal');
const { authenticate, authorize } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

/**
 * GET /api/owners/dashboard
 * Returns owner profile, earnings summary, monthly revenue chart series, withdrawals, and occupancy.
 */
router.get('/dashboard', authenticate, authorize('individual_owner', 'commercial_owner'), async (req, res) => {
  try {
    const isCommercial = req.user.role === 'commercial_owner';
    const profile = isCommercial
      ? await CommercialBusiness.findOne({ userId: req.user._id })
      : await IndividualOwner.findOne({ userId: req.user._id });

    const listings = await ParkingListing.find({ ownerId: req.user._id }).lean();
    const bookings = await Booking.find({ ownerId: req.user._id }).lean();
    const withdrawals = await PayoutWithdrawal.find({ ownerId: req.user._id }).sort({ createdAt: -1 }).lean();

    const activeBookings = bookings.filter((b) => b.status === 'Confirmed').length;
    const pendingRequests = bookings.filter((b) => b.ownerDecision === 'pending' && b.status !== 'Cancelled').length;
    const completedBookings = bookings.filter((b) => b.status === 'Completed').length;

    const totalSlots = listings.reduce((sum, l) => sum + (l.totalSlots || 0), 0);

    // Revenue by month (last 6 months)
    const monthlyMap = new Map();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      monthlyMap.set(key, { month: key, earnings: 0, bookings: 0 });
    }

    bookings
      .filter((b) => b.status === 'Confirmed' || b.status === 'Completed')
      .forEach((b) => {
        const d = new Date(b.createdAt);
        const key = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
        if (monthlyMap.has(key)) {
          const entry = monthlyMap.get(key);
          entry.earnings = Number((entry.earnings + (b.ownerEarnings || 0)).toFixed(2));
          entry.bookings += 1;
        }
      });

    const totalEarnings = profile?.totalEarnings || 0;
    const withdrawnAmount = profile?.withdrawnAmount || 0;
    const availableBalance = Math.max(0, Number((totalEarnings - withdrawnAmount).toFixed(2)));

    res.json({
      profile,
      stats: {
        totalListings: listings.length,
        approvedListings: listings.filter((l) => l.approvalStatus === 'approved').length,
        totalSlots,
        totalBookings: bookings.length,
        activeBookings,
        pendingRequests,
        completedBookings,
        totalEarnings,
        withdrawnAmount,
        availableBalance,
      },
      monthlyRevenue: Array.from(monthlyMap.values()),
      withdrawals,
    });
  } catch (err) {
    console.error('[Owner Dashboard]', err);
    res.status(500).json({ error: 'Failed to load owner analytics.' });
  }
});

/**
 * POST /api/owners/withdraw
 * Withdraw eligible owner earnings.
 */
router.post('/withdraw', authenticate, authorize('individual_owner', 'commercial_owner'), async (req, res) => {
  try {
    const { amount, payoutMethod = 'UPI', payoutDestination } = req.body;
    const withdrawAmt = Number(amount);
    if (!withdrawAmt || withdrawAmt <= 0) {
      return res.status(400).json({ error: 'Enter a valid withdrawal amount.' });
    }
    if (!payoutDestination || !String(payoutDestination).trim()) {
      return res.status(400).json({ error: 'UPI ID or bank account destination is required.' });
    }

    const isCommercial = req.user.role === 'commercial_owner';
    const profile = isCommercial
      ? await CommercialBusiness.findOne({ userId: req.user._id })
      : await IndividualOwner.findOne({ userId: req.user._id });

    if (!profile) return res.status(404).json({ error: 'Owner profile not found.' });

    const available = Math.max(0, Number((profile.totalEarnings - profile.withdrawnAmount).toFixed(2)));
    if (withdrawAmt > available) {
      return res.status(400).json({ error: `Requested amount exceeds available balance (₹${available}).` });
    }

    profile.withdrawnAmount = Number((profile.withdrawnAmount + withdrawAmt).toFixed(2));
    await profile.save();

    const withdrawal = await PayoutWithdrawal.create({
      ownerId: req.user._id,
      ownerRole: req.user.role,
      amount: withdrawAmt,
      payoutMethod,
      payoutDestination: String(payoutDestination).trim(),
      referenceId: `WD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      status: 'processed',
      note: 'Instant simulated payout settlement',
    });

    await createNotification({
      userId: req.user._id,
      type: 'earnings_update',
      title: `Withdrawal Processed (₹${withdrawAmt})`,
      message: `₹${withdrawAmt} sent to ${payoutMethod} (${payoutDestination}). Ref: ${withdrawal.referenceId}`,
      link: isCommercial ? '/dashboard/commercial-owner' : '/dashboard/individual-owner',
    });

    res.status(201).json({
      message: `Withdrawal of ₹${withdrawAmt} processed successfully.`,
      withdrawal,
      availableBalance: Math.max(0, Number((profile.totalEarnings - profile.withdrawnAmount).toFixed(2))),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to process withdrawal.' });
  }
});

/**
 * POST /api/owners/staff
 * Commercial business adds a parking staff member.
 */
router.post('/staff', authenticate, authorize('commercial_owner'), async (req, res) => {
  try {
    const { name, role, phone, email, assignedLocation } = req.body;
    if (!name) return res.status(400).json({ error: 'Staff member name is required.' });

    const biz = await CommercialBusiness.findOne({ userId: req.user._id });
    if (!biz) return res.status(404).json({ error: 'Commercial profile not found.' });

    biz.staff.push({
      name: String(name).trim(),
      role: role || 'Parking Attendant',
      phone: phone || '',
      email: email || '',
      assignedLocation: assignedLocation || '',
    });
    await biz.save();
    res.status(201).json({ message: 'Staff member added.', staff: biz.staff });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add staff member.' });
  }
});

/**
 * DELETE /api/owners/staff/:staffId
 */
router.delete('/staff/:staffId', authenticate, authorize('commercial_owner'), async (req, res) => {
  try {
    const biz = await CommercialBusiness.findOne({ userId: req.user._id });
    if (!biz) return res.status(404).json({ error: 'Commercial profile not found.' });

    biz.staff = biz.staff.filter((s) => s._id.toString() !== req.params.staffId);
    await biz.save();
    res.json({ message: 'Staff member removed.', staff: biz.staff });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove staff member.' });
  }
});

module.exports = router;
