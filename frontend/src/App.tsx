import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';

// Layouts
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';

// Public pages
import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import ServicesPage from './pages/public/ServicesPage';
import DoctorsPage from './pages/public/DoctorsPage';
import FAQsPage from './pages/public/FAQsPage';
import ContactPage from './pages/public/ContactPage';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Patient pages
import PatientDashboard from './pages/patient/DashboardPage';
import PatientAppointments from './pages/patient/AppointmentsPage';
import PatientBook from './pages/patient/BookAppointmentPage';
import PatientFindDoctors from './pages/patient/FindDoctorsPage';
import PatientMedicalHistory from './pages/patient/MedicalHistoryPage';
import PatientMedications from './pages/patient/MedicationsPage';
import PatientAiSummaries from './pages/patient/AiSummariesPage';
import PatientNotifications from './pages/patient/NotificationsPage';
import PatientProfile from './pages/patient/ProfilePage';

// Doctor pages
import DoctorDashboard from './pages/doctor/DashboardPage';
import DoctorAppointments from './pages/doctor/AppointmentsPage';
import DoctorPatients from './pages/doctor/PatientsPage';
import DoctorAvailability from './pages/doctor/AvailabilityPage';
import DoctorLeaves from './pages/doctor/LeavesPage';
import DoctorAiSummaries from './pages/doctor/AiSummariesPage';
import DoctorPrescriptions from './pages/doctor/PrescriptionsPage';
import DoctorNotifications from './pages/doctor/NotificationsPage';
import DoctorProfile from './pages/doctor/ProfilePage';

// Admin pages
import AdminDashboard from './pages/admin/DashboardPage';
import AdminUsers from './pages/admin/UsersPage';
import AdminDoctors from './pages/admin/ManageDoctorsPage';
import AdminAppointments from './pages/admin/ManageAppointmentsPage';
import AdminLeaves from './pages/admin/LeavesPage';
import AdminReports from './pages/admin/ReportsPage';
import AdminAuditLogs from './pages/admin/AuditLogsPage';
import AdminSpecializations from './pages/admin/SpecializationsPage';
import AdminNotifications from './pages/admin/NotificationsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      retry: 1,
    },
  },
});

// Protected route wrapper
function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && user && !roles.includes(user.role)) {
    // Redirect to appropriate dashboard
    const redirectMap: Record<string, string> = {
      PATIENT: '/patient/dashboard',
      DOCTOR: '/doctor/dashboard',
      ADMIN: '/admin/dashboard',
    };
    return <Navigate to={redirectMap[user.role] || '/'} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Public routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/doctors" element={<DoctorsPage />} />
              <Route path="/faqs" element={<FAQsPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Patient routes */}
            <Route
              element={
                <ProtectedRoute roles={['PATIENT']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/patient/dashboard" element={<PatientDashboard />} />
              <Route path="/patient/appointments" element={<PatientAppointments />} />
              <Route path="/patient/book" element={<PatientBook />} />
              <Route path="/patient/doctors" element={<PatientFindDoctors />} />
              <Route path="/patient/medical-history" element={<PatientMedicalHistory />} />
              <Route path="/patient/medications" element={<PatientMedications />} />
              <Route path="/patient/ai-summaries" element={<PatientAiSummaries />} />
              <Route path="/patient/notifications" element={<PatientNotifications />} />
              <Route path="/patient/profile" element={<PatientProfile />} />
            </Route>

            {/* Doctor routes */}
            <Route
              element={
                <ProtectedRoute roles={['DOCTOR']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
              <Route path="/doctor/appointments" element={<DoctorAppointments />} />
              <Route path="/doctor/patients" element={<DoctorPatients />} />
              <Route path="/doctor/availability" element={<DoctorAvailability />} />
              <Route path="/doctor/leaves" element={<DoctorLeaves />} />
              <Route path="/doctor/ai-summaries" element={<DoctorAiSummaries />} />
              <Route path="/doctor/prescriptions" element={<DoctorPrescriptions />} />
              <Route path="/doctor/notifications" element={<DoctorNotifications />} />
              <Route path="/doctor/profile" element={<DoctorProfile />} />
            </Route>

            {/* Admin routes */}
            <Route
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/doctors" element={<AdminDoctors />} />
              <Route path="/admin/appointments" element={<AdminAppointments />} />
              <Route path="/admin/leaves" element={<AdminLeaves />} />
              <Route path="/admin/reports" element={<AdminReports />} />
              <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
              <Route path="/admin/specializations" element={<AdminSpecializations />} />
              <Route path="/admin/notifications" element={<AdminNotifications />} />
            </Route>

            {/* Fallback redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
