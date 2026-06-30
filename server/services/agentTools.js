import Task from '../models/Task.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

// TOOL 1: Reschedule a task to a new time slot
export async function rescheduleTask({ taskId, newStart, newEnd, reason }) {
  const task = await Task.findById(taskId);
  if (!task) return { success: false, error: 'Task not found' };

  const oldSlot = task.timeSlot;
  task.timeSlot = { start: new Date(newStart), end: new Date(newEnd) };
  task.agentLog = task.agentLog || [];
  task.agentLog.push({
    action: 'rescheduled',
    reason,
    previousSlot: oldSlot,
    newSlot: task.timeSlot,
    timestamp: new Date(),
  });
  await task.save();

  return { success: true, taskId, taskTitle: task.title, newStart, newEnd };
}

// TOOL 2: Bump a task's priority up or down
export async function updateTaskPriority({ taskId, newPriority, reason }) {
  const task = await Task.findById(taskId);
  if (!task) return { success: false, error: 'Task not found' };

  const oldPriority = task.priority;
  task.priority = newPriority;
  task.agentLog = task.agentLog || [];
  task.agentLog.push({
    action: 'priority_changed',
    reason,
    from: oldPriority,
    to: newPriority,
    timestamp: new Date(),
  });
  await task.save();

  return { success: true, taskId, taskTitle: task.title, oldPriority, newPriority };
}

// TOOL 3: Reassign a task to a different team member
export async function reassignTask({ taskId, newAssigneeId, reason }) {
  const task = await Task.findById(taskId);
  if (!task) return { success: false, error: 'Task not found' };

  const oldAssignee = task.assignedTo;
  task.assignedTo = newAssigneeId;
  task.agentLog = task.agentLog || [];
  task.agentLog.push({
    action: 'reassigned',
    reason,
    from: oldAssignee,
    to: newAssigneeId,
    timestamp: new Date(),
  });
  await task.save();

  // Notify the new assignee
  await Notification.create({
    userId: newAssigneeId,
    message: `FlowMate Agent assigned you "${task.title}" â€” ${reason}`,
    type: 'task_assigned',
    isRead: false,
    createdAt: new Date(),
  });

  return { success: true, taskId, taskTitle: task.title, newAssigneeId };
}

// TOOL 4: Push back a lower priority task's deadline buffer (time block only, not real deadline)
export async function shiftTimeBlock({ taskId, shiftMinutes, reason }) {
  const task = await Task.findById(taskId);
  if (!task || !task.timeSlot?.start) return { success: false, error: 'No time slot to shift' };

  const newStart = new Date(new Date(task.timeSlot.start).getTime() + shiftMinutes * 60000);
  const newEnd = new Date(new Date(task.timeSlot.end).getTime() + shiftMinutes * 60000);

  task.timeSlot = { start: newStart, end: newEnd };
  task.agentLog = task.agentLog || [];
  task.agentLog.push({
    action: 'time_shifted',
    reason,
    shiftMinutes,
    timestamp: new Date(),
  });
  await task.save();

  return { success: true, taskId, taskTitle: task.title, newStart, newEnd };
}

// TOOL 5: Create a notification to alert the user of agent action
export async function notifyUser({ userId, message, type = 'general' }) {
  const notification = await Notification.create({
    userId, message, type, isRead: false, createdAt: new Date(),
  });
  return { success: true, notificationId: notification._id };
}

// Fetch helper: get full context the agent needs to reason
export async function getUserScheduleContext(userId) {
  const tasks = await Task.find({
    createdBy: userId,
    status: { $ne: 'done' },
  }).lean();

  return tasks.map(t => ({
    id: t._id.toString(),
    title: t.title,
    priority: t.priority,
    status: t.status,
    deadline: t.deadline,
    timeSlot: t.timeSlot,
    assignedTo: t.assignedTo,
  }));
}

export async function getOrgMemberWorkloads(orgId) {
  const tasks = await Task.find({ orgId, status: { $ne: 'done' } }).lean();
  const Organization = (await import('../models/Organization.js')).default;
  const org = await Organization.findById(orgId).populate('members.userId').lean();

  return org.members.map(m => {
    const memberTasks = tasks.filter(t => t.assignedTo?.toString() === m.userId._id.toString());
    const overdue = memberTasks.filter(t => new Date(t.deadline) < new Date()).length;
    return {
      userId: m.userId._id.toString(),
      name: m.userId.name,
      activeTasks: memberTasks.length,
      overdueTasks: overdue,
      completedRecently: 0,
    };
  });
}

