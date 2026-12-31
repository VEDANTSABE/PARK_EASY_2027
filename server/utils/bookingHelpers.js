const Booking = require('../models/Booking');
const ParkingSlot = require('../models/ParkingSlot');
const PlatformConfig = require('../models/PlatformConfig');

async function getPlatformConfig() {
  let config = await PlatformConfig.findOne({ key: 'global' });
  if (!config) {
    config = await PlatformConfig.create({ key: 'global' });
  }
  return config;
}

/**
 * Haversine distance in km between two lat/lng pairs.
 */
function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

/**
 * Computes pricing breakdown for a parking booking.
 */
function calculateBookingPrice({ listing, vehicleType, startTime, endTime, config }) {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const diffMs = end.getTime() - start.getTime();
  const durationHours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));

  const hourly =
    vehicleType === 'bike' && listing.bikeHourlyRate > 0
      ? listing.bikeHourlyRate
      : listing.hourlyRate;
  const daily =
    vehicleType === 'bike' && listing.bikeDailyRate > 0
      ? listing.bikeDailyRate
      : listing.dailyRate;

  let baseAmount = 0;
  let pricingMode = 'hourly';

  if (durationHours >= 24) {
    const days = Math.floor(durationHours / 24);
    const remHours = durationHours % 24;
    const remCost = Math.min(remHours * hourly, daily);
    baseAmount = days * daily + remCost;
    pricingMode = 'daily';
  } else {
    // Cap single-day hourly total at dailyRate if beneficial
    const rawHourly = durationHours * hourly;
    if (rawHourly > daily && durationHours >= 8) {
      baseAmount = daily;
      pricingMode = 'daily';
    } else {
      baseAmount = rawHourly;
      pricingMode = 'hourly';
    }
  }

  baseAmount = Number(baseAmount.toFixed(2));
  const platformFeeRate = config?.platformFeeRate ?? 0.05;
  const commissionRate = config?.commissionRate ?? 0.1;

  const platformFee = Number((baseAmount * platformFeeRate).toFixed(2));
  const totalAmount = Number((baseAmount + platformFee).toFixed(2));
  const commissionAmount = Number((baseAmount * commissionRate).toFixed(2));
  const ownerEarnings = Number((baseAmount - commissionAmount).toFixed(2));

  return {
    durationHours,
    pricingMode,
    baseAmount,
    platformFee,
    totalAmount,
    commissionRate,
    commissionAmount,
    ownerEarnings,
  };
}

/**
 * Returns slots for a listing along with their availability for [startTime, endTime].
 */
async function getSlotAvailability(listingId, startTime, endTime, vehicleType = null) {
  const slotQuery = { listingId, isActive: true };
  if (vehicleType === 'car' || vehicleType === 'bike') {
    slotQuery.vehicleType = { $in: [vehicleType, 'both'] };
  }

  const slots = await ParkingSlot.find(slotQuery).sort({ slotNumber: 1 }).lean();
  if (!slots.length) return { slots: [], availableCount: 0 };

  const start = new Date(startTime);
  const end = new Date(endTime);

  const overlappingBookings = await Booking.find({
    listingId,
    status: { $in: ['Pending', 'Confirmed'] },
    startTime: { $lt: end },
    endTime: { $gt: start },
  })
    .select('slotId')
    .lean();

  const busySlotIds = new Set(overlappingBookings.map((b) => b.slotId.toString()));

  const enrichedSlots = slots.map((slot) => {
    const isBooked = busySlotIds.has(slot._id.toString());
    const isAvailable = !slot.isOccupiedManual && !isBooked;
    return {
      ...slot,
      isAvailable,
      unavailableReason: slot.isOccupiedManual
        ? 'Marked occupied by owner'
        : isBooked
        ? 'Booked for selected time'
        : null,
    };
  });

  const availableCount = enrichedSlots.filter((s) => s.isAvailable).length;
  return { slots: enrichedSlots, availableCount };
}

/**
 * Automatically completes Confirmed bookings whose endTime has passed.
 */
async function syncCompletedBookings() {
  const now = new Date();
  await Booking.updateMany(
    { status: 'Confirmed', endTime: { $lt: now } },
    { $set: { status: 'Completed' } }
  );
}

module.exports = {
  getPlatformConfig,
  calculateDistanceKm,
  calculateBookingPrice,
  getSlotAvailability,
  syncCompletedBookings,
};
