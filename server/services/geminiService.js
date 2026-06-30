import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = process.env.GEMINI_API_KEY 
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

function parseGeminiJSON(text) {
  const cleaned = text
    .replace(/```json\n?/gi, '')
    .replace(/```\n?/gi, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrayMatch) return JSON.parse(arrayMatch[0]);
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) return JSON.parse(objMatch[0]);
    throw new Error('Cannot parse Gemini response: ' + cleaned.slice(0, 200));
  }
}

export async function generateSubtasks(title, description, deadline) {
  if (!genAI) {
    console.log('âš ï¸  Gemini not configured â€” returning mock subtasks');
    return [
      { title: 'Plan and outline the task', timeEstimate: '30 mins', done: false },
      { title: 'Execute core implementation', timeEstimate: '2 hours', done: false },
      { title: 'Review and test', timeEstimate: '30 mins', done: false },
      { title: 'Final submission/delivery', timeEstimate: '15 mins', done: false },
    ];
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
You are a productivity expert. Generate 4-6 actionable subtasks for this task.

Task: "${title}"
Description: "${description || 'No description'}"
Deadline: "${deadline}"

Return ONLY a valid JSON array, no explanation, no markdown backticks:
[{"title": "subtask title", "timeEstimate": "30 mins", "done": false}]
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return parseGeminiJSON(text);
  } catch (err) {
    console.log('âš ï¸  Gemini generateSubtasks failed â€” returning mock subtasks:', err.message);
    return [
      { title: 'Plan and outline the task', timeEstimate: '30 mins', done: false },
      { title: 'Execute core implementation', timeEstimate: '2 hours', done: false },
      { title: 'Review and test', timeEstimate: '30 mins', done: false },
      { title: 'Final submission/delivery', timeEstimate: '15 mins', done: false },
    ];
  }
}

export async function generateTimeSlots(tasks) {
  if (!genAI) {
    return tasks.map(t => ({
      taskId: t._id,
      start: new Date().toISOString(),
      end: new Date(Date.now() + 3600000).toISOString()
    }));
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
You are a scheduling expert.
Today: ${new Date().toISOString()}
Working hours: 9 AM to 10 PM

Tasks to schedule: ${JSON.stringify(tasks.map(t => ({
  id: t._id,
  title: t.title,
  priority: t.priority,
  deadline: t.deadline,
  status: t.status
})))}

Assign optimal time slots. Return ONLY valid JSON array:
[{"taskId": "...", "start": "2026-06-29T09:00:00.000Z", "end": "2026-06-29T10:30:00.000Z"}]
`;

    const result = await model.generateContent(prompt);
    return parseGeminiJSON(result.response.text());
  } catch (err) {
    console.log('âš ï¸  Gemini generateTimeSlots failed â€” returning mock slots:', err.message);
    return tasks.map((t, idx) => {
      const start = new Date();
      start.setDate(start.getDate() + 1);
      start.setHours(9 + idx * 2, 0, 0, 0);
      const end = new Date(start.getTime() + 1.5 * 60 * 60 * 1000);
      return {
        taskId: t._id,
        start: start.toISOString(),
        end: end.toISOString()
      };
    });
  }
}

export async function analyzeRisk(tasks) {
  if (!genAI) {
    return tasks
      .filter(t => t.status !== 'done')
      .map(t => ({
        taskId: t._id,
        riskLevel: new Date(t.deadline) < new Date(Date.now() + 86400000) ? 'high' : 'medium',
        reason: 'Deadline approaching soon'
      }));
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
Analyze deadline risk for these tasks. Today: ${new Date().toISOString()}

Tasks: ${JSON.stringify(tasks.map(t => ({
  id: t._id,
  title: t.title,
  deadline: t.deadline,
  status: t.status,
  priority: t.priority
})))}

HIGH risk: deadline < 24h AND not done
MEDIUM risk: deadline < 48h AND status is todo

Return ONLY valid JSON array:
[{"taskId": "...", "riskLevel": "high", "reason": "Deadline in 6 hours"}]
`;

    const result = await model.generateContent(prompt);
    return parseGeminiJSON(result.response.text());
  } catch (err) {
    console.log('âš ï¸  Gemini analyzeRisk failed â€” returning mock risks:', err.message);
    const now = Date.now();
    return tasks
      .filter(t => t.status !== 'done')
      .map(t => ({
        taskId: t._id,
        riskLevel: new Date(t.deadline) < new Date(now + 24 * 60 * 60 * 1000) ? 'high' : 'medium',
        reason: 'Deadline is approaching soon.'
      }));
  }
}

export async function generateDailyEmailSummary(userName, tasks) {
  const taskList = tasks.map(t => `- [${t.priority.toUpperCase()}] ${t.title} (Due: ${new Date(t.deadline).toLocaleDateString()})`).join('\n');

  if (!genAI) {
    console.log('âš ï¸  Gemini not configured â€” returning mock daily email summary');
    return {
      subject: `Your FlowMate Daily Sync: Action Required!`,
      body: `Hi ${userName},\n\nHere is your quick summary of incomplete items for today:\n\n${taskList || 'You have no pending tasks! Great job.'}\n\nTomorrow is a new opportunity to excel. We recommend starting with your high priority items first. Plan out 45 minutes of focused time.\n\nKeep growing,\nYour FlowMate Assistant`
    };
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
Write a friendly, motivating end-of-day email for ${userName}.

Incomplete tasks today:
${taskList}

Requirements:
- Tone: supportive, not guilt-tripping
- Length: 3-4 short paragraphs
- End with one actionable suggestion for tomorrow
- Return JSON: { "subject": "...", "body": "..." }
Return ONLY valid JSON, no markdown.
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return parseGeminiJSON(text);
  } catch (error) {
    console.log('âš ï¸  Gemini generateDailyEmailSummary failed â€” returning mock email:', error.message);
    return {
      subject: `Daily Productivity Summary - FlowMate`,
      body: `Hi ${userName},\n\nYou have ${tasks.length} pending task(s) remaining. Make sure to review your schedules and target these tasks tomorrow.\n\nBest of luck,\nFlowMate Team`
    };
  }
}

