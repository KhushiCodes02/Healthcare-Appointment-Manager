import { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Calendar, Users, UserCircle, Stethoscope,
  FileText, Bell, Settings, LogOut, Menu, X, Activity,
  Pill, ClipboardList, Clock, BarChart3, Shield,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';

// Navigation items for each role
const patientNavItems = [
  { to: '/patient/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/patient/appointments', icon: Calendar, label: 'My Appointments' },
  { to: '/patient/book', icon: ClipboardList, label: 'Book Appointment' },
  { to: '/patient/doctors', icon: Stethoscope, label: 'Find Doctors' },
  { to: '/patient/medical-history', icon: FileText, label: 'Medical History' },
  { to: '/patient/medications', icon: Pill, label: 'Medications' },
  { to: '/patient/ai-summaries', icon: Activity, label: 'AI Summaries' },
  { to: '/patient/notifications', icon: Bell, label: 'Notifications' },
  { to: '/patient/profile', icon: Settings, label: 'Settings' },
];

const doctorNavItems = [
  { to: '/doctor/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/doctor/appointments', icon: Calendar, label: 'Appointments' },
  { to: '/doctor/patients', icon: Users, label: 'My Patients' },
  { to: '/doctor/availability', icon: Clock, label: 'Availability' },
  { to: '/doctor/leaves', icon: Calendar, label: 'Leave Management' },
  { to: '/doctor/ai-summaries', icon: Activity, label: 'AI Summaries' },
  { to: '/doctor/notifications', icon: Bell, label: 'Notifications' },
  { to: '/doctor/profile', icon: Settings, label: 'Settings' },
];

const adminNavItems = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/users', icon: Users, label: 'Manage Users' },
  { to: '/admin/doctors', icon: Stethoscope, label: 'Manage Doctors' },
  { to: '/admin/appointments', icon: Calendar, label: 'Appointments' },
  { to: '/admin/leaves', icon: FileText, label: 'Leave Requests' },
  { to: '/admin/reports', icon: BarChart3, label: 'Reports' },
  { to: '/admin/audit-logs', icon: Shield, label: 'Audit Logs' },
  { to: '/admin/specializations', icon: ClipboardList, label: 'Specializations' },
  { to: '/admin/notifications', icon: Bell, label: 'Notifications' },
];

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Pick nav items based on user role
  let navItems = patientNavItems;
  if (user?.role === 'DOCTOR') navItems = doctorNavItems;
  if (user?.role === 'ADMIN') navItems = adminNavItems;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        'fixed top-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 border-r border-border transform transition-transform duration-200 lg:translate-x-0 lg:sticky lg:z-auto shrink-0 lg:h-screen flex flex-col',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex items-center justify-between px-4 h-16 border-b border-border shrink-0">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-primary">
            <Stethoscope className="h-6 w-6" />
            <span>HealthCare</span>
          </Link>
          <button className="lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-white shadow-md'
                    : 'text-text-secondary hover:bg-gray-100 dark:hover:bg-gray-700'
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Logout at bottom */}
        <div className="shrink-0 p-3 border-t border-border bg-white dark:bg-gray-800">
          <button
            onClick={() => { logout(); navigate('/'); }}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 w-full transition-colors"
          >
            <LogOut className="h-5 w-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top header bar */}
        <header className="sticky top-0 z-30 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-border">
          <div className="flex items-center justify-between px-4 h-16">
            <button className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-6 w-6" />
            </button>
            <p className="text-sm text-text-muted lg:block hidden">Healthcare Appointment Manager</p>
            <div className="flex items-center gap-3 ml-auto">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center text-white text-sm font-medium shadow-sm">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-medium text-text-primary">{user?.name}</p>
                  <p className="text-xs text-text-muted capitalize">{user?.role?.toLowerCase()}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
