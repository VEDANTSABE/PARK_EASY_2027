const express = require('express');
const ParkingListing = require('../models/ParkingListing');
const ParkingSlot = require('../models/ParkingSlot');
const IndividualOwner = require('../models/IndividualOwner');
const CommercialBusiness = require('../models/CommercialBusiness');
const Review = require('../models/Review');
const User = require('../models/User');
const PlatformConfig = require('../models/PlatformConfig');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');
const { uploadListingPhotos } = require('../middleware/upload');
const { calculateDistanceKm, getSlotAvailability, syncCompletedBookings } = require('../utils/bookingHelpers');
const { createNotification } = require('../utils/notify');

const router = express.Router();

/**
 * GET /api/listings
 * Public search with location text, lat/lng distance, vehicleType, price range, availability window.
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    await syncCompletedBookings();

    const {
      q = '',
      vehicleType = '',
      ownerType = '',
      minPrice,
      maxPrice,
      maxDistanceKm,
      lat,
      lng,
      startTime,
      endTime,
      onlyAvailable = 'false',
      featured = 'false',
      sort = 'recommended',
    } = req.query;

    const filter = {
      approvalStatus: 'approved',
      isActive: true,
    };

    if (q && q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { address: regex }, { city: regex }, { area: regex }, { landmark: regex }];
    }

    if (vehicleType === 'car' || vehicleType === 'bike') {
      filter.vehicleTypes = vehicleType;
    }

    if (ownerType === 'individual' || ownerType === 'commercial') {
      filter.ownerType = ownerType;
    }

    if (minPrice || maxPrice) {
      filter.hourlyRate = {};
      if (minPrice) filter.hourlyRate.$gte = Number(minPrice);
      if (maxPrice) filter.hourlyRate.$lte = Number(maxPrice);
    }

    const listings = await ParkingListing.find(filter)
      .populate('ownerId', 'fullName mobile email role')
      .lean();

    const windowStart = startTime ? new Date(startTime) : new Date();
    const windowEnd = endTime ? new Date(endTime) : new Date(windowStart.getTime() + 2 * 60 * 60 * 1000);
    const userLat = lat ? Number(lat) : null;
    const userLng = lng ? Number(lng) : null;

    let enriched = await Promise.all(
      listings.map(async (listing) => {
        const { availableCount } = await getSlotAvailability(listing._id, windowStart, windowEnd, vehicleType || null);
        const distanceKm =
          userLat !== null && userLng !== null && !Number.isNaN(userLat) && !Number.isNaN(userLng)
            ? calculateDistanceKm(userLat, userLng, listing.lat, listing.lng)
            : null;
        return {
          ...listing,
          availableSlots: availableCount,
          distanceKm,
        };
      })
    );

    if (onlyAvailable === 'true') {
      enriched = enriched.filter((l) => l.availableSlots > 0);
    }

    if (maxDistanceKm && userLat !== null && userLng !== null) {
      const limitKm = Number(maxDistanceKm);
      enriched = enriched.filter((l) => l.distanceKm !== null && l.distanceKm <= limitKm);
    }

    if (sort === 'price_asc') {
      enriched.sort((a, b) => a.hourlyRate - b.hourlyRate);
    } else if (sort === 'price_desc') {
      enriched.sort((a, b) => b.hourlyRate - a.hourlyRate);
    } else if (sort === 'distance' && userLat !== null) {
      enriched.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    } else if (sort === 'rating') {
      enriched.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));
    } else {
      enriched.sort((a, b) => (b.averageRating || 0) * 10 + b.availableSlots - ((a.averageRating || 0) * 10 + a.availableSlots));
    }

    if (featured === 'true') {
      enriched = enriched.slice(0, 6);
    }

    res.json({ listings: enriched, total: enriched.length });
  } catch (err) {
    console.error('[Listings GET]', err);
    res.status(500).json({ error: 'Failed to load parking spaces.' });
  }
});

/**
 * GET /api/listings/mine
 * Returns all listings owned by the logged-in individual or commercial owner.
 */
router.get('/mine', authenticate, authorize('individual_owner', 'commercial_owner'), async (req, res) => {
  try {
    const listings = await ParkingListing.find({ ownerId: req.user._id }).sort({ createdAt: -1 }).lean();
    const now = new Date();
    const twoHours = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    const enriched = await Promise.all(
      listings.map(async (listing) => {
        const { slots, availableCount } = await getSlotAvailability(listing._id, now, twoHours);
        return { ...listing, slots, availableSlots: availableCount };
      })
    );

    res.json({ listings: enriched });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch your parking listings.' });
  }
});

/**
 * GET /api/listings/:id
 */
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    await syncCompletedBookings();
    const listing = await ParkingListing.findById(req.params.id)
      .populate('ownerId', 'fullName mobile email role')
      .lean();

    if (!listing) {
      return res.status(404).json({ error: 'Parking space not found.' });
    }

    const start = req.query.startTime ? new Date(req.query.startTime) : new Date();
    const end = req.query.endTime ? new Date(req.query.endTime) : new Date(start.getTime() + 2 * 60 * 60 * 1000);
    const vehicleType = req.query.vehicleType || null;

    const { slots, availableCount } = await getSlotAvailability(listing._id, start, end, vehicleType);
    const reviews = await Review.find({ listingId: listing._id, isHidden: false })
      .populate('customerId', 'fullName')
      .sort({ createdAt: -1 })
      .lean();

    let ownerProfile = null;
    if (listing.ownerType === 'individual') {
      ownerProfile = await IndividualOwner.findOne({ userId: listing.ownerId._id })
        .select('approvalStatus propertyAddress')
        .lean();
    } else {
      ownerProfile = await CommercialBusiness.findOne({ userId: listing.ownerId._id })
        .select('businessName businessType approvalStatus')
        .lean();
    }

    res.json({
      listing: { ...listing, availableSlots: availableCount },
      slots,
      reviews,
      ownerProfile,
    });
  } catch (err) {
    console.error('[Listing Detail]', err);
    res.status(500).json({ error: 'Failed to load parking details.' });
  }
});

/**
 * POST /api/listings
 * Create a new parking space (Individual or Commercial Owner).
 */
router.post(
  '/',
  authenticate,
  authorize('individual_owner', 'commercial_owner'),
  uploadListingPhotos.array('photos', 8),
  async (req, res) => {
    try {
      const {
        title,
        description,
        spaceCategory,
        address,
        city,
        area,
        landmark,
        lat,
        lng,
        vehicleTypes,
        totalSlots,
        hourlyRate,
        dailyRate,
        bikeHourlyRate,
        bikeDailyRate,
        availableDays,
        openTime,
        closeTime,
        is24x7,
        requiresOwnerApproval,
        facilities,
        rules,
      } = req.body;

      if (!title || !description || !address || !city || !area || lat === undefined || lng === undefined) {
        return res.status(400).json({ error: 'Title, description, full address, city, area, and map coordinates are required.' });
      }

      const parsedVehicleTypes = Array.isArray(vehicleTypes)
        ? vehicleTypes
        : typeof vehicleTypes === 'string'
        ? vehicleTypes.startsWith('[')
          ? JSON.parse(vehicleTypes)
          : vehicleTypes.split(',').map((s) => s.trim()).filter(Boolean)
        : ['car'];

      const parseList = (val, fallback = []) => {
        if (Array.isArray(val)) return val;
        if (typeof val === 'string') {
          if (val.startsWith('[')) return JSON.parse(val);
          return val.split(',').map((s) => s.trim()).filter(Boolean);
        }
        return fallback;
      };

      const numSlots = Math.max(1, Number(totalSlots) || 1);
      const ownerType = req.user.role === 'commercial_owner' ? 'commercial' : 'individual';
      const photos = (req.files || []).map((f) => `/uploads/listings/${f.filename}`);

      const config = (await PlatformConfig.findOne({ key: 'global' })) || { autoApproveListings: false };

      const listing = await ParkingListing.create({
        ownerId: req.user._id,
        ownerType,
        spaceCategory: spaceCategory || (ownerType === 'commercial' ? 'Commercial Lot' : 'Home Driveway'),
        title: String(title).trim(),
        description: String(description).trim(),
        address: String(address).trim(),
        city: String(city).trim(),
        area: String(area).trim(),
        landmark: landmark ? String(landmark).trim() : '',
        lat: Number(lat),
        lng: Number(lng),
        location: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
        vehicleTypes: parsedVehicleTypes.length ? parsedVehicleTypes : ['car'],
        totalSlots: numSlots,
        hourlyRate: Number(hourlyRate) || 40,
        dailyRate: Number(dailyRate) || 250,
        bikeHourlyRate: Number(bikeHourlyRate) || 15,
        bikeDailyRate: Number(bikeDailyRate) || 90,
        availableDays: parseList(availableDays, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
        openTime: openTime || '06:00',
        closeTime: closeTime || '23:00',
        is24x7: is24x7 === true || is24x7 === 'true',
        requiresOwnerApproval: requiresOwnerApproval === true || requiresOwnerApproval === 'true',
        facilities: parseList(facilities, []),
        rules: parseList(rules, []),
        photos,
        approvalStatus: config.autoApproveListings ? 'approved' : 'pending',
        isActive: true,
      });

      // Create ParkingSlot documents
      const prefix = ownerType === 'commercial' ? 'B' : 'P';
      const slotDocs = [];
      for (let i = 1; i <= numSlots; i++) {
        slotDocs.push({
          listingId: listing._id,
          slotNumber: `${prefix}-${i}`,
          vehicleType: parsedVehicleTypes.length === 1 ? parsedVehicleTypes[0] : 'both',
          zone: ownerType === 'commercial' ? 'Main Lot' : 'Private Bay',
          isActive: true,
        });
      }
      await ParkingSlot.insertMany(slotDocs);

      // Notify admins
      const admins = await User.find({ role: 'admin' }).select('_id');
      for (const adm of admins) {
        await createNotification({
          userId: adm._id,
          type: 'listing_approval',
          title: 'New Parking Listing Pending Verification',
          message: `${req.user.fullName} submitted "${listing.title}" in ${listing.city} for approval.`,
          link: '/dashboard/admin',
        });
      }

      res.status(201).json({
        message:
          listing.approvalStatus === 'approved'
            ? 'Parking listing created and live!'
            : 'Parking listing submitted for admin approval.',
        listing,
      });
    } catch (err) {
      console.error('[Listing Create]', err);
      res.status(500).json({ error: err.message || 'Failed to create parking listing.' });
    }
  }
);

/**
 * PUT /api/listings/:id
 */
router.put('/:id', authenticate, authorize('individual_owner', 'commercial_owner', 'admin'), async (req, res) => {
  try {
    const listing = await ParkingListing.findById(req.params.id);
    if (!listing) return res.status(404).json({ error: 'Parking listing not found.' });

    if (req.user.role !== 'admin' && listing.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only edit your own listings.' });
    }

    const allowed = [
      'title',
      'description',
      'spaceCategory',
      'address',
      'city',
      'area',
      'landmark',
      'lat',
      'lng',
      'hourlyRate',
      'dailyRate',
      'bikeHourlyRate',
      'bikeDailyRate',
      'openTime',
      'closeTime',
      'is24x7',
      'requiresOwnerApproval',
      'facilities',
      'rules',
      'availableDays',
      'isActive',
      'vehicleTypes',
    ];

    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        listing[field] = req.body[field];
      }
    }

    if (req.body.lat !== undefined && req.body.lng !== undefined) {
      listing.location = { type: 'Point', coordinates: [Number(req.body.lng), Number(req.body.lat)] };
    }

    // Handle slot count increase if requested
    if (req.body.totalSlots !== undefined) {
      const targetCount = Math.max(1, Number(req.body.totalSlots));
      const existingSlots = await ParkingSlot.find({ listingId: listing._id }).sort({ createdAt: 1 });
      if (targetCount > existingSlots.length) {
        const prefix = listing.ownerType === 'commercial' ? 'B' : 'P';
        const toAdd = [];
        for (let i = existingSlots.length + 1; i <= targetCount; i++) {
          toAdd.push({
            listingId: listing._id,
            slotNumber: `${prefix}-${i}`,
            vehicleType: listing.vehicleTypes.length === 1 ? listing.vehicleTypes[0] : 'both',
            zone: listing.ownerType === 'commercial' ? 'Main Lot' : 'Private Bay',
            isActive: true,
          });
        }
        await ParkingSlot.insertMany(toAdd);
      }
      listing.totalSlots = Math.max(targetCount, existingSlots.length);
    }

    await listing.save();
    res.json({ message: 'Listing updated successfully.', listing });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update listing.' });
  }
});

/**
 * PATCH /api/listings/:id/slots/:slotId
 * Owner toggles manual occupancy or active status of a slot.
 */
router.patch(
  '/:id/slots/:slotId',
  authenticate,
  authorize('individual_owner', 'commercial_owner', 'admin'),
  async (req, res) => {
    try {
      const listing = await ParkingListing.findById(req.params.id);
      if (!listing) return res.status(404).json({ error: 'Listing not found.' });
      if (req.user.role !== 'admin' && listing.ownerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ error: 'Unauthorized.' });
      }

      const slot = await ParkingSlot.findOne({ _id: req.params.slotId, listingId: listing._id });
      if (!slot) return res.status(404).json({ error: 'Slot not found.' });

      if (req.body.isOccupiedManual !== undefined) slot.isOccupiedManual = Boolean(req.body.isOccupiedManual);
      if (req.body.isActive !== undefined) slot.isActive = Boolean(req.body.isActive);
      if (req.body.zone !== undefined) slot.zone = String(req.body.zone);

      await slot.save();
      res.json({ message: 'Slot updated.', slot });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update slot.' });
    }
  }
);

module.exports = router;
