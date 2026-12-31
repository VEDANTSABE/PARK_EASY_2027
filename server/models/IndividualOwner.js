const mongoose = require('mongoose');

const individualOwnerSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    propertyAddress: { type: String, required: true, trim: true },
    idDocumentType: {
      type: String,
      enum: ['Aadhaar Card', 'PAN Card', 'Driving License', 'Passport', 'Voter ID', 'Property Proof'],
      default: 'Aadhaar Card',
    },
    idDocumentUrl: { type: String, default: '' },
    idDocumentOriginalName: { type: String, default: '' },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, default: '' },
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

individualOwnerSchema.virtual('availableBalance').get(function () {
  return Math.max(0, Number((this.totalEarnings - this.withdrawnAmount).toFixed(2)));
});

individualOwnerSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('IndividualOwner', individualOwnerSchema);
