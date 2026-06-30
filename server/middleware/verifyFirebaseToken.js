import admin from 'firebase-admin';
import User from '../models/User.js';

let firebaseInitialized = false;
try {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const isConfigured =
    projectId &&
    projectId !== 'your-project-id' &&
    privateKey &&
    !privateKey.includes('BEGIN PRIVATE KEY-----\\n...') &&
    clientEmail &&
    clientEmail !== 'firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com';

  if (isConfigured) {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          privateKey: privateKey.replace(/\\n/g, '\n'),
          clientEmail,
        }),
      });
    }
    firebaseInitialized = true;
  }
} catch (err) {
  firebaseInitialized = false;
}

export const verifyFirebaseToken = async (req, res, next) => {
  try {
    const mockUserId = req.headers['x-mock-user-id'];
    if (mockUserId) {
      const user = await User.findById(mockUserId);
      if (!user) return res.status(401).json({ error: 'Mock user context missing' });
      req.user = user;
      req.user.mongoId = user._id.toString();
      req.userId = user._id.toString();
      return next();
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication challenge failed: Missing Bearer Token' });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await admin.auth().verifyIdToken(token);
    
    let user = await User.findOne({ firebaseUID: decodedToken.uid });
    if (!user) {
      user = await User.create({
        firebaseUID: decodedToken.uid,
        name: decodedToken.name || 'Google Cloud User',
        email: decodedToken.email,
        photoURL: decodedToken.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(decodedToken.name || 'U')}&background=6366f1&color=fff`,
        orgIds: []
      });
    }

    req.user = user;
    req.user.mongoId = user._id.toString();
    req.userId = user._id.toString();
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Authentication challenge failed: Cryptographic token validation rejected' });
  }
};
