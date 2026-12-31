const express = require('express');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const ParkingListing = require('../models/ParkingListing');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/reviews/public
 * Recent positive reviews for homepage testimonials.
 */
router.get('/public', async (_req, res) => {
  try {
    const reviews = await Review.find({ isHidden: false })
      .populate('customerId', 'fullName')
      .populate('listingId', 'title city area')
      .sort({ rating: -1, createdAt: -1 })
      .limit(6)
      .lean();
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

/**
 * POST /api/reviews
 * Customer submits a rating and review for a Confirmed or Completed booking.
 */
router.post('/', authenticate, async (req, res) => {
  try {
    const { bookingId, rating, comment } = req.body;
    if (!bookingId || !rating || !comment) {
      return res.status(400).json({ error: 'Booking, rating, and review comment are required.' });
    }

    const numRating = Number(rating);
    if (numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.customerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only review your own bookings.' });
    }
    if (!['Confirmed', 'Completed'].includes(booking.status)) {
      return res.status(400).json({ error: 'You can only review confirmed or completed bookings.' });
    }

    const existing = await Review.findOne({ bookingId: booking._id });
    if (existing) {
      return res.status(409).json({ error: 'You have already submitted a review for this booking.' });
    }

    const review = await Review.create({
      listingId: booking.listingId,
      bookingId: booking._id,
      customerId: req.user._id,
      rating: numRating,
      comment: String(comment).trim(),
    });

    // Recompute listing average rating
    const visibleReviews = await Review.find({ listingId: booking.listingId, isHidden: false });
    const avg =
      visibleReviews.length > 0
        ? Number((visibleReviews.reduce((s, r) => s + r.rating, 0) / visibleReviews.length).toFixed(1))
        : 0;

    await ParkingListing.findByIdAndUpdate(booking.listingId, {
      averageRating: avg,
      totalReviews: visibleReviews.length,
    });

    const populated = await Review.findById(review._id).populate('customerId', 'fullName');
    res.status(201).json({ message: 'Thank you for your review!', review: populated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

/**
 * PATCH /api/reviews/:id/reply
 */
router.patch('/:id/reply', authenticate, authorize('individual_owner', 'commercial_owner'), async (req, res) => {
  try {
    const review = await Review.findById(req.params.id).populate('listingId', 'ownerId');
    if (!review) return res.status(404).json({ error: 'Review not found.' });
    if (review.listingId.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized.' });
    }
    review.ownerReply = String(req.body.ownerReply || '').trim();
    await review.save();
    res.json({ message: 'Reply saved.', review });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save reply.' });
  }
});

module.exports = router;
