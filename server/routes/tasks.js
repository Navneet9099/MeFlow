import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import Task from '../models/Task.js';
import { generateSubtasks } from '../services/geminiService.js';
import Notification from '../models/Notification.js';
import Organization from '../models/Organization.js';
import { onTaskStateChange } from '../services/agentWatcher.js';

const router = express.Router();

router.use(verifyFirebaseToken);

// GET /api/tasks - get all tasks for logged-in user (personal + assigned)
router.get('/', async (req, res) => {
  try {
    const mongoId = req.user.mongoId;
    if (!mongoId) {
      return res.status(400).json({ error: 'User is not registered in DB' });
    }

    // Find tasks created by user OR assigned to user
    const tasks = await Task.find({
      $or: [
        { createdBy: mongoId },
        { assignedTo: mongoId }
      ]
    })
    .populate('assignedTo', 'name email photoURL')
    .populate('createdBy', 'name email photoURL')
    .sort({ createdAt: -1 })
    .lean();

    res.json({ success: true, tasks });
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// GET /api/tasks/stats - aggregate dashboard counts for the logged-in user
router.get('/stats', async (req, res) => {
  try {
    const mongoId = req.user.mongoId;
    if (!mongoId) {
      return res.status(400).json({ error: 'User is not registered in DB' });
    }

    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const userScope = { $or: [{ createdBy: mongoId }, { assignedTo: mongoId }] };

    const [total, dueToday, overdue, doneThisWeek] = await Promise.all([
      Task.countDocuments(userScope),
      Task.countDocuments({ ...userScope, deadline: { $gte: todayStart, $lte: todayEnd }, status: { $ne: 'done' } }),
      Task.countDocuments({ ...userScope, deadline: { $lt: todayStart }, status: { $ne: 'done' } }),
      Task.countDocuments({ ...userScope, status: 'done', updatedAt: { $gte: weekAgo } }),
    ]);

    res.json({ success: true, total, dueToday, overdue, doneThisWeek });
  } catch (error) {
    console.error('Error fetching task stats:', error);
    res.status(500).json({ error: 'Failed to fetch task stats' });
  }
});

// POST /api/tasks — Create task
router.post('/', verifyFirebaseToken, async (req, res) => {
  try {
    const { title, description, priority, deadline, orgId, assignedTo } = req.body;

    if (!title || !deadline) {
      return res.status(400).json({ error: 'Title and deadline are required' });
    }

    // Create task first
    const task = new Task({
      title,
      description: description || '',
      priority: priority || 'medium',
      status: 'todo',
      deadline: new Date(deadline),
      assignedTo: assignedTo || null,
      orgId: orgId || null,
      createdBy: req.userId,
      subtasks: [],
      createdAt: new Date()
    });

    await task.save();
    console.log('✅ Task created:', task._id);

    // Fire perception event — agent decides if action is needed
    onTaskStateChange(task, 'created');

    // Try Gemini subtask generation — non-blocking
    try {
      const subtasks = await generateSubtasks(title, description, deadline);
      if (subtasks && subtasks.length > 0) {
        task.subtasks = subtasks;
        await task.save();
        console.log('✅ Subtasks generated:', subtasks.length);
      }
    } catch (geminiErr) {
      console.log('⚠️  Gemini subtask generation failed (non-critical):', geminiErr.message);
      // Task still saved — subtasks just won't be there
    }

    res.status(201).json({ success: true, task });
  } catch (err) {
    console.error('❌ Task creation error:', err);
    res.status(500).json({ error: 'Failed to create task', details: err.message });
  }
});

// PUT /api/tasks/:id - update task
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const mongoId = req.user.mongoId;

    if (!mongoId) {
      return res.status(400).json({ error: 'User is not registered in DB' });
    }

    const task = await Task.findOne({
      _id: id,
      $or: [
        { createdBy: mongoId },
        { assignedTo: mongoId }
      ]
    });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const originalAssignedTo = task.assignedTo;

    // Allowed update fields
    const allowedFields = ['title', 'description', 'priority', 'status', 'deadline', 'assignedTo', 'subtasks', 'timeSlot'];
    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        task[field] = updateData[field];
      }
    });
    task.updatedAt = new Date();

    await task.save();
    onTaskStateChange(task, 'updated');

    // Notify if task assignment changed
    if (updateData.assignedTo && (!originalAssignedTo || originalAssignedTo.toString() !== updateData.assignedTo.toString())) {
      if (updateData.assignedTo.toString() !== mongoId.toString()) {
        await Notification.create({
          userId: updateData.assignedTo,
          message: `Task "${task.title}" has been assigned to you by ${req.user.name || 'a teammate'}.`,
          type: 'task_assigned',
          isRead: false
        });
      }
    }

    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email photoURL')
      .populate('createdBy', 'name email photoURL');

    res.json({ success: true, task: populatedTask });
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// DELETE /api/tasks/:id - delete task
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const mongoId = req.user.mongoId;
    const task = await Task.findOne({
      _id: id,
      $or: [
        { createdBy: mongoId },
        { assignedTo: mongoId }
      ]
    });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    await Task.deleteOne({ _id: id });
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

// GET /api/tasks/org/:orgId - get all tasks for a specific org
router.get('/org/:orgId', async (req, res) => {
  try {
    const { orgId } = req.params;
    const mongoId = req.user.mongoId;
    const org = await Organization.findOne({ _id: orgId, 'members.userId': mongoId }).lean();
    if (!org) {
      return res.status(403).json({ error: 'Unauthorized to view this organization tasks' });
    }

    const tasks = await Task.find({ orgId })
      .populate('assignedTo', 'name email photoURL')
      .populate('createdBy', 'name email photoURL')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, tasks });
  } catch (error) {
    console.error('Error fetching org tasks:', error);
    res.status(500).json({ error: 'Failed to fetch organization tasks' });
  }
});

export default router;
