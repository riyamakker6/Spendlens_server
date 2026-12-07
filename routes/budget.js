
router.put('/', auth, async (req, res) => {
  try {
    const budget = Number(req.body.budget);

    if (!Number.isFinite(budget) || budget < 0) {
      return res.status(400).json({
        message: 'Invalid budget amount'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { budget },
      { new: true }
    ).select('budget');

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    res.json({ budget: user.budget });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});
