const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Subscription = require('../models/Subscription');

function parseRenewalDate(value) {
  const str = String(value || '').trim();
  if (!str) return null;
  const isoDateMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const date = isoDateMatch
    ? new Date(Number(isoDateMatch[1]), Number(isoDateMatch[2]) - 1, Number(isoDateMatch[3]))
    : new Date(str);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
}

router.get('/renewals', auth, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const subscriptions = await Subscription.find({
      userId: req.userId,
      status: 'Active',
      renewalDate: { $exists: true, $ne: '' }
    }).lean();

    const upcoming = subscriptions
      .map((subscription) => {
        const renewalDate = parseRenewalDate(subscription.renewalDate);
        if (!renewalDate) return null;

        const diff = Math.round(
          (renewalDate - today) / (1000 * 60 * 60 * 24)
        );

        return {
          ...subscription,
          daysUntil: diff
        };
      })
      .filter(
        (subscription) =>
          subscription &&
          subscription.daysUntil >= 0 &&
          subscription.daysUntil <= 30
      )
      .sort((a, b) => a.daysUntil - b.daysUntil)
      .map((subscription) => ({
        id: subscription._id,
        name: subscription.name,
        category: subscription.category,
        renewalDate: subscription.renewalDate,
        cost: subscription.cost,
        billingCycle: subscription.billingCycle,
        monthlyCost: subscription.monthlyCost,
        daysUntil: subscription.daysUntil,
        status:
          subscription.daysUntil === 0
            ? 'today'
            : subscription.daysUntil <= 3
              ? 'due soon'
              : 'upcoming'
      }));

    res.json(upcoming);
  } catch (error) {
    console.error('Renewal reminder error:', error);

    res.status(500).json({
      message: 'Server error'
    });
  }
});

module.exports = router;
