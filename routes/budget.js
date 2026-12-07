const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const CategoryBudget = require('../models/CategoryBudget');

// Overall monthly budget (preserves existing GET/PUT /api/budget contract)
router.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('budget').lean();
    res.json({ budget: user?.budget || 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/', auth, async (req, res) => {
  try {
    const budget = Number(req.body.budget);
    if (!Number.isFinite(budget) || budget < 0) {
      return res.status(400).json({ message: 'Budget must be a valid non-negative number' });
    }
    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: { budget } },
      { new: true, fields: 'budget' }
    ).lean();
    res.json({ budget: user?.budget || 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Category-wise budgets
router.get('/categories', auth, async (req, res) => {
  try {
    const month = String(req.query.month || 'default').trim();
    const budgets = await CategoryBudget.find({
      userId: req.userId,
      month: { $in: [month, 'default'] },
    }).sort({ category: 1 }).lean();

    // If both month-specific and default exist for a category, prefer month-specific
    const map = new Map();
    budgets.forEach((b) => {
      if (!map.has(b.category) || b.month === month) {
        map.set(b.category, b);
      }
    });

    res.json(Array.from(map.values()));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/categories', auth, async (req, res) => {
  try {
    const category = String(req.body.category || '').trim();
    const limit = Number(req.body.limit);
    const month = String(req.body.month || 'default').trim();

    if (!category) {
      return res.status(400).json({ message: 'Category is required' });
    }
    if (!Number.isFinite(limit) || limit < 0) {
      return res.status(400).json({ message: 'Budget limit must be a non-negative number' });
    }

    const updated = await CategoryBudget.findOneAndUpdate(
      { userId: req.userId, category, month },
      { $set: { limit } },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/categories/:id', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid budget ID' });
    }
    const result = await CategoryBudget.deleteOne({ _id: req.params.id, userId: req.userId });
    if (result.deletedCount === 0) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Category budget deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
