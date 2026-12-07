
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');

// Get overall budget
router.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('budget');
    res.json({ budget: user?.budget || 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update overall budget
router.put('/', auth, async (req, res) => {
  try {
    const { budget } = req.body;

    if (typeof budget !== 'number' || budget < 0) {
      return res.status(400).json({ message: 'Invalid budget amount' });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { budget },
      { new: true }
    ).select('budget');

    res.json({ budget: user?.budget || 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get category budgets
router.get('/categories', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('categoryBudgets');

    const month = req.query.month || 'default';

    const categories = (user?.categoryBudgets || []).filter(
      item => item.month === month
    );

    res.json({ categories });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add or update category budget
router.put('/categories', auth, async (req, res) => {
  try {
    const { category, amount, month = 'default' } = req.body;

    if (
      !category ||
      typeof amount !== 'number' ||
      amount < 0
    ) {
      return res.status(400).json({ message: 'Invalid category or amount' });
    }

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const existingCategory = user.categoryBudgets.find(
      item =>
        item.category.toLowerCase() === category.toLowerCase() &&
        item.month === month
    );

    if (existingCategory) {
      existingCategory.amount = amount;
    } else {
      user.categoryBudgets.push({
        category,
        amount,
        month
      });
    }

    await user.save();

    res.json({
      message: 'Category budget saved successfully',
      categories: user.categoryBudgets.filter(item => item.month === month)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete category budget
router.delete('/categories/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const category = user.categoryBudgets.id(req.params.id);

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    category.deleteOne();

    await user.save();

    res.json({
      message: 'Category budget deleted successfully',
      categories: user.categoryBudgets
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
