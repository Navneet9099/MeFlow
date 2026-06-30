import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import User from '../models/User.js';
import mongoose from 'mongoose';

const router = express.Router();

router.post('/login', verifyFirebaseToken, async (req, res) => {
  try {
    // req.user is already the Mongoose User document resolved/created in verifyFirebaseToken middleware.
    res.json({
      success: true,
      user: req.user
    });
  } catch (error) {
    console.error('Error in /login handler:', error);
    res.status(500).json({ error: 'Failed to complete login registration' });
  }
});

// POST /api/auth/mock-login
router.post('/mock-login', async (req, res) => {
  try {
    const { name, email } = req.body;
    
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    const photoURL = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=6366f1&color=fff&size=128`;

    let user = await User.findOneAndUpdate(
      { email },
      {
        $set: { name, photoURL },
        $setOnInsert: {
          email,
          firebaseUID: 'mock_' + Date.now(),
          orgIds: [],
          createdAt: new Date()
        }
      },
      { upsert: true, new: true, runValidators: false }
    );

    console.log('✅ Mock user logged in:', user.email);
    res.json({ success: true, user });
  } catch (err) {
    console.error('❌ Mock login error:', err);
    res.status(500).json({ 
      error: 'Database error in mock auth', 
      details: err.message,
      hint: 'Check MongoDB connection and IP whitelist'
    });
  }
});

// A route to get the logged-in user profile
router.get('/me', verifyFirebaseToken, async (req, res) => {
  try {
    res.json({ user: req.user });
  } catch (error) {
    res.status(500).json({ error: 'Error fetching profile' });
  }
});

// PUT /api/auth/update - Update profile name and photo
router.put('/update', verifyFirebaseToken, async (req, res) => {
  try {
    const { name, photoURL } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (name) user.name = name;
    if (photoURL !== undefined) user.photoURL = photoURL;
    await user.save();
    res.json({ success: true, user });
  } catch (error) {
    console.error('Error updating user profile:', error);
    res.status(500).json({ error: 'Failed to update user profile' });
  }
});

export default router;
