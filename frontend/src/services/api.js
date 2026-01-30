import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (email, password, fullName, role) => 
    api.post('/auth/register', { email, password, fullName, role }),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return Promise.resolve();
  }
};

// Requests API
export const requestsAPI = {
  submit: (data) => api.post('/requests', data),
  getAll: () => api.get('/requests'),
  getById: (id) => api.get(`/requests/${id}`),
  approve: (id) => api.put(`/requests/${id}/approve`),
  deny: (id, reason) => api.put(`/requests/${id}/deny`, { reason })
};

// Admin API
export const adminAPI = {
  getBudget: () => api.get('/admin/budget'),
  getRequests: () => api.get('/admin/requests'),
  getStats: () => api.get('/admin/stats'),
  getAuditLogs: (limit) => api.get('/admin/audit-logs', { params: { limit } }),
  getRateCards: () => api.get('/admin/rate-cards')
};

export default api;
