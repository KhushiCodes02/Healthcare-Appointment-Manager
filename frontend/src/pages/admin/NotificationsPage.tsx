import { useState } from 'react'
import { motion } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminApi } from '@/services/api'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { formatDate, formatTime, cn } from '@/lib/utils'
import {
  Bell, CheckCheck, Mail, MailOpen, Loader2, Info,
} from 'lucide-react'

export default function NotificationsPage() {
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  // fetch notifications from admin api
  const { data, isLoading } = useQuery({
    queryKey: ['adminNotifications', filter],
    queryFn: () => adminApi.getNotifications({ unreadOnly: filter === 'unread' }),
  })

  const notifications = data?.data?.data?.notifications ?? data ?? []

  // mark single as read
  const markReadMutation = useMutation({
    mutationFn: (id: string) => adminApi.markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminNotifications'] })
    },
  })

  // mark all as read
  const markAllReadMutation = useMutation({
    mutationFn: () => adminApi.markAllNotificationsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminNotifications'] })
    },
  })

  const unreadCount = notifications.filter((n: any) => !n.isRead).length

  return (
    <div className="space-y-6">
      {/* header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <Bell className="w-6 h-6" />
            Notifications
            {unreadCount > 0 && (
              <Badge variant="default" className="ml-1">
                {unreadCount} new
              </Badge>
            )}
          </h1>
          <p className="text-text-secondary text-sm mt-1">
            Admin notifications and alerts
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={cn(
              'px-3 py-1.5 text-sm rounded-lg transition-colors',
              filter === 'all'
                ? 'bg-primary text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-text-secondary'
            )}
          >
            All
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={cn(
              'px-3 py-1.5 text-sm rounded-lg transition-colors',
              filter === 'unread'
                ? 'bg-primary text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-text-secondary'
            )}
          >
            Unread
          </button>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => markAllReadMutation.mutate()}
              disabled={markAllReadMutation.isPending}
            >
              {markAllReadMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCheck className="w-4 h-4" />
              )}
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      {/* notification list */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 space-y-4 animate-pulse">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex gap-4">
                  <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-16 text-text-muted">
              <Bell className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p className="text-lg font-medium">All caught up!</p>
              <p className="text-sm mt-1">
                {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {notifications.map((notif: any, idx: number) => (
                <motion.div
                  key={notif.id || idx}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.02 }}
                  className={cn(
                    'flex items-start gap-4 px-6 py-4 transition-colors cursor-pointer',
                    !notif.isRead
                      ? 'bg-blue-50/50 dark:bg-blue-900/10 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-800/30'
                  )}
                  onClick={() => {
                    if (!notif.isRead) {
                      markReadMutation.mutate(notif.id)
                    }
                  }}
                >
                  {/* unread indicator dot */}
                  <div className="pt-1 shrink-0">
                    {!notif.isRead ? (
                      <span className="block w-2.5 h-2.5 rounded-full bg-primary" />
                    ) : (
                      <span className="block w-2.5 h-2.5 rounded-full bg-transparent" />
                    )}
                  </div>

                  {/* icon */}
                  <div className="shrink-0 mt-0.5">
                    {!notif.isRead ? (
                      <Mail className="w-5 h-5 text-primary" />
                    ) : (
                      <MailOpen className="w-5 h-5 text-text-muted" />
                    )}
                  </div>

                  {/* content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn(
                        'text-sm',
                        !notif.isRead
                          ? 'font-semibold text-text-primary'
                          : 'text-text-secondary'
                      )}>
                        {notif.title || notif.message || 'Notification'}
                      </p>
                      <span className="text-xs text-text-muted whitespace-nowrap shrink-0">
                        {notif.createdAt
                          ? formatDate(notif.createdAt) + ' ' + formatTime(notif.createdAt)
                          : notif.timestamp
                          ? formatDate(notif.timestamp)
                          : ''}
                      </span>
                    </div>
                    {notif.message && notif.title && (
                      <p className="text-sm text-text-muted mt-0.5 line-clamp-2">
                        {notif.message}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-1.5">
                      {notif.type && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                          {notif.type}
                        </Badge>
                      )}
                      {!notif.isRead && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            markReadMutation.mutate(notif.id)
                          }}
                          className="text-xs text-primary hover:underline flex items-center gap-1"
                        >
                          <CheckCheck size={12} />
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
