import Task from '../models/Task.js';
import { runReschedulingAgent, runTeammateNegotiatorAgent } from './agentService.js';

const recentlyProcessed = new Set();

function markProcessed(key) {
  recentlyProcessed.add(key);
  setTimeout(() => recentlyProcessed.delete(key), 30 * 60 * 1000); // 30 min cooldown
}

/**
 * Called whenever a task is created, updated, or its deadline passes.
 * This is event-driven perception — not a fixed schedule.
 */
export async function onTaskStateChange(task, changeType) {
  const cooldownKey = `${task.createdBy}_${changeType}`;
  if (recentlyProcessed.has(cooldownKey)) return; // avoid spamming the agent

  const now = new Date();
  const isOverdue = new Date(task.deadline) < now && task.status !== 'done';
  const isNewHighPriority = changeType === 'created' && task.priority === 'high';

  if (isOverdue || isNewHighPriority) {
    const triggerReason = isOverdue
      ? `Task "${task.title}" has passed its deadline and is still incomplete`
      : `A new high-priority task "${task.title}" was just added, potentially conflicting with the existing schedule`;

    markProcessed(cooldownKey);

    // Run agent asynchronously — don't block the API response
    runReschedulingAgent(task.createdBy.toString(), triggerReason)
      .then(result => {
        console.log('🤖 Rescheduling Agent ran:', result.summary);
      })
      .catch(err => console.error('Agent error:', err.message));
  }

  // If task is org-assigned and at risk, trigger negotiator
  if (task.orgId && isOverdue) {
    const negotiatorKey = `${task._id}_negotiate`;
    if (!recentlyProcessed.has(negotiatorKey)) {
      markProcessed(negotiatorKey);
      runTeammateNegotiatorAgent(task.orgId.toString(), task._id.toString())
        .then(result => {
          console.log('🤖 Negotiator Agent ran:', result.summary);
        })
        .catch(err => console.error('Negotiator error:', err.message));
    }
  }
}

/**
 * Background perception loop — checks for state changes that happened
 * passively (e.g. a deadline silently passed while no one touched the task).
 */
export function startPerceptionLoop() {
  const CHECK_INTERVAL = 5 * 60 * 1000; // check every 5 minutes

  setInterval(async () => {
    try {
      const now = new Date();
      const overdueTasks = await Task.find({
        deadline: { $lt: now },
        status: { $ne: 'done' },
      }).lean();

      for (const task of overdueTasks) {
        await onTaskStateChange(task, 'overdue_detected');
      }
    } catch (err) {
      console.error('Perception loop error:', err.message);
    }
  }, CHECK_INTERVAL);

  console.log('👁️  Agent perception loop started — watching for state changes every 5 min');
}
