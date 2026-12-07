
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },

  budget: {
    type: Number,
    default: 0
  },

  categoryBudgets: {
    type: [
      {
        category: { type: String, required: true },
        amount: { type: Number, required: true },
        month: { type: String, default: 'default' }
      }
    ],
    default: []
  }

}, { timestamps: true });

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);
