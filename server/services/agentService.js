import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import {
  rescheduleTask,
  updateTaskPriority,
  reassignTask,
  shiftTimeBlock,
  notifyUser,
  getUserScheduleContext,
  getOrgMemberWorkloads,
} from './agentTools.js';

const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

// Tool definitions Gemini can see and choose to call
const toolDeclarations = [
  {
    name: 'rescheduleTask',
    description: 'Move a task to a new time slot on the calendar to resolve a scheduling conflict or deadline risk',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        taskId: { type: SchemaType.STRING, description: 'The MongoDB ID of the task to reschedule' },
        newStart: { type: SchemaType.STRING, description: 'New start time in ISO 8601 format' },
        newEnd: { type: SchemaType.STRING, description: 'New end time in ISO 8601 format' },
        reason: { type: SchemaType.STRING, description: 'Why the agent is making this change, in plain language' },
      },
      required: ['taskId', 'newStart', 'newEnd', 'reason'],
    },
  },
  {
    name: 'updateTaskPriority',
    description: 'Change a task priority level when its urgency changes relative to other tasks',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        taskId: { type: SchemaType.STRING },
        newPriority: { type: SchemaType.STRING, enum: ['high', 'medium', 'low'] },
        reason: { type: SchemaType.STRING },
      },
      required: ['taskId', 'newPriority', 'reason'],
    },
  },
  {
    name: 'shiftTimeBlock',
    description: 'Push a lower priority task time block forward in minutes to make room for an urgent task',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        taskId: { type: SchemaType.STRING },
        shiftMinutes: { type: SchemaType.NUMBER, description: 'Minutes to shift forward (positive number)' },
        reason: { type: SchemaType.STRING },
      },
      required: ['taskId', 'shiftMinutes', 'reason'],
    },
  },
  {
    name: 'reassignTask',
    description: 'Reassign a task to a different team member who has more bandwidth or relevant experience',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        taskId: { type: SchemaType.STRING },
        newAssigneeId: { type: SchemaType.STRING },
        reason: { type: SchemaType.STRING },
      },
      required: ['taskId', 'newAssigneeId', 'reason'],
    },
  },
  {
    name: 'notifyUser',
    description: 'Send a notification to the user explaining what action the agent took and why',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        userId: { type: SchemaType.STRING },
        message: { type: SchemaType.STRING },
        type: { type: SchemaType.STRING, enum: ['deadline_alert', 'task_assigned', 'daily_summary', 'general'] },
      },
      required: ['userId', 'message', 'type'],
    },
  },
];

const toolImplementations = {
  rescheduleTask,
  updateTaskPriority,
  shiftTimeBlock,
  reassignTask,
  notifyUser,
};

/**
 * THE AUTONOMOUS RESCHEDULING AGENT
 * Triggered when a task is overdue or a new high-priority task is injected.
 * Gemini reasons about the full schedule and DECIDES which tools to call.
 */
export async function runReschedulingAgent(userId, triggerReason) {
  if (!genAI) {
    console.log('âš ï¸  Gemini not configured â€” agent cannot run');
    return { actionsExecuted: [], summary: 'Agent disabled â€” no API key' };
  }

  const schedule = await getUserScheduleContext(userId);
  if (schedule.length === 0) {
    return { actionsExecuted: [], summary: 'No tasks to manage' };
  }

  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    tools: [{ functionDeclarations: toolDeclarations }],
  });

  const prompt = `You are FlowMate's autonomous scheduling agent. You manage a user's
calendar and task priorities WITHOUT asking for permission â€” you take direct action
using the tools available to you.

TRIGGER EVENT: ${triggerReason}

Current date/time: ${new Date().toISOString()}
Working hours: 9 AM to 10 PM

User's current task schedule:
${JSON.stringify(schedule, null, 2)}

Your job:
1. Identify any scheduling conflicts, overdue tasks, or priority mismatches
2. Decide what changes are needed to protect high-priority deadlines
3. CALL THE APPROPRIATE TOOLS to make those changes directly â€” do not just describe what should happen, actually invoke the function calls
4. After making changes, call notifyUser to explain what you did and why, in one clear sentence

User ID for notifications: ${userId}

Take action now. If no changes are needed, simply call notifyUser to confirm everything is on track.`;

  const chat = model.startChat();
  let result = await chat.sendMessage(prompt);

  const actionsExecuted = [];
  let iterations = 0;
  const MAX_ITERATIONS = 6;

  // Agent loop: keep executing tool calls until Gemini stops calling tools
  while (iterations < MAX_ITERATIONS) {
    const response = result.response;
    const functionCalls = response.functionCalls();

    if (!functionCalls || functionCalls.length === 0) break;

    const functionResponses = [];

    for (const call of functionCalls) {
      const { name, args } = call;
      const impl = toolImplementations[name];

      if (!impl) {
        functionResponses.push({
          name,
          response: { error: `Unknown tool: ${name}` },
        });
        continue;
      }

      try {
        const toolResult = await impl(args);
        actionsExecuted.push({ tool: name, args, result: toolResult });
        functionResponses.push({ name, response: toolResult });
      } catch (err) {
        functionResponses.push({ name, response: { error: err.message } });
      }
    }

    result = await chat.sendMessage(
      functionResponses.map(fr => ({
        functionResponse: { name: fr.name, response: fr.response },
      }))
    );

    iterations++;
  }

  const finalText = result.response.text();

  return {
    actionsExecuted,
    summary: finalText || 'Agent completed its review',
    triggerReason,
  };
}

/**
 * THE AI TEAMMATE RECOMMENDER & NEGOTIATOR
 * Evaluates org workloads and autonomously stages a reassignment when
 * a task is at risk and another teammate has more bandwidth.
 */
export async function runTeammateNegotiatorAgent(orgId, atRiskTaskId) {
  if (!genAI) return { actionsExecuted: [], summary: 'Agent disabled â€” no API key' };

  const Task = (await import('../models/Task.js')).default;
  const task = await Task.findById(atRiskTaskId).lean();
  if (!task) return { actionsExecuted: [], summary: 'Task not found' };

  const workloads = await getOrgMemberWorkloads(orgId);

  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    tools: [{ functionDeclarations: toolDeclarations.filter(t =>
      ['reassignTask', 'notifyUser'].includes(t.name)
    ) }],
  });

  const prompt = `You are FlowMate's team workload negotiator agent.

A task is at risk of missing its deadline:
${JSON.stringify(task, null, 2)}

Current team workload data:
${JSON.stringify(workloads, null, 2)}

Your job:
1. Identify the team member with the most open bandwidth (fewest active tasks, fewest overdue)
2. If a better-suited teammate exists (not the current assignee), CALL reassignTask to move this task to them
3. CALL notifyUser to explain the reassignment decision to the original assignee
4. If no reassignment is needed (current assignee is already best suited), call notifyUser to confirm

Take action now using the tools available.`;

  const chat = model.startChat();
  let result = await chat.sendMessage(prompt);

  const actionsExecuted = [];
  let iterations = 0;

  while (iterations < 4) {
    const functionCalls = result.response.functionCalls();
    if (!functionCalls || functionCalls.length === 0) break;

    const functionResponses = [];
    for (const call of functionCalls) {
      const impl = toolImplementations[call.name];
      if (!impl) continue;
      const toolResult = await impl(call.args);
      actionsExecuted.push({ tool: call.name, args: call.args, result: toolResult });
      functionResponses.push({ name: call.name, response: toolResult });
    }

    result = await chat.sendMessage(
      functionResponses.map(fr => ({
        functionResponse: { name: fr.name, response: fr.response },
      }))
    );
    iterations++;
  }

  return {
    actionsExecuted,
    summary: result.response.text() || 'Negotiation complete',
  };
}

