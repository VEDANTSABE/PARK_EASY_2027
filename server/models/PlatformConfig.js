const mongoose = require('mongoose');

const platformConfigSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    commissionRate: { type: Number, default: 0.1, min: 0, max: 0.5 }, // 10% platform commission
    platformFeeRate: { type: Number, default: 0.05, min: 0, max: 0.25 }, // 5% customer service fee
    cancellationFreeHours: { type: Number, default: 2, min: 0 }, // Full refund if cancelled >= 2 hrs before start
    lateCancellationRefundPercent: { type: Number, default: 50, min: 0, max: 100 },
    autoApproveOwners: { type: Boolean, default: false },
    autoApproveListings: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PlatformConfig', platformConfigSchema);
