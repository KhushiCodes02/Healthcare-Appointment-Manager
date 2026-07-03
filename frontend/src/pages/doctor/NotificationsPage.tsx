import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Bell, Calendar, Clock, FileText, AlertTriangle, Info,
  CheckCheck, Stethoscope, MessageSquare, CheckCircle2,
  X, ChevronRight, User, Pill, Activity
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { doctorApi } from '@/services/api';
import { cn, formatDate } from '@/lib/utils';

interface Notification {
  id: string;
  type: string;
  title?: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  relatedId?: string;
}

const getNotifStyle = (type: string, read: boolean) => {
  const base = read ? '' : '';
  switch (type) {
    case 'APPOINTMENT_BOOKED':
      return { icon: Calendar, bg: 'bg-blue-50 dark:bg-blue-900/20', color: 'text-blue-500' };
    case 'APPOINTMENT_CANCELLED':
      return { icon: X, bg: 'bg-red-50 dark:bg-red-900/20', color: 'text-red-500' };
    case 'APPOINTMENT_REMINDER':
      return { icon: Clock, bg: 'bg-purple-50 dark:bg-purple-900/20', color: 'text-purple-500' };
    case 'NEW_PATIENT':
      return { icon: User, bg: 'bg-green-50 dark:bg-green-900/20', color: 'text-green-500' };
    case 'PRESCRIPTION':
      return { icon: Pill, bg: 'bg-teal-50 dark:bg-teal-900/20', color: 'text-teal-500' };
    case 'REPORT':
      return { icon: FileText, bg: 'bg-amber-50 dark:bg-amber-900/20', color: 'text-amber-500' };
    case 'ALERT':
      return { icon: AlertTriangle, bg: 'bg-orange-50 dark:bg-orange-900/20', color: 'text-orange-500' };
    case 'AI_SUMMARY':
      return { icon: Activity, bg: 'bg-purple-50 dark:bg-purple-900/20', color: 'text-purple-500' };
    default:
      return { icon: Info, bg: 'bg-gray-50 dark:bg-gray-700', color: 'text-text-muted' };
  }
};

const getRelativeTime = (dateStr: string) => {
  const now = new Date();
  const date = new Date(dateStr);
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return formatDate(dateStr);
};

export default function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['doctor-notifications'],
    queryFn: () => doctorApi.getNotifications?.() || Promise.resolve({ data: { data: [] } }),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => (doctorApi.markNotificationRead?.(id) || Promise.resolve()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doctor-notifications'] });
    },
  });

  const allNotifs: Notification[] = data?.data?.data?.notifications || [];
  const unreadCount = data?.data?.data?.unreadCount || 0;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 relative">
            <Bell className="h-6 w-6 text-white" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-danger text-white text-xs flex items-center justify-center font-bold">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">Notifications</h1>
            <p className="text-text-secondary text-sm mt-1">
              {unreadCount > 0
                ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
                : 'All caught up!'}
            </p>
          </div>
        </div>
        {unreadCount > 0 && (
          <Button size="sm" variant="ghost" className="text-primary">
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-border p-4 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-gray-700" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : allNotifs.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-4">
            <Bell className="h-10 w-10 text-text-muted" />
          </div>
          <h3 className="text-lg font-medium text-text-primary">No notifications yet</h3>
          <p className="text-text-muted text-sm mt-1">
            When patients book appointments or other events happen, you'll see them here.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {allNotifs.map((notif, i) => {
            const { icon: Icon, bg, color } = getNotifStyle(notif.type, notif.isRead);
            return (
              <motion.div
                key={notif.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <Card
                  hover
                  className={cn(
                    'transition-colors',
                    !notif.isRead && 'border-l-4 border-l-blue-500 bg-blue-50/30 dark:bg-blue-900/5'
                  )}
                  onClick={() => {
                    if (!notif.isRead) {
                      markReadMutation.mutate(notif.id);
                    }
                  }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      {!notif.isRead ? (
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500 mt-2.5 shrink-0" />
                      ) : (
                        <span className="w-2.5 h-2.5 shrink-0" />
                      )}

                      <div className={cn('p-2 rounded-lg shrink-0', bg)}>
                        <Icon className={cn('h-4 w-4', color)} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <p
                          className={cn(
                            'text-sm',
                            notif.isRead ? 'text-text-secondary' : 'text-text-primary font-medium'
                          )}
                        >
                          {notif.message}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-text-muted">
                            {getRelativeTime(notif.createdAt)}
                          </span>
                          {!notif.isRead && (
                            <span className="text-xs text-blue-500 font-medium">New</span>
                          )}
                        </div>
                      </div>

                      <ChevronRight className="h-4 w-4 text-text-muted shrink-0 mt-1" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
