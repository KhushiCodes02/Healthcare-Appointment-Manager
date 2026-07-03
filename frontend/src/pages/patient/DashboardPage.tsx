import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Calendar, Clock, CheckCircle, XCircle, Plus, FileText, Pill,
  Activity, Bell, ArrowRight, Stethoscope, ChevronRight
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { appointmentApi, patientApi } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { cn, formatDate, formatTime, getStatusColor } from '@/lib/utils';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: appointmentsData } = useQuery({
    queryKey: ['patient-appointments'],
    queryFn: () => appointmentApi.getPatientAppointments({ limit: 50 }),
  });

  const { data: notificationsData } = useQuery({
    queryKey: ['patient-notifications'],
    queryFn: () => patientApi.getNotifications({ limit: 5 }),
  });

  const appointments = appointmentsData?.data?.data || [];
  const notifications = notificationsData?.data?.data?.notifications || [];

  const stats = {
    total: appointments.length,
    upcoming: appointments.filter((a: any) => a.status === 'CONFIRMED' || a.status === 'PENDING').length,
    completed: appointments.filter((a: any) => a.status === 'COMPLETED').length,
    cancelled: appointments.filter((a: any) => a.status === 'CANCELLED').length,
  };

  const upcomingAppts = appointments
    .filter((a: any) => a.status === 'CONFIRMED' || a.status === 'PENDING')
    .slice(0, 3);

  const quickActions = [
    { label: 'Book Appointment', icon: Plus, color: 'bg-blue-500', to: '/patient/book' },
    { label: 'View History', icon: FileText, color: 'bg-green-500', to: '/patient/medical-history' },
    { label: 'Medications', icon: Pill, color: 'bg-purple-500', to: '/patient/medications' },
    { label: 'AI Summaries', icon: Activity, color: 'bg-amber-500', to: '/patient/ai-summaries' },
  ];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Welcome card */}
      <motion.div variants={item}>
        <Card className="gradient-primary text-white overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4" />
          <CardContent className="p-6 relative z-10">
            <p className="text-white/80 text-sm">Welcome back,</p>
            <h1 className="text-2xl font-bold mt-1">{user?.name || 'Patient'}</h1>
            <p className="text-white/70 text-sm mt-1">Manage your health appointments easily</p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats row */}
      <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Upcoming', value: stats.upcoming, icon: Calendar, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Completed', value: stats.completed, icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20' },
          { label: 'Cancelled', value: stats.cancelled, icon: XCircle, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20' },
          { label: 'Total', value: stats.total, icon: Clock, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20' },
        ].map((s, i) => (
          <Card key={i}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className={cn('p-2.5 rounded-lg', s.bg)}>
                <s.icon className={cn('h-5 w-5', s.color)} />
              </div>
              <div>
                <p className="text-2xl font-bold text-text-primary">{s.value}</p>
                <p className="text-xs text-text-muted">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </motion.div>

      {/* Quick actions */}
      <motion.div variants={item}>
        <h2 className="text-lg font-semibold text-text-primary mb-3">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {quickActions.map((action) => (
            <button
              key={action.label}
              onClick={() => navigate(action.to)}
              className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-border hover:shadow-md transition-all text-left group"
            >
              <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center mb-2', action.color)}>
                <action.icon className="h-5 w-5 text-white" />
              </div>
              <p className="font-medium text-text-primary text-sm">{action.label}</p>
              <div className="flex items-center gap-1 text-xs text-primary mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                Go <ArrowRight className="h-3 w-3" />
              </div>
            </button>
          ))}
        </div>
      </motion.div>

      {/* Upcoming appointments + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={item}>
          <Card>
            <CardHeader className="flex justify-between items-center">
              <h2 className="font-semibold text-text-primary">Upcoming Appointments</h2>
              <button
                onClick={() => navigate('/patient/appointments')}
                className="text-sm text-primary hover:underline flex items-center gap-1"
              >
                View all <ChevronRight className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent>
              {upcomingAppts.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="h-10 w-10 text-text-muted mx-auto mb-2" />
                  <p className="text-text-muted text-sm">No upcoming appointments</p>
                  <Button size="sm" className="mt-3" onClick={() => navigate('/patient/book')}>
                    Book Now
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingAppts.map((appt: any) => (
                    <div key={appt.id} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                        {appt.doctor?.user?.name?.[0] || 'D'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-text-primary text-sm truncate">
                          Dr. {appt.doctor?.user?.name || 'Unknown'}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-text-muted">
                          <Calendar className="h-3 w-3" />
                          {formatDate(appt.slotDate)}
                          <Clock className="h-3 w-3 ml-1" />
                          {formatTime(appt.slotTime)}
                        </div>
                      </div>
                      <Badge variant={appt.status === 'CONFIRMED' ? 'success' : 'warning'}>
                        {appt.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={item}>
          <Card>
            <CardHeader className="flex justify-between items-center">
              <h2 className="font-semibold text-text-primary">Recent Notifications</h2>
              <button
                onClick={() => navigate('/patient/notifications')}
                className="text-sm text-primary hover:underline flex items-center gap-1"
              >
                View all <ChevronRight className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent>
              {notifications.length === 0 ? (
                <div className="text-center py-8">
                  <Bell className="h-10 w-10 text-text-muted mx-auto mb-2" />
                  <p className="text-text-muted text-sm">No notifications yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {notifications.slice(0, 4).map((notif: any) => (
                    <div key={notif.id} className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      {!notif.isRead && <span className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />}
                      {notif.isRead && <span className="w-2 h-2 rounded-full bg-transparent mt-1.5 shrink-0" />}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-text-primary truncate">{notif.message}</p>
                        <p className="text-xs text-text-muted mt-0.5">{formatDate(notif.createdAt)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
