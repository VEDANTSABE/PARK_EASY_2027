const mongoose = require('mongoose');

const parkingListingSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ownerType: {
      type: String,
      enum: ['individual', 'commercial'],
      required: true,
      index: true,
    },
    spaceCategory: {
      type: String,
      enum: [
        'Home Driveway',
        'Private Garage',
        'Shop Front',
        'Apartment Slot',
        'Empty Plot',
        'Shopping Mall',
        'Hospital Parking',
        'Office Complex',
        'Commercial Lot',
      ],
      default: 'Home Driveway',
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    area: { type: String, required: true, trim: true, index: true },
    landmark: { type: String, trim: true, default: '' },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    vehicleTypes: {
      type: [{ type: String, enum: ['car', 'bike'] }],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'At least one vehicle type (car or bike) is required',
      },
    },
    totalSlots: { type: Number, required: true, min: 1, max: 2000 },
    hourlyRate: { type: Number, required: true, min: 5 },
    dailyRate: { type: Number, required: true, min: 20 },
    bikeHourlyRate: { type: Number, default: 0 },
    bikeDailyRate: { type: Number, default: 0 },
    availableDays: {
      type: [String],
      default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    },
    openTime: { type: String, default: '06:00' },
    closeTime: { type: String, default: '23:00' },
    is24x7: { type: Boolean, default: false },
    requiresOwnerApproval: { type: Boolean, default: false },
    facilities: {
      type: [String],
      default: [],
    },
    rules: {
      type: [String],
      default: [],
    },
    photos: {
      type: [String],
      default: [],
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, default: '' },
    isActive: { type: Boolean, default: true, index: true },
    averageRating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
  },
  { timestamps: true }
);

parkingListingSchema.index({ location: '2dsphere' });
parkingListingSchema.index({ title: 'text', address: 'text', city: 'text', area: 'text', landmark: 'text' });

module.exports = mongoose.model('ParkingListing', parkingListingSchema);
