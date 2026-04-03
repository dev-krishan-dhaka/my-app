const express = require('express');
const router = express.Router();
const Profile = require('../models/Profile');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

// POST /api/profile - Create or update profile
router.post('/', protect, async (req, res) => {
  try {
    const { dob, fatherName, motherName, phone, address, favFood, bio } = req.body;
    const userId = req.user.id;

    let profile = await Profile.findOne({ where: { userId } });

    if (profile) {
      // Update existing profile
      await profile.update({
        dob,
        fatherName,
        motherName,
        phone,
        address,
        favFood,
        bio
      });
    } else {
      // Create new profile
      profile = await Profile.create({
        userId,
        dob,
        fatherName,
        motherName,
        phone,
        address,
        favFood,
        bio
      });
    }

    res.json({
      message: 'Profile saved successfully',
      profile
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/profile/:userId - Get profile by userId
router.get('/:userId', protect, async (req, res) => {
  try {
    const profile = await Profile.findOne({
      where: { userId: req.params.userId },
      include: [{ model: User, as: 'user', attributes: { exclude: ['password'] } }]
    });

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    res.json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
