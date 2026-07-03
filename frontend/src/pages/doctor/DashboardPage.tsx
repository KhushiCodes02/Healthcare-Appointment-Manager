import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Calendar, Clock, Users, ClipboardList, ArrowRight,
  Stethoscope, ChevronRight, Activity, Bell, CheckCircle2
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { appointmentApi, doctorApi } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { cn, formatDate, formatTime, getStatusColor } from '@/lib/utils';

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: todayData } = useQuery({
    queryKey: ['doctor-today-appointments'],
    queryFn: () =>
      appointmentApi.getDoctorAppointments({ date: todayStr(), limit: 50 }),
  });

  const { data: patientsData } = useQuery({
    queryKey: ['doctor-patients-count'],
    queryFn: () => doctorApi.getPatients({ limit: 1 }),
  });

  const { data: leavesData } = useQuery({
    queryKey: ['doctor-leaves-pending'],
    queryFn: () => doctorApi.getLeaves(),
  });

  const todayAppts = todayData?.data?.data || [];
  const totalPatients = patientsData?.data?.total || patientsData?.data?.data?.length || 0;
  const leaves = leavesData?.data?.data || [];
  const pendingLeaves = leaves.filter((l: any) => l.status === 'PENDING').length;

  const upcomingToday = todayAppts.filter(
    (a: any) => a.status === 'CONFIRMED' || a.status === 'PENDING'
  );

  const stats = [
    {
      label: "Today's Appointments",
      value: todayAppts.length,
      icon: Calendar,
      color: 'text-blue-500',
      bg: 'bg-blue-50 dark:bg-blue-900/20',
    },
    {
      label: 'Total Patients',
      value: totalPatients,
      icon: Users,
      color: 'text-green-500',
      bg: 'bg-green-50 dark:bg-green-900/20',
    },
    {
      label: 'Pending Leaves',
      value: pendingLeaves,
      icon: ClipboardList,
      color: 'text-amber-500',
      bg: 'bg-amber-50 dark:bg-amber-900/20',
    },
    {
      label: 'Completed Today',
      value: todayAppts.filter((a: any) => a.status === 'COMPLETED').length,
      icon: CheckCircle2,
      color: 'text-purple-500',
      bg: 'bg-purple-50 dark:bg-purple-900/20',
    },
  ];

  const quickActions = [
    {
      label: 'View Schedule',
      icon: Calendar,
      color: 'bg-blue-500',
      to: '/doctor/appointments',
    },
    {
      label: 'Manage Availability',
      icon: Clock,
      color: 'bg-green-500',
      to: '/doctor/availability',
    },
    {
      label: 'My Patients',
      icon: Users,
      color: 'bg-purple-500',
      to: '/doctor/patients',
    },
  ];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Welcome */}
      <motion.div variants={item}>
        <Card className="bg-gradient-to-br from-primary to-cyan-400 text-white overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4" />
          <CardContent className="p-6 relative z-10">
            <p className="text-white/80 text-sm">Good morning,</p>
            <h1 className="text-2xl font-bold mt-1">Dr. {user?.name || 'Doctor'}</h1>
            <p className="text-white/70 text-sm mt-1">
              You have {upcomingToday.length} appointment{upcomingToday.length !== 1 ? 's' : ''} today
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats */}
      <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <h2 className="font-semibold text-text-primary">Quick Actions</h2>
            </CardHeader>
            <CardContent className="space-y-2">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  onClick={() => navigate(action.to)}
                  className="w-full flex items-center gap-3 p-3 rounded-lg border border-border hover:shadow-md transition-all group"
                >
                  <div
                    className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center',
                      action.color
                    )}
                  >
                    <action.icon className="h-5 w-5 text-white" />
                  </div>
                  <span className="flex-1 text-left font-medium text-text-primary text-sm">
                    {action.label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-text-muted group-hover:text-primary transition-colors" />
                </button>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        {/* Today's Appointments */}
        <motion.div variants={item} className="lg:col-span-2">
          <Card>
            <CardHeader className="flex justify-between items-center">
              <h2 className="font-semibold text-text-primary">Today's Appointments</h2>
              <button
                onClick={() => navigate('/doctor/appointments')}
                className="text-sm text-primary hover:underline flex items-center gap-1"
              >
                View all <ChevronRight className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent>
              {todayAppts.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="h-10 w-10 text-text-muted mx-auto mb-2" />
                  <p className="text-text-muted text-sm">No appointments scheduled for today</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {todayAppts.slice(0, 5).map((appt: any) => (
                    <div
                      key={appt.id}
                      className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50"
                    >
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                        {(appt.patient?.user?.name?.[0] || appt.patient?.name?.[0] || 'P').toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-text-primary text-sm truncate">
                          {appt.patient?.user?.name || appt.patient?.name || 'Unknown Patient'}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-text-muted">
                          <Clock className="h-3 w-3" />
                          {formatTime(appt.slotTime)}
                        </div>
                      </div>
                      <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', getStatusColor(appt.status))}>
                        {appt.status}
                      </span>
                    </div>
                  ))}
                  {todayAppts.length > 5 && (
                    <p className="text-center text-xs text-text-muted">
                      + {todayAppts.length - 5} more appointments
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
