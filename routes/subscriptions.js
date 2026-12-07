const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const auth = require('../middleware/auth');
const Subscription = require('../models/Subscription');

function calculateMonthlyCost(cost, billingCycle) {
  const num = Number(cost) || 0;
  const cycle = String(billingCycle || 'Monthly').toLowerCase();
  switch (cycle) {
    case 'weekly':
      return Math.round(((num * 52) / 12) * 100) / 100;
    case 'quarterly':
      return Math.round((num / 3) * 100) / 100;
    case 'yearly':
    case 'annual':
      return Math.round((num / 12) * 100) / 100;
    default:
      return Math.round(num * 100) / 100;
  }
}

router.get('/', auth, async (req, res) => {
  try {
    const subs = await Subscription.find({ userId: req.userId }).sort({ createdAt: -1 }).lean();
    res.json(subs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const cost = Number(req.body.cost);
    const billingCycle = req.body.billingCycle || 'Monthly';

    if (!name) {
      return res.status(400).json({ message: 'Subscription name is required' });
    }
    if (!Number.isFinite(cost) || cost <= 0) {
      return res.status(400).json({ message: 'Cost must be greater than 0' });
    }

    const monthlyCost =
      req.body.monthlyCost !== undefined && Number.isFinite(Number(req.body.monthlyCost))
        ? Math.round(Number(req.body.monthlyCost) * 100) / 100
        : calculateMonthlyCost(cost, billingCycle);

    const sub = await Subscription.create({
      name,
      category: String(req.body.category || 'Other').trim() || 'Other',
      cost,
      billingCycle,
      monthlyCost,
      renewalDate: req.body.renewalDate || '',
      status: req.body.status || 'Active',
      paymentMethod: req.body.paymentMethod || '',
      priority: req.body.priority || 'Medium Priority',
      notes: req.body.notes || '',
      userId: req.userId,
    });
    res.status(201).json(sub);
  } catch (err) {
    console.error(err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid subscription ID' });
    }
    const sub = await Subscription.findOne({ _id: req.params.id, userId: req.userId }).lean();
    if (!sub) return res.status(404).json({ message: 'Not found' });
    res.json(sub);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid subscription ID' });
    }

    const payload = { ...req.body };
    delete payload.userId;
    delete payload._id;
    delete payload.id;
    delete payload.createdAt;
    delete payload.updatedAt;
    delete payload.__v;

    if (payload.name !== undefined) {
      payload.name = String(payload.name || '').trim();
      if (!payload.name) {
        return res.status(400).json({ message: 'Subscription name cannot be empty' });
      }
    }

    if (payload.category !== undefined) {
      payload.category = String(payload.category || '').trim() || 'Other';
    }

    if (payload.cost !== undefined || payload.billingCycle !== undefined) {
      const existing = await Subscription.findOne({ _id: req.params.id, userId: req.userId }).lean();
      if (!existing) return res.status(404).json({ message: 'Not found' });

      const nextCost = payload.cost !== undefined ? Number(payload.cost) : existing.cost;
      if (!Number.isFinite(nextCost) || nextCost <= 0) {
        return res.status(400).json({ message: 'Cost must be greater than 0' });
      }
      if (payload.cost !== undefined) {
        payload.cost = nextCost;
      }

      const nextCycle = payload.billingCycle || existing.billingCycle;
      if (payload.monthlyCost === undefined || payload.billingCycle !== undefined || payload.cost !== undefined) {
        payload.monthlyCost = calculateMonthlyCost(nextCost, nextCycle);
      }
    }

    const updated = await Subscription.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: payload },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) return res.status(404).json({ message: 'Not found' });
    res.json(updated);
  } catch (err) {
    console.error(err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid subscription ID' });
    }
    const result = await Subscription.deleteOne({ _id: req.params.id, userId: req.userId });
    if (result.deletedCount === 0) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
