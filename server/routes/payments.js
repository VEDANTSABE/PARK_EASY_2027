const express = require('express');
const crypto = require('crypto');
const Razorpay = require('razorpay');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const ParkingListing = require('../models/ParkingListing');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');
const { adjustOwnerEarnings } = require('./bookings');

const router = express.Router();

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_ID.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_KEY_SECRET.trim();
  if (keyId && keySecret) {
    return {
      client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
      keyId,
      keySecret,
    };
  }
  return null;
}

/**
 * GET /api/payments/config
 * Tells frontend whether Razorpay test credentials are active or Demo Payment Mode is active.
 */
router.get('/config', (_req, res) => {
  const rzp = getRazorpayClient();
  res.json({
    mode: rzp ? 'razorpay_test' : 'demo',
    razorpayKeyId: rzp ? rzp.keyId : null,
    demoNotice: rzp
      ? 'Razorpay Test Mode enabled.'
      : 'Demo Payment Mode active (Razorpay test credentials not configured in .env). No real money is charged.',
  });
});

/**
 * POST /api/payments/create-order
 */
router.post('/create-order', authenticate, async (req, res) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId).populate('listingId', 'title');
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.customerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized.' });
    }
    if (booking.status === 'Cancelled') {
      return res.status(400).json({ error: 'Cannot pay for a cancelled booking.' });
    }

    const existingPaid = await Payment.findOne({ bookingId: booking._id, status: 'paid' });
    if (existingPaid) {
      return res.status(400).json({ error: 'This booking has already been paid.' });
    }

    const rzp = getRazorpayClient();
    const amountPaise = Math.round(booking.totalAmount * 100);

    if (rzp) {
      const order = await rzp.client.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: booking.bookingCode,
        notes: {
          bookingId: booking._id.toString(),
          listing: booking.listingId?.title || 'SmartPark',
        },
      });

      const payment = await Payment.create({
        bookingId: booking._id,
        customerId: booking.customerId,
        ownerId: booking.ownerId,
        amount: booking.totalAmount,
        platformCommission: Number((booking.commissionAmount + booking.platformFee).toFixed(2)),
        ownerNetAmount: booking.ownerEarnings,
        mode: 'razorpay_test',
        razorpayOrderId: order.id,
        status: 'created',
      });

      return res.json({
        mode: 'razorpay_test',
        keyId: rzp.keyId,
        orderId: order.id,
        amount: amountPaise,
        currency: 'INR',
        paymentId: payment._id,
        bookingCode: booking.bookingCode,
      });
    }

    // Demo Payment Mode (clearly labelled)
    const demoOrderId = `demo_order_${crypto.randomBytes(6).toString('hex')}`;
    const payment = await Payment.create({
      bookingId: booking._id,
      customerId: booking.customerId,
      ownerId: booking.ownerId,
      amount: booking.totalAmount,
      platformCommission: Number((booking.commissionAmount + booking.platformFee).toFixed(2)),
      ownerNetAmount: booking.ownerEarnings,
      mode: 'demo',
      razorpayOrderId: demoOrderId,
      status: 'created',
    });

    res.json({
      mode: 'demo',
      orderId: demoOrderId,
      amount: amountPaise,
      currency: 'INR',
      paymentId: payment._id,
      bookingCode: booking.bookingCode,
      demoNotice: 'DEMO PAYMENT MODE: Simulated test transaction. No real payment gateway is charged.',
    });
  } catch (err) {
    console.error('[Payment Create Order]', err);
    res.status(500).json({ error: 'Failed to initiate payment.' });
  }
});

/**
 * POST /api/payments/verify
 * Verifies Razorpay signature on server (or completes clearly labelled Demo Payment Mode).
 */
router.post('/verify', authenticate, async (req, res) => {
  try {
    const { paymentId, razorpay_order_id, razorpay_payment_id, razorpay_signature, simulateFailure } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) return res.status(404).json({ error: 'Payment record not found.' });
    if (payment.customerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized.' });
    }
    if (payment.status === 'paid') {
      return res.json({ message: 'Payment already verified.', payment });
    }

    const booking = await Booking.findById(payment.bookingId)
      .populate('listingId', 'title address requiresOwnerApproval')
      .populate('slotId', 'slotNumber');
    if (!booking) return res.status(404).json({ error: 'Associated booking not found.' });

    if (simulateFailure) {
      payment.status = 'failed';
      await payment.save();
      return res.status(402).json({ error: 'Simulated payment failure. Your card was not charged.' });
    }

    if (payment.mode === 'razorpay_test') {
      const rzp = getRazorpayClient();
      if (!rzp) {
        return res.status(500).json({ error: 'Razorpay credentials missing on server.' });
      }
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ error: 'Incomplete Razorpay payment verification payload.' });
      }
      const expected = crypto
        .createHmac('sha256', rzp.keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (expected !== razorpay_signature) {
        payment.status = 'failed';
        await payment.save();
        return res.status(400).json({ error: 'Payment signature verification failed.' });
      }

      payment.razorpayPaymentId = razorpay_payment_id;
      payment.razorpaySignature = razorpay_signature;
    } else {
      // Demo mode completion
      payment.razorpayPaymentId = `demo_pay_${crypto.randomBytes(5).toString('hex')}`;
      payment.razorpaySignature = 'demo_mode_verified';
    }

    payment.status = 'paid';
    payment.paidAt = new Date();
    await payment.save();

    // Update booking status
    booking.status = booking.ownerDecision === 'pending' ? 'Pending' : 'Confirmed';
    await booking.save();

    // Credit owner earnings
    await adjustOwnerEarnings(booking.ownerId, booking.ownerEarnings);

    const ownerUser = await User.findById(booking.ownerId).select('email fullName');
    const customerUser = await User.findById(booking.customerId).select('email fullName');

    await createNotification({
      userId: booking.customerId,
      type: 'payment_confirmed',
      title: `Payment & Booking Confirmed (${booking.bookingCode})`,
      message: `₹${payment.amount} (${payment.mode === 'demo' ? 'Demo Payment' : 'Razorpay Test'}) confirmed for ${
        booking.listingId?.title
      } • Slot ${booking.slotId?.slotNumber}.`,
      link: '/dashboard/customer',
      emailTo: customerUser?.email,
    });

    await createNotification({
      userId: booking.ownerId,
      type: 'new_booking',
      title: `New Booking Received (${booking.bookingCode})`,
      message: `${customerUser?.fullName || 'A driver'} booked Slot ${booking.slotId?.slotNumber} at ${
        booking.listingId?.title
      }. Your net earnings: ₹${booking.ownerEarnings}.`,
      link: '/dashboard',
      emailTo: ownerUser?.email,
    });

    res.json({
      message:
        payment.mode === 'demo'
          ? 'Demo payment completed and booking confirmed.'
          : 'Razorpay payment verified and booking confirmed.',
      payment,
      booking,
    });
  } catch (err) {
    console.error('[Payment Verify]', err);
    res.status(500).json({ error: 'Payment verification failed.' });
  }
});

/**
 * GET /api/payments/my
 * Customer payment transaction history.
 */
router.get('/my', authenticate, async (req, res) => {
  try {
    const payments = await Payment.find({ customerId: req.user._id })
      .populate({
        path: 'bookingId',
        select: 'bookingCode startTime endTime status listingId',
        populate: { path: 'listingId', select: 'title city area' },
      })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ payments });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load payment history.' });
  }
});

module.exports = router;
