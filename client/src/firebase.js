import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import axios from 'axios';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const isFirebaseConfigured = 
  firebaseConfig.apiKey && 
  firebaseConfig.apiKey !== 'your-firebase-api-key' &&
  firebaseConfig.apiKey !== '';

let app = null;
let authInstance = null;
let googleProviderInstance = null;

if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    authInstance = getAuth(app);
    googleProviderInstance = new GoogleAuthProvider();
    console.log('Firebase Client SDK initialized successfully');
  } catch (error) {
    console.error('Failed to initialize Firebase Client SDK:', error);
  }
} else {
  console.warn('Firebase config environment variables are missing. App is running in Mock Auth Mode.');
}

// Custom mock auth structure
const mockAuth = {
  currentUser: null,
  _listeners: [],
  onAuthStateChanged(callback) {
    this._listeners.push(callback);
    // Check localStorage for session
    const savedUser = localStorage.getItem('flowmate_mock_user');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        this.currentUser = {
          ...parsed,
          getIdToken: async () => parsed.uid
        };
      } catch {
        this.currentUser = null;
      }
    } else {
      this.currentUser = null;
    }
    
    callback(this.currentUser);
    
    // Return unsubscribe function
    return () => {
      this._listeners = this._listeners.filter(l => l !== callback);
    };
  },
  async signOut() {
    localStorage.removeItem('flowmate_mock_user');
    this.currentUser = null;
    this._listeners.forEach(callback => callback(null));
    return Promise.resolve();
  }
};

// Exported Auth & Provider
export const auth = isFirebaseConfigured ? authInstance : mockAuth;
export const googleProvider = googleProviderInstance;

// Helper to trigger Google Sign-in or Mock login
export const signInWithGoogle = async () => {
  if (isFirebaseConfigured && authInstance && googleProviderInstance) {
    return signInWithPopup(authInstance, googleProviderInstance);
  } else {
    const username = prompt("Enter a mock name to login without Firebase:", "Navneet");
    if (!username || username.trim() === '') {
      throw new Error("Login cancelled or username invalid");
    }
    const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, '-');
    const mockUser = {
      uid: `mock-${cleanUsername}`,
      email: `${cleanUsername}@example.com`,
      displayName: username.trim(),
      photoURL: 'https://lh3.googleusercontent.com/a/default-user',
    };
    
    localStorage.setItem('flowmate_mock_user', JSON.stringify(mockUser));
    
    const formattedUser = {
      ...mockUser,
      getIdToken: async () => mockUser.uid
    };
    
    mockAuth.currentUser = formattedUser;
    mockAuth._listeners.forEach(callback => callback(formattedUser));
    
    return { user: formattedUser };
  }
};

import api from './api';

export default api;
