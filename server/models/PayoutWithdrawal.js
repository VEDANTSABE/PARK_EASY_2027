const mongoose = require('mongoose');

const payoutWithdrawalSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ownerRole: { type: String, enum: ['individual_owner', 'commercial_owner'], required: true },
    amount: { type: Number, required: true, min: 1 },
    payoutMethod: { type: String, required: true, trim: true },
    payoutDestination: { type: String, required: true, trim: true },
    referenceId: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'processed', 'rejected'],
      default: 'processed',
    },
    note: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PayoutWithdrawal', payoutWithdrawalSchema);
