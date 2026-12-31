const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, required: true, unique: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingListing', required: true, index: true },
    slotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingSlot', required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vehicleType: { type: String, enum: ['car', 'bike'], required: true },
    vehicleNumber: { type: String, required: true, trim: true, uppercase: true },
    startTime: { type: Date, required: true, index: true },
    endTime: { type: Date, required: true, index: true },
    durationHours: { type: Number, required: true, min: 1 },
    pricingMode: { type: String, enum: ['hourly', 'daily'], default: 'hourly' },
    baseAmount: { type: Number, required: true },
    platformFee: { type: Number, required: true, default: 0 },
    totalAmount: { type: Number, required: true },
    commissionRate: { type: Number, required: true, default: 0.1 },
    commissionAmount: { type: Number, required: true, default: 0 },
    ownerEarnings: { type: Number, required: true, default: 0 },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Cancelled', 'Completed'],
      default: 'Pending',
      index: true,
    },
    ownerDecision: {
      type: String,
      enum: ['auto', 'pending', 'approved', 'rejected'],
      default: 'auto',
    },
    cancellationReason: { type: String, default: '' },
    cancelledBy: { type: String, enum: ['customer', 'owner', 'admin', ''], default: '' },
    cancelledAt: { type: Date },
    qrToken: { type: String, required: true },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

bookingSchema.index({ slotId: 1, status: 1, startTime: 1, endTime: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
