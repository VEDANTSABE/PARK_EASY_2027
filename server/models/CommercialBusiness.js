const mongoose = require('mongoose');

const staffMemberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, default: 'Parking Attendant', trim: true },
    phone: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, default: '' },
    assignedLocation: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { _id: true, timestamps: true }
);

const commercialBusinessSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    businessName: { type: String, required: true, trim: true },
    businessType: {
      type: String,
      enum: [
        'Shopping Mall',
        'Hospital',
        'Office Building',
        'Commercial Parking Lot',
        'Public Parking Operator',
        'Private Parking Company',
        'Hotel / Commercial Complex',
      ],
      default: 'Commercial Parking Lot',
    },
    registrationNumber: { type: String, trim: true, default: '' },
    contactPerson: { type: String, trim: true, default: '' },
    contactPhone: { type: String, trim: true, default: '' },
    contactEmail: { type: String, trim: true, default: '' },
    headquartersAddress: { type: String, required: true, trim: true },
    verificationDocUrl: { type: String, default: '' },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, default: '' },
    staff: [staffMemberSchema],
    payoutDetails: {
      upiId: { type: String, default: '' },
      accountHolderName: { type: String, default: '' },
      bankName: { type: String, default: '' },
      accountNumberLast4: { type: String, default: '' },
    },
    totalEarnings: { type: Number, default: 0 },
    withdrawnAmount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

commercialBusinessSchema.virtual('availableBalance').get(function () {
  return Math.max(0, Number((this.totalEarnings - this.withdrawnAmount).toFixed(2)));
});

commercialBusinessSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('CommercialBusiness', commercialBusinessSchema);
