const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, default: 'Other', trim: true },
  cost: { type: Number, required: true, min: 0 },
  billingCycle: { type: String, enum: ['Weekly', 'Monthly', 'Quarterly', 'Yearly', 'Annual'], default: 'Monthly' },
  monthlyCost: { type: Number, min: 0 },
  renewalDate: { type: String, default: '' },
  status: { type: String, enum: ['Active', 'Paused', 'Cancelled'], default: 'Active' },
  paymentMethod: { type: String, default: '' },
  priority: { type: String, default: 'Medium Priority' },
  notes: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Subscription', subscriptionSchema);
