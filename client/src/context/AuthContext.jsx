import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, signInWithGoogle as fbSignInWithGoogle } from '../firebase';
import api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUserInstance) => {
      setLoading(true);
      if (firebaseUserInstance) {
        setFirebaseUser(firebaseUserInstance);
        if (firebaseUserInstance.uid && !firebaseUserInstance.uid.startsWith('mock-')) {
          try {
            const token = await firebaseUserInstance.getIdToken();
            const res = await api.post('/api/auth/login', {}, {
              headers: { Authorization: `Bearer ${token}` }
            });
            setUser(res.data.user);
          } catch (e) {
            console.error('Failed to sync Firebase user with DB:', e);
            setUser(null);
          }
        } else {
          const savedUser = localStorage.getItem('flowmate_mock_user');
          if (savedUser) {
            try {
              const parsed = JSON.parse(savedUser);
              if (parsed && parsed._id) {
                setUser(parsed);
              } else {
                const res = await api.post('/api/auth/mock-login', {
                  name: firebaseUserInstance.displayName,
                  email: firebaseUserInstance.email
                });
                localStorage.setItem('flowmate_mock_user', JSON.stringify(res.data.user));
                setUser(res.data.user);
              }
            } catch (e) {
              setUser(null);
            }
          } else {
            setUser(null);
          }
        }
      } else {
        setFirebaseUser(null);
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const login = async () => {
    setLoading(true);
    try {
      const result = await fbSignInWithGoogle();
      return result.user;
    } catch (error) {
      console.error('Login trigger error:', error);
      setLoading(false);
      throw error;
    }
  };

  const mockLogin = async (name, email) => {
    const res = await api.post('/api/auth/mock-login', { name, email });
    const user = res.data.user;
    localStorage.setItem('flowmate_mock_user', JSON.stringify(user));
    setUser(user);
    return user;
  };

  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleTheme = () => {
    setDarkMode(prev => !prev);
  };

  const logout = async () => {
    localStorage.removeItem('flowmate_mock_user');
    await auth.signOut();
    setUser(null);
  };

  const value = {
    user,
    firebaseUser,
    loading,
    login,
    mockLogin,
    logout,
    darkMode,
    toggleTheme,
    refreshUser: async () => {
      try {
        const res = await api.get('/api/auth/me');
        setUser(res.data.user);
      } catch (e) {
        console.error('Failed to refresh user profile:', e);
      }
    }
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
export default AuthContext;
