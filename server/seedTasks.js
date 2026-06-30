import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Task from './models/Task.js';

dotenv.config();

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri || mongoUri.includes('<user>')) {
  console.error('❌ MongoDB URI is missing or using placeholders in .env');
  process.exit(1);
}

const mockTasksData = [
  {
    title: 'Set up Project Repository',
    description: 'Initialize Git, configure folder structure, and install base dependencies.',
    priority: 'high',
    status: 'done',
    subtasks: [
      { title: 'Run npm init', timeEstimate: '5 mins', done: true },
      { title: 'Create gitignore', timeEstimate: '5 mins', done: true },
      { title: 'Configure ESLint/Prettier', timeEstimate: '15 mins', done: true }
    ],
    dayOffset: 0, // Today
    hourStart: 9,
    durationHours: 1
  },
  {
    title: 'Design Mongoose Schemas',
    description: 'Map out relationships between User, Task, Organization, and Notification models.',
    priority: 'high',
    status: 'done',
    subtasks: [
      { title: 'Draft schema diagrams', timeEstimate: '30 mins', done: true },
      { title: 'Write mongoose model files', timeEstimate: '45 mins', done: true }
    ],
    dayOffset: 0, // Today
    hourStart: 11,
    durationHours: 2
  },
  {
    title: 'Implement Auth Middleware',
    description: 'Integrate Firebase admin SDK token verification and handle mock authentication path.',
    priority: 'high',
    status: 'done',
    subtasks: [
      { title: 'Write token verify function', timeEstimate: '30 mins', done: true },
      { title: 'Add mock-login route', timeEstimate: '20 mins', done: true }
    ],
    dayOffset: 1, // Tomorrow
    hourStart: 10,
    durationHours: 1.5
  },
  {
    title: 'Integrate Gemini API',
    description: 'Set up Google Gemini 1.5 Flash SDK helper to automate subtask checklist breakdown.',
    priority: 'high',
    status: 'inprogress',
    subtasks: [
      { title: 'Install @google/generative-ai', timeEstimate: '5 mins', done: true },
      { title: 'Write geminiService prompt', timeEstimate: '30 mins', done: false },
      { title: 'Test API locally', timeEstimate: '20 mins', done: false }
    ],
    dayOffset: 1, // Tomorrow
    hourStart: 13,
    durationHours: 2
  },
  {
    title: 'Create Kanban Board Layout',
    description: 'Implement drag-and-drop board frontend with columns for Todo, In Progress, and Done.',
    priority: 'medium',
    status: 'inprogress',
    subtasks: [
      { title: 'Install React dnd package', timeEstimate: '10 mins', done: true },
      { title: 'Build column components', timeEstimate: '1 hr', done: false }
    ],
    dayOffset: 2, // In 2 days
    hourStart: 9,
    durationHours: 3
  },
  {
    title: 'Develop Task Details Modal',
    description: 'Create editable popup displaying description, due date, checklists, and assignees.',
    priority: 'medium',
    status: 'todo',
    subtasks: [
      { title: 'Create layout in React', timeEstimate: '45 mins', done: false },
      { title: 'Hook up API put requests', timeEstimate: '30 mins', done: false }
    ],
    dayOffset: 2, // In 2 days
    hourStart: 14,
    durationHours: 2
  },
  {
    title: 'Add Subtask Checklist API',
    description: 'Expose endpoints to toggle subtask status and modify estimates in-place.',
    priority: 'medium',
    status: 'todo',
    subtasks: [
      { title: 'Write toggle endpoint', timeEstimate: '20 mins', done: false },
      { title: 'Write update check list endpoint', timeEstimate: '30 mins', done: false }
    ],
    dayOffset: 3, // In 3 days
    hourStart: 10,
    durationHours: 1
  },
  {
    title: 'Write Daily Summary Job',
    description: 'Build node-cron worker to compile unfinished task tallies and generate email logs.',
    priority: 'low',
    status: 'todo',
    subtasks: [
      { title: 'Write cron scheduler in reminderJob.js', timeEstimate: '45 mins', done: false }
    ],
    dayOffset: 3, // In 3 days
    hourStart: 13,
    durationHours: 1.5
  },
  {
    title: 'Configure Nodemailer SMTP',
    description: 'Configure mail outbox transporter using Google App Passwords and standard HTML template.',
    priority: 'medium',
    status: 'todo',
    subtasks: [
      { title: 'Create nodemailer utility', timeEstimate: '20 mins', done: false },
      { title: 'Test mail send functionality', timeEstimate: '15 mins', done: false }
    ],
    dayOffset: 3, // In 3 days
    hourStart: 15,
    durationHours: 1
  },
  {
    title: 'Build Threat Level UI',
    description: 'Display visual hazard rings (high/medium/low risk) for tasks past 80% duration to deadline.',
    priority: 'high',
    status: 'todo',
    subtasks: [
      { title: 'Write risk scanner utility', timeEstimate: '30 mins', done: false },
      { title: 'Build React danger tags indicator', timeEstimate: '25 mins', done: false }
    ],
    dayOffset: 4, // In 4 days
    hourStart: 9,
    durationHours: 2
  },
  {
    title: 'Implement Organization Invites',
    description: 'Implement tokenized link creation and joining mechanism for collaborative team workspaces.',
    priority: 'high',
    status: 'todo',
    subtasks: [
      { title: 'Generate random tokens', timeEstimate: '15 mins', done: false },
      { title: 'Add join validation logic', timeEstimate: '30 mins', done: false }
    ],
    dayOffset: 4, // In 4 days
    hourStart: 11,
    durationHours: 2
  },
  {
    title: 'Optimize MongoDB Queries',
    description: 'Analyze performance and add secondary indexes for frequently requested search filters.',
    priority: 'low',
    status: 'todo',
    subtasks: [
      { title: 'Add indexes to Schema definitions', timeEstimate: '15 mins', done: false }
    ],
    dayOffset: 4, // In 4 days
    hourStart: 15,
    durationHours: 1
  },
  {
    title: 'Create Dockerfile & Ignore',
    description: 'Write container builds configurations and add node_modules exclusions for Cloud Run deployment.',
    priority: 'low',
    status: 'todo',
    subtasks: [
      { title: 'Write Dockerfile configuration', timeEstimate: '15 mins', done: false }
    ],
    dayOffset: 5, // In 5 days
    hourStart: 10,
    durationHours: 1
  },
  {
    title: 'Write Unit Tests for Auth',
    description: 'Add tests validating state behavior for both Firebase mode and simulated mock accounts.',
    priority: 'medium',
    status: 'todo',
    subtasks: [
      { title: 'Set up Jest/Vitest', timeEstimate: '30 mins', done: false },
      { title: 'Write mock-login test cases', timeEstimate: '45 mins', done: false }
    ],
    dayOffset: 5, // In 5 days
    hourStart: 12,
    durationHours: 2
  },
  {
    title: 'Conduct End-to-End Testing',
    description: 'Verify login flow, tasks creation, checklist manipulation, and org creation.',
    priority: 'medium',
    status: 'todo',
    subtasks: [
      { title: 'Set up Playwright', timeEstimate: '30 mins', done: false },
      { title: 'Write browser user-flow scripts', timeEstimate: '1 hr', done: false }
    ],
    dayOffset: 5, // In 5 days
    hourStart: 15,
    durationHours: 2.5
  }
];

async function seed() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB!');

    // Check if we have any users
    let user = await User.findOne();
    if (!user) {
      console.log('No user found in the DB. Creating a mock test user...');
      user = new User({
        name: 'Test User',
        email: 'test@example.com',
        firebaseUID: 'mock_test_user_' + Date.now(),
        photoURL: 'https://ui-avatars.com/api/?name=Test+User&background=6366f1&color=fff&size=128',
        orgIds: [],
        createdAt: new Date()
      });
      await user.save();
      console.log(`✅ Created mock test user: ${user.name} (${user.email})`);
    } else {
      console.log(`Found existing user to assign tasks to: ${user.name} (${user.email})`);
    }

    const userId = user._id;

    // Clean up existing tasks for this user to avoid duplicate bloat
    const deletedCount = await Task.deleteMany({ createdBy: userId });
    console.log(`🧹 Cleaned up ${deletedCount.deletedCount} existing tasks for user ${user.name}`);

    const baseDate = new Date();
    // Normalize to start of today
    baseDate.setHours(0, 0, 0, 0);

    const tasksToInsert = mockTasksData.map(task => {
      const taskDate = new Date(baseDate.getTime() + task.dayOffset * 24 * 60 * 60 * 1000);
      
      // Deadline is at 18:00 (6 PM) on the target day
      const deadline = new Date(taskDate);
      deadline.setHours(18, 0, 0, 0);

      // Timeslot booking on the target day
      const startSlot = new Date(taskDate);
      startSlot.setHours(task.hourStart, 0, 0, 0);

      const endSlot = new Date(startSlot.getTime() + task.durationHours * 60 * 60 * 1000);

      return {
        title: task.title,
        description: task.description,
        priority: task.priority,
        status: task.status,
        deadline: deadline,
        assignedTo: userId,
        createdBy: userId,
        orgId: null,
        subtasks: task.subtasks,
        timeSlot: {
          start: startSlot,
          end: endSlot
        },
        createdAt: new Date()
      };
    });

    const inserted = await Task.insertMany(tasksToInsert);
    console.log(`🎉 Successfully seeded ${inserted.length} tasks for user "${user.name}"!`);
    console.log('These tasks are scheduled in the next 5 days with appropriate calendar timeslots.');
    console.log(`Mock user details to log in:`);
    console.log(`- Name: ${user.name}`);
    console.log(`- Email: ${user.email}`);
    
  } catch (error) {
    console.error('❌ Seeding failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Database disconnected.');
  }
}

seed();
