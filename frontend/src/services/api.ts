import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle token refresh on 401 errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await axios.post('/api/auth/refresh', { refreshToken });

        localStorage.setItem('accessToken', data.data.accessToken);
        localStorage.setItem('refreshToken', data.data.refreshToken);

        originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`;
        return api(originalRequest);
      } catch {
        // Clear auth data on refresh failure
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default api;

// ============ Auth API ============
export const authApi = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
  refresh: (token: string) => api.post('/auth/refresh', { refreshToken: token }),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data: any) => api.put('/auth/profile', data),
  logout: () => api.post('/auth/logout'),
};

// ============ Appointments API ============
export const appointmentApi = {
  book: (data: any) => api.post('/appointments', data),
  getPatientAppointments: (params?: any) => api.get('/appointments/patient', { params }),
  getDoctorAppointments: (params?: any) => api.get('/appointments/doctor', { params }),
  cancel: (id: string, reason?: string) => api.put(`/appointments/${id}/cancel`, { reason }),
  reschedule: (id: string, data: any) => api.put(`/appointments/${id}/reschedule`, data),
  complete: (id: string) => api.put(`/appointments/${id}/complete`),
  getSlots: (params: any) => api.get('/appointments/slots', { params }),
  submitSymptoms: (data: any) => api.post('/appointments/symptoms', data),
  getSymptoms: (id: string) => api.get(`/appointments/${id}/symptoms`),
  getAll: (params?: any) => api.get('/admin/appointments', { params }),
};

// ============ Doctor API ============
export const doctorApi = {
  getProfile: () => api.get('/doctors/profile'),
  updateProfile: (data: any) => api.put('/doctors/profile', data),
  getAvailability: () => api.get('/doctors/availability'),
  setAvailability: (data: any) => api.post('/doctors/availability', data),
  getLeaves: () => api.get('/doctors/leaves'),
  applyLeave: (data: any) => api.post('/doctors/leaves', data),
  cancelLeave: (id: string) => api.delete(`/doctors/leaves/${id}`),
  getPatients: (params?: any) => api.get('/doctors/patients', { params }),
  getNotifications: (params?: any) => api.get('/patient/notifications', { params }),
  markNotificationRead: (id: string) => api.put(`/patient/notifications/${id}/read`),
};

// ============ Patient API ============
export const patientApi = {
  getProfile: () => api.get('/patient/profile'),
  updateProfile: (data: any) => api.put('/patient/profile', data),
  getNotifications: (params?: any) => api.get('/patient/notifications', { params }),
  markRead: (id: string) => api.put(`/patient/notifications/${id}/read`),
  markNotificationRead: (id: string) => api.put(`/patient/notifications/${id}/read`),
  markAllRead: () => api.put('/patient/notifications/read-all'),
  getMedications: () => api.get('/patient/medications'),
  getAiSummaries: () => api.get('/patient/ai-summaries'),
  uploadReport: (form: FormData) => api.post('/patient/reports/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getReports: () => api.get('/patient/reports'),
};

// ============ Prescription API ============
export const prescriptionApi = {
  create: (data: any) => api.post('/prescriptions', data),
  get: (id: string) => api.get(`/prescriptions/${id}`),
  generateAiSummary: (appointmentId: string) => api.post(`/prescriptions/${appointmentId}/ai-summary`),
  getAiSummary: (appointmentId: string) => api.get(`/prescriptions/${appointmentId}/ai-summary`),
};

// ============ Admin API ============
export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params?: any) => api.get('/admin/users', { params }),
  getLeaves: (params?: any) => api.get('/admin/leaves', { params }),
  approveLeave: (id: string, status: string) => api.put(`/admin/leaves/${id}`, { status }),
  getReports: (params?: any) => api.get('/admin/reports', { params }),
  getAuditLogs: (params?: any) => api.get('/admin/audit-logs', { params }),
  getSpecializations: () => api.get('/admin/specializations'),
  createSpecialization: (data: any) => api.post('/admin/specializations', data),
  deleteSpecialization: (id: string) => api.delete(`/admin/specializations/${id}`),
  getNotifications: (params?: any) => api.get('/patient/notifications', { params }),
  markNotificationRead: (id: string) => api.put(`/patient/notifications/${id}/read`),
  markAllNotificationsRead: () => api.put('/patient/notifications/read-all'),
};

// ============ Public API ============
export const publicApi = {
  getDoctors: (params?: any) => api.get('/public/doctors', { params }),
  getDoctor: (id: string) => api.get(`/public/doctors/${id}`),
  getSpecializations: () => api.get('/public/specializations'),
  contact: (data: any) => api.post('/public/contact', data),
};
