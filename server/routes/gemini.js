import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import Task from '../models/Task.js';
import { generateTimeSlots, analyzeRisk, generateDailyEmailSummary } from '../services/geminiService.js';
import { sendDailySummaryEmail } from '../services/emailService.js';
import { runReschedulingAgent } from '../services/agentService.js';

const router = express.Router();

router.use(verifyFirebaseToken);

// POST /api/gemini/timeslots - analyze pending tasks -> return suggested time blocks and save to DB
router.post('/timeslots', async (req, res) => {
  try {
    const mongoId = req.user.mongoId;
    if (!mongoId) {
      return res.status(400).json({ error: 'User is not registered in DB' });
    }

    // Fetch all incomplete tasks for user
    const pendingTasks = await Task.find({
      $or: [
        { createdBy: mongoId },
        { assignedTo: mongoId }
      ],
      status: { $ne: 'done' }
    }).lean();

    if (pendingTasks.length === 0) {
      return res.json({ success: true, message: 'No pending tasks to schedule', slots: [] });
    }

    console.log(`AI Time Blocking requested for ${pendingTasks.length} tasks`);
    const timeSlots = await generateTimeSlots(pendingTasks);
    const allowedTaskIds = new Set(pendingTasks.map(task => task._id.toString()));

    // Save generated timeSlots back to tasks in database
    const updatePromises = timeSlots.map(async (slot) => {
      const taskId = slot.taskId?.toString();
      if (!taskId || !allowedTaskIds.has(taskId)) return null;
      return Task.findOneAndUpdate({
        _id: taskId,
        $or: [
          { createdBy: mongoId },
          { assignedTo: mongoId }
        ]
      }, {
        $set: {
          'timeSlot.start': new Date(slot.start),
          'timeSlot.end': new Date(slot.end)
        }
      }, { new: true });
    });

    await Promise.all(updatePromises);

    res.json({
      success: true,
      message: `AI has scheduled your week! ${timeSlots.length} tasks blocked.`,
      slots: timeSlots
    });
  } catch (error) {
    console.error('Error generating AI timeslots:', error);
    res.status(500).json({ error: error.message || 'Failed to generate AI time blocks' });
  }
});

// POST /api/gemini/riskanalysis - flag tasks at risk of being missed
router.post('/riskanalysis', async (req, res) => {
  try {
    const mongoId = req.user.mongoId;
    if (!mongoId) {
      return res.status(400).json({ error: 'User is not registered in DB' });
    }

    // Fetch all incomplete tasks
    const tasks = await Task.find({
      $or: [
        { createdBy: mongoId },
        { assignedTo: mongoId }
      ],
      status: { $ne: 'done' }
    }).lean();

    if (tasks.length === 0) {
      return res.json({ success: true, riskTasks: [] });
    }

    console.log(`AI Risk Scanner triggered for ${tasks.length} tasks`);
    const riskResults = await analyzeRisk(tasks);

    // Merge task details with risk level response
    const enrichedRisks = riskResults.map(risk => {
      const matchedTask = tasks.find(t => t._id.toString() === risk.taskId?.toString());
      if (!matchedTask) return null;
      return {
        ...risk,
        taskTitle: matchedTask.title,
        deadline: matchedTask.deadline,
        priority: matchedTask.priority,
        status: matchedTask.status
      };
    }).filter(r => r !== null);

    res.json({ success: true, riskTasks: enrichedRisks });
  } catch (error) {
    console.error('Error in AI risk analysis:', error);
    res.status(500).json({ error: 'Failed to complete risk scan' });
  }
});

// POST /api/gemini/email-summary - manually trigger a daily progress summary email
router.post('/email-summary', async (req, res) => {
  try {
    const mongoId = req.user.mongoId;
    const email = req.user.email;
    const name = req.user.name || 'User';

    if (!mongoId || !email) {
      return res.status(400).json({ error: 'User profiles details missing' });
    }

    // Fetch all incomplete tasks
    const incompleteTasks = await Task.find({
      $or: [
        { createdBy: mongoId },
        { assignedTo: mongoId }
      ],
      status: { $ne: 'done' }
    }).lean();

    console.log(`Manual AI email summary requested for: ${email}`);
    const summary = await generateDailyEmailSummary(name, incompleteTasks);

    await sendDailySummaryEmail(email, name, summary.subject, summary.body);

    res.json({ success: true, message: `Daily summary email dispatched to ${email}`, summary });
  } catch (error) {
    console.error('Error sending manual email summary:', error);
    res.status(500).json({ error: 'Failed to compile daily email summary' });
  }
});

// POST /api/gemini/run-agent — manual trigger for demo purposes
router.post('/run-agent', async (req, res) => {
  try {
    const result = await runReschedulingAgent(
      req.userId,
      'Manual trigger — user requested agent review of their schedule'
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Agent run failed', details: err.message });
  }
});

export default router;
