import { useState } from 'react'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { adminApi } from '@/services/api'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import { formatDate } from '@/lib/utils'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import {
  Users, Stethoscope, UserPlus, CalendarCheck, Clock, AlertCircle,
  ArrowUp, ArrowDown,
} from 'lucide-react'

// quick lil helper to determine if a number went up or down
function TrendBadge({ value }: { value: number }) {
  if (value > 0) {
    return (
      <span className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
        <ArrowUp size={14} /> {value}%
      </span>
    )
  }
  if (value < 0) {
    return (
      <span className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
        <ArrowDown size={14} /> {Math.abs(value)}%
      </span>
    )
  }
  return null
}

export default function DashboardPage() {
  // fetch dashboard data from the api
  const { data, isLoading, error } = useQuery({
    queryKey: ['adminDashboard'],
    queryFn: () => adminApi.getDashboard(),
  })

  // loading skeleton thingy
  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 bg-gray-200 dark:bg-gray-700 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded-xl" />
          ))}
        </div>
        <div className="h-80 bg-gray-200 dark:bg-gray-700 rounded-xl" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-text-muted">
        <AlertCircle size={48} className="mb-4" />
        <p>Failed to load dashboard data. Please try again later.</p>
      </div>
    )
  }

  // safely grab data or fallback to defaults
  const stats = data?.data?.data ?? {
    totalUsers: 0, totalDoctors: 0, totalPatients: 0,
    appointmentsToday: 0, pendingLeaves: 0,
  }
  const appointmentsTrend = [] as any[]
  const recentUsers = [] as any[]

  // map of our stat cards with icons and colors
  const statCards = [
    { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'bg-blue-500', trend: 12 },
    { label: 'Doctors', value: stats.totalDoctors, icon: Stethoscope, color: 'bg-emerald-500', trend: 5 },
    { label: 'Patients', value: stats.totalPatients, icon: UserPlus, color: 'bg-purple-500', trend: 8 },
    { label: "Today's Appointments", value: stats.appointmentsToday, icon: CalendarCheck, color: 'bg-amber-500', trend: -3 },
    { label: 'Pending Leaves', value: stats.pendingLeaves, icon: Clock, color: 'bg-rose-500', trend: 0 },
  ]

  return (
    <div className="space-y-6">
      {/* page title */}
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Admin Dashboard</h1>
        <p className="text-text-secondary text-sm mt-1">
          Overview of your healthcare platform
        </p>
      </div>

      {/* stats grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4"
      >
        {statCards.map((card, index) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-text-secondary mb-1">{card.label}</p>
                    <p className="text-3xl font-bold text-text-primary">{card.value}</p>
                    <div className="mt-2">
                      <TrendBadge value={card.trend} />
                    </div>
                  </div>
                  <div className={`p-3 rounded-lg ${card.color} bg-opacity-10 dark:bg-opacity-20`}>
                    <card.icon className={`w-6 h-6 ${card.color.replace('bg-', 'text-')}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* chart + recent users side by side on large screens */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* bar chart for appointments */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <h3 className="font-semibold text-text-primary">Appointments (Last 7 Days)</h3>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={appointmentsTrend.length ? appointmentsTrend : []} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={(val) => formatDate(val)} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    }}
                    labelFormatter={(val) => formatDate(val)}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* recent users list */}
        <Card>
          <CardHeader>
            <h3 className="font-semibold text-text-primary">Recent Users</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentUsers.length === 0 && (
                <p className="text-text-muted text-sm text-center py-8">No recent users</p>
              )}
              {recentUsers.slice(0, 6).map((user: any) => (
                <div key={user.id} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary bg-opacity-10 flex items-center justify-center text-primary font-medium text-sm">
                    {user.name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">{user.name}</p>
                    <p className="text-xs text-text-muted truncate">{user.email}</p>
                  </div>
                  <Badge variant={user.role === 'ADMIN' ? 'default' : user.role === 'DOCTOR' ? 'secondary' : 'outline'}>
                    {user.role}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
