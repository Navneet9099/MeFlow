import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
});

api.interceptors.request.use(async (config) => {
  // Get mock user from localStorage
  const raw = localStorage.getItem('flowmate_mock_user');
  if (raw) {
    try {
      const user = JSON.parse(raw);
      if (user && user._id) {
        config.headers['x-mock-user-id'] = user._id;
      }
    } catch (e) {
      console.error('Failed to parse mock user from localStorage');
    }
  } else {
    // If not mock, get Firebase token dynamically to avoid circular dependency
    try {
      const { auth } = await import('./firebase');
      if (auth && auth.currentUser) {
        const token = await auth.currentUser.getIdToken();
        if (token) {
          config.headers['Authorization'] = `Bearer ${token}`;
        }
      }
    } catch (e) {
      // Ignore auth loading error on initial load
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg = err.response?.data?.error || 'Request failed';
    console.error('API Error:', msg, err.config?.url);
    return Promise.reject(err);
  }
);

export default api;
