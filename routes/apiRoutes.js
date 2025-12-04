const express = require('express');
const User = require('../models/User');
const router = express.Router();

const requireAuth = (req, res, next) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
};

router.use(requireAuth);

router.get('/users/me', async (req, res) => {
  try {
    const user = await User.findById(req.session.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({
      username: user.username,
      location: user.location,
      friends: user.friends
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/users/location', async (req, res) => {
  try {
    const { lat, lng } = req.body;

    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);

    if (isNaN(latNum) || isNaN(lngNum)) {
      return res.status(400).json({ error: 'Invalid coordinates' });
    }

    if (latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) {
      return res.status(400).json({ error: 'Coordinates out of range' });
    }

    const user = await User.findById(req.session.userId);
    user.location = { lat: latNum, lng: lngNum };
    await user.save();

    res.json({ message: 'Location updated', location: user.location });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// FRIENDS LIST – symmetric (shows users you added OR who added you)
router.get('/friends', async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Show:
    // 1) Users whose usernames are in user.friends (you added them)
    // 2) Users whose "friends" array contains your username (they added you)
    const friendsData = await User.find(
      {
        $or: [
          { username: { $in: user.friends } },
          { friends: user.username }
        ]
      },
      'username location'
    );

    res.json(friendsData);
  } catch (error) {
    console.error('Get friends error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// MUTUAL ADD FRIEND
router.post('/friends', async (req, res) => {
  try {
    const { friendUsername } = req.body;

    if (!friendUsername) {
      return res.status(400).json({ error: 'Friend username is required' });
    }

    const user = await User.findById(req.session.userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.username === friendUsername) {
      return res.status(400).json({ error: 'Cannot add yourself as a friend' });
    }

    const friend = await User.findOne({ username: friendUsername });

    if (!friend) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Use $addToSet to avoid duplicates
    await User.updateOne(
      { _id: user._id },
      { $addToSet: { friends: friend.username } }
    );

    await User.updateOne(
      { _id: friend._id },
      { $addToSet: { friends: user.username } }
    );

    const updatedUser = await User.findById(user._id);

    res.json({
      message: 'Friendship created (mutual)',
      friends: updatedUser.friends
    });
  } catch (error) {
    console.error('Add friend error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// MUTUAL REMOVE FRIEND
router.delete('/friends/:friendUsername', async (req, res) => {
  try {
    const { friendUsername } = req.params;

    const user = await User.findById(req.session.userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const friend = await User.findOne({ username: friendUsername });

    if (!friend) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if friend is actually in the user's list
    if (!user.friends.includes(friend.username)) {
      return res.status(404).json({ error: 'Friend not found in your list' });
    }

    // Remove from current user's list
    await User.updateOne(
      { _id: user._id },
      { $pull: { friends: friend.username } }
    );

    // Remove from friend's list
    await User.updateOne(
      { _id: friend._id },
      { $pull: { friends: user.username } }
    );

    const updatedUser = await User.findById(user._id);

    res.json({
      message: 'Friend removed from both users',
      friends: updatedUser.friends
    });
  } catch (error) {
    console.error('Remove friend error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

router.post('/trip/plan', async (req, res) => {
  try {
    const { friendUsernames } = req.body;

    if (!Array.isArray(friendUsernames)) {
      return res.status(400).json({ error: 'friendUsernames must be an array' });
    }

    const currentUser = await User.findById(req.session.userId);

    if (!currentUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const allUsernames = [currentUser.username, ...friendUsernames];
    const uniqueUsernames = [...new Set(allUsernames)];

    const users = await User.find({ username: { $in: uniqueUsernames } });

    if (users.length !== uniqueUsernames.length) {
      return res.status(404).json({ error: 'Some users not found' });
    }

    // Safer location check: handle undefined location too
    const usersWithoutLocation = users.filter(
      u => !u.location || u.location.lat == null || u.location.lng == null
    );

    if (usersWithoutLocation.length > 0) {
      const missingUsernames = usersWithoutLocation.map(u => u.username);
      return res.status(400).json({
        error: 'Some users have not set their location',
        missingLocation: missingUsernames
      });
    }

    const totalLat = users.reduce((sum, u) => sum + u.location.lat, 0);
    const totalLng = users.reduce((sum, u) => sum + u.location.lng, 0);
    const meetingLat = totalLat / users.length;
    const meetingLng = totalLng / users.length;

    const participants = users.map(u => {
      const distance = haversineDistance(
        u.location.lat,
        u.location.lng,
        meetingLat,
        meetingLng
      );
      return {
        username: u.username,
        lat: u.location.lat,
        lng: u.location.lng,
        distanceFromMeetingPointKm: Math.round(distance * 100) / 100
      };
    });

    res.json({
      meetingPoint: { lat: meetingLat, lng: meetingLng },
      participants
    });
  } catch (error) {
    console.error('Plan trip error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
