import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import admin from 'firebase-admin';
import dns from 'dns';

if (typeof dns.setDefaultResultOrder === 'function') {
  dns.setDefaultResultOrder('ipv4first');
}

// Import routes
import authRoutes from './routes/auth.js';
import taskRoutes from './routes/tasks.js';
import orgRoutes from './routes/orgs.js';
import geminiRoutes from './routes/gemini.js';
import notificationRoutes from './routes/notifications.js';

// Import cron jobs
import { startCronJobs } from './jobs/reminderJob.js';
import { startPerceptionLoop } from './services/agentWatcher.js';

dotenv.config();

let firebaseInitialized = false;

try {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

  const isConfigured = 
    projectId && projectId !== 'your-project-id' &&
    privateKey && !privateKey.includes('BEGIN PRIVATE KEY-----\n...') &&
    clientEmail && clientEmail !== 'firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com';

  if (isConfigured) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        privateKey: privateKey.replace(/\\n/g, '\n'),
        clientEmail,
      }),
    });
    firebaseInitialized = true;
    console.log('✅ Firebase Admin initialized');
  } else {
    console.log('⚠️  Firebase not configured — mock mode active');
  }
} catch (err) {
  console.log('⚠️  Firebase init skipped:', err.message);
}

export { firebaseInitialized };

const app = express();
const PORT = process.env.PORT || 8080;
const CLIENT_ORIGIN = process.env.CLIENT_URL || 'http://localhost:5173';

// Middleware
app.use(express.json());
app.use(cors({
  origin: CLIENT_ORIGIN,
  credentials: true
}));

// Connect to MongoDB
const mongoUri = process.env.MONGODB_URI;
if (mongoUri && !mongoUri.includes('<user>')) {
  mongoose.connect(mongoUri)
    .then(() => {
      console.log('✅ MongoDB connected');
      startCronJobs();
      startPerceptionLoop();
    })
    .catch((err) => {
      console.log('❌ MongoDB error:', err.message);
    });
} else {
  console.log('❌ MongoDB error: Connection string is missing or using default placeholder.');
}

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/orgs', orgRoutes);
app.use('/api/gemini', geminiRoutes);
app.use('/api/notifications', notificationRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    mongo: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    gemini: process.env.GEMINI_API_KEY ? 'configured' : 'not configured',
    firebase: firebaseInitialized ? 'configured' : 'mock mode',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    mongo: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    gemini: process.env.GEMINI_API_KEY ? 'configured' : 'not configured',
    firebase: firebaseInitialized ? 'configured' : 'mock mode',
    timestamp: new Date().toISOString()
  });
});

// Serve frontend in production
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api') || req.path === '/health') {
      return res.status(404).json({ error: 'Route not found' });
    }
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
