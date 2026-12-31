const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    mobile: { type: String, required: true, trim: true, maxlength: 20 },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['customer', 'individual_owner', 'commercial_owner', 'admin'],
      default: 'customer',
      index: true,
    },
    vehicleInfo: {
      defaultVehicleType: { type: String, enum: ['car', 'bike'], default: 'car' },
      vehicleNumber: { type: String, trim: true, default: '' },
    },
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ParkingListing' }],
    isSuspended: { type: Boolean, default: false },
    suspensionReason: { type: String, default: '' },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    fullName: this.fullName,
    email: this.email,
    mobile: this.mobile,
    role: this.role,
    vehicleInfo: this.vehicleInfo,
    favorites: this.favorites,
    isSuspended: this.isSuspended,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
