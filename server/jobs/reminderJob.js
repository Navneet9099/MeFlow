import cron from 'node-cron';
import User from '../models/User.js';
import Task from '../models/Task.js';
import Notification from '../models/Notification.js';
import { generateDailyEmailSummary } from '../services/geminiService.js';
import { sendDailySummaryEmail, sendDeadlineAlertEmail } from '../services/emailService.js';

/**
 * Compile and dispatch daily summaries to all users
 */
const runDailySummaries = async () => {
  try {
    console.log('[CRON] Running daily summaries task...');
    const users = await User.find({}).lean();
    
    for (const user of users) {
      // Find all tasks created by or assigned to user that are incomplete
      const incompleteTasks = await Task.find({
        $or: [
          { createdBy: user._id },
          { assignedTo: user._id }
        ],
        status: { $ne: 'done' }
      }).lean();

      console.log(`[CRON] Generating daily summary for ${user.email} with ${incompleteTasks.length} pending tasks`);
      const summary = await generateDailyEmailSummary(user.name, incompleteTasks);
      
      // Dispatch email
      await sendDailySummaryEmail(user.email, user.name, summary.subject, summary.body);

      // Create in-app alert
      await Notification.create({
        userId: user._id,
        message: `AI Daily Summary sent to your inbox: "${summary.subject}"`,
        type: 'daily_summary',
        isRead: false
      });
    }
    console.log('[CRON] Daily summaries dispatched successfully');
  } catch (err) {
    console.error('[CRON] Error during daily summaries run:', err.message);
  }
};

/**
 * Hourly deadline risk monitor (alerts user for tasks due within 24 hours)
 */
const checkUpcomingDeadlines = async () => {
  try {
    console.log('[CRON] Running hourly deadline scanner...');
    const now = new Date();
    const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Find incomplete tasks due within 24 hours
    const urgentTasks = await Task.find({
      status: { $ne: 'done' },
      deadline: { $gt: now, $lte: next24Hours }
    }).populate('assignedTo createdBy');

    console.log(`[CRON] Found ${urgentTasks.length} urgent tasks due in the next 24 hours`);

    for (const task of urgentTasks) {
      // Notify assignee if set; otherwise notify the task creator
      const targetUser = task.assignedTo || task.createdBy;
      if (!targetUser) continue;

      const targetUserId = targetUser._id;
      const targetEmail = targetUser.email;
      const targetName = targetUser.name || 'User';

      // Check if we already sent a deadline alert for this task to the user today
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      const alreadyAlertedToday = await Notification.findOne({
        userId: targetUserId,
        type: 'deadline_alert',
        message: { $regex: task.title, $options: 'i' },
        createdAt: { $gt: startOfToday }
      });

      if (!alreadyAlertedToday) {
        const hoursRemaining = Math.max(1, Math.round((new Date(task.deadline) - new Date()) / (1000 * 60 * 60)));
        console.log(`[CRON] Alerting ${targetEmail} about urgent task "${task.title}"`);

        // Send Email
        await sendDeadlineAlertEmail(targetEmail, task.title, hoursRemaining);

        // Save in-app notification
        await Notification.create({
          userId: targetUserId,
          message: `🚨 URGENT: "${task.title}" is due in ${hoursRemaining} hours! Complete it now.`,
          type: 'deadline_alert',
          isRead: false
        });
      }
    }
  } catch (err) {
    console.error('[CRON] Error checking upcoming deadlines:', err.message);
  }
};

export const startCronJobs = () => {
  // 1. Daily Summary Email at 8:00 PM every day
  cron.schedule('0 20 * * *', runDailySummaries);
  
  // 2. Deadline alert every hour
  cron.schedule('0 * * * *', checkUpcomingDeadlines);

  console.log('Cron Job scheduler registered: Daily Summary [20:00] & Hourly Deadline checks');

  // Trigger on startup in development mode to confirm connection logs
  if (process.env.NODE_ENV !== 'production') {
    console.log('[CRON] Triggering initial startup task checks (dev check only)...');
    checkUpcomingDeadlines();
  }
};
