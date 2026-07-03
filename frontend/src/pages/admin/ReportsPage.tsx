import { useState } from 'react'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { adminApi } from '@/services/api'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
  LineChart, Line,
} from 'recharts'
import {
  Calendar, TrendingUp, Users, CalendarCheck,
} from 'lucide-react'

const PERIODS = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
]

const PIE_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444']

// helper to format numbers nicely
const formatNum = (n: number) => {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M'
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K'
  return n.toString()
}

export default function ReportsPage() {
  const [period, setPeriod] = useState('monthly')

  const { data, isLoading } = useQuery({
    queryKey: ['adminReports', period],
    queryFn: () => adminApi.getReports({ period }),
  })

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-gray-200 dark:bg-gray-700 rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 bg-gray-200 dark:bg-gray-700 rounded-xl" />
          ))}
        </div>
        <div className="h-72 bg-gray-200 dark:bg-gray-700 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-xl" />
          <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-xl" />
        </div>
      </div>
    )
  }

  const r = data?.data?.data ?? ({} as any)

  const totalAppts = r.totalAppointments ?? 0
  const completedAppts = r.statusDistribution?.completed ?? 0
  const completionRate = totalAppts > 0 ? Math.round((completedAppts / totalAppts) * 100) + '%' : '0%'

  const statusData = Object.entries(r.statusDistribution ?? {}).map(([name, value]) => ({ name, value }))
  const specializationData = Object.entries(r.specialtyDistribution ?? {}).map(([name, count]) => ({ name, count }))
  const trendData = Object.entries(r.trend ?? {}).map(([date, count]) => ({ date, count }))

  const summaryCards = [
    {
      label: 'Total Appointments',
      value: r.totalAppointments ?? 0,
      icon: CalendarCheck,
      color: 'text-blue-600',
      bg: 'bg-blue-100 dark:bg-blue-900/20',
    },
    {
      label: 'New Patients',
      value: r.newPatients ?? 0,
      icon: Users,
      color: 'text-emerald-600',
      bg: 'bg-emerald-100 dark:bg-emerald-900/20',
    },
    {
      label: 'Completion Rate',
      value: completionRate,
      icon: TrendingUp,
      color: 'text-purple-600',
      bg: 'bg-purple-100 dark:bg-purple-900/20',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Reports</h1>
          <p className="text-text-secondary text-sm mt-1">Analytics and insights for your platform</p>
        </div>

        {/* period selector */}
        <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1 gap-1">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`px-4 py-2 text-sm rounded-md transition-all ${
                period === p.value
                  ? 'bg-white dark:bg-gray-600 shadow-sm font-medium text-text-primary'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {summaryCards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-lg ${card.bg}`}>
                    <card.icon className={`w-6 h-6 ${card.color}`} />
                  </div>
                  <div>
                    <p className="text-sm text-text-secondary">{card.label}</p>
                    <p className="text-2xl font-bold text-text-primary">{formatNum(Number(card.value))}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* charts grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* pie chart: appointment status */}
        <Card>
          <CardHeader>
            <h3 className="font-semibold text-text-primary">Appointment Status</h3>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {statusData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                    >
                      {statusData.map((_: any, idx: number) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-text-muted text-sm">No data</div>
              )}
            </div>
            {/* legend */}
            {statusData.length > 0 && (
              <div className="flex flex-wrap justify-center gap-4 mt-2">
                {statusData.map((item: any, idx: number) => (
                  <div key={item.name} className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                    {item.name}: {item.value}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* bar chart: by specialization */}
        <Card>
          <CardHeader>
            <h3 className="font-semibold text-text-primary">Appointments by Specialization</h3>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {specializationData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={specializationData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-text-muted text-sm">No data</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* line chart: daily trend */}
      <Card>
        <CardHeader>
          <h3 className="font-semibold text-text-primary">Daily Appointment Trend</h3>
        </CardHeader>
        <CardContent>
          <div className="h-72">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-text-muted text-sm">No trend data available</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
