const mongoose = require('mongoose');

const parkingSlotSchema = new mongoose.Schema(
  {
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingListing', required: true, index: true },
    slotNumber: { type: String, required: true, trim: true },
    vehicleType: { type: String, enum: ['car', 'bike', 'both'], default: 'both' },
    zone: { type: String, trim: true, default: 'Ground Level' },
    isActive: { type: Boolean, default: true },
    isOccupiedManual: { type: Boolean, default: false },
  },
  { timestamps: true }
);

parkingSlotSchema.index({ listingId: 1, slotNumber: 1 }, { unique: true });

module.exports = mongoose.model('ParkingSlot', parkingSlotSchema);
