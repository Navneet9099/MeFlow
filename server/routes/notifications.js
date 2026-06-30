import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import Notification from '../models/Notification.js';

const router = express.Router();

router.use(verifyFirebaseToken);

// GET /api/notifications - get all notifications for user (sorted by newest)
router.get('/', async (req, res) => {
  try {
    const mongoId = req.user.mongoId;
    if (!mongoId) {
      return res.status(400).json({ error: 'User is not registered in DB' });
    }

    const notifications = await Notification.find({ userId: mongoId })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    res.json({ success: true, notifications });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// PUT /api/notifications/read-all - mark all as read
router.put('/read-all', async (req, res) => {
  try {
    const mongoId = req.user.mongoId;
    if (!mongoId) {
      return res.status(400).json({ error: 'User is not registered in DB' });
    }

    await Notification.updateMany(
      { userId: mongoId, isRead: false },
      { $set: { isRead: true } }
    );

    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Error updating all notifications:', error);
    res.status(500).json({ error: 'Failed to update notifications' });
  }
});

// PUT /api/notifications/:id/read - mark single notification as read
router.put('/:id/read', async (req, res) => {
  try {
    const { id } = req.params;
    const mongoId = req.user.mongoId;

    const notification = await Notification.findOne({ _id: id, userId: mongoId });
    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    notification.isRead = true;
    await notification.save();

    res.json({ success: true, notification });
  } catch (error) {
    console.error('Error updating notification:', error);
    res.status(500).json({ error: 'Failed to update notification' });
  }
});

// POST /api/notifications - create test notification (dev helper)
router.post('/', async (req, res) => {
  try {
    const mongoId = req.user.mongoId;
    const { message, type } = req.body;
    
    if (!mongoId) {
      return res.status(400).json({ error: 'User is not registered in DB' });
    }

    const notification = new Notification({
      userId: mongoId,
      message: message || 'Test notification message',
      type: type || 'general',
      isRead: false,
      createdAt: new Date()
    });

    await notification.save();
    res.status(201).json({ success: true, notification });
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({ error: 'Failed to create notification' });
  }
});

export default router;
