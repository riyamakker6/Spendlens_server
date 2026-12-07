const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  budget: { type: Number, default: 0, min: 0 },
  monthlyIncomeTarget: { type: Number, default: 0, min: 0 },
  currency: { type: String, default: 'INR' },
  theme: { type: String, default: 'light' },
  avatar: { type: String, default: '' },
}, { timestamps: true });

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);
