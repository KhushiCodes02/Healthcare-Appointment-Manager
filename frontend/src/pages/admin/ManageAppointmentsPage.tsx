import { useState } from 'react'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { appointmentApi } from '@/services/api'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Badge from '@/components/ui/Badge'
import { formatDate, formatTime, getStatusBadgeVariant, cn } from '@/lib/utils'
import {
  Search, ChevronLeft, ChevronRight, Calendar,
} from 'lucide-react'

const STATUS_OPTIONS = ['All', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as const
const PAGE_SIZE = 10

export default function ManageAppointmentsPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['adminAppointments', search, statusFilter, page],
    queryFn: () => appointmentApi.getAll({ search, status: statusFilter, page, limit: PAGE_SIZE }),
  })

  const appointments = data?.data?.data ?? []
  const totalPages = data?.data?.meta?.totalPages ?? 1
  const total = data?.data?.meta?.total ?? 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Appointments</h1>
        <p className="text-text-secondary text-sm mt-1">Monitor all appointments across the platform</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <Input
            placeholder="Search patient or doctor..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              onClick={() => { setStatusFilter(status); setPage(1) }}
              className={cn(
                'px-4 py-2 text-sm rounded-lg transition-colors',
                statusFilter === status
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-text-secondary hover:bg-gray-200 dark:hover:bg-gray-600'
              )}
            >
              {status === 'All' ? 'All Status' : status.charAt(0) + status.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 space-y-4 animate-pulse">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-14 bg-gray-100 dark:bg-gray-700 rounded" />
              ))}
            </div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-16 text-text-muted">
              <Calendar className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p>No appointments found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="px-6 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">#</th>
                    <th className="px-6 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">Patient</th>
                    <th className="px-6 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">Doctor</th>
                    <th className="px-6 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">Time</th>
                    <th className="px-6 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {appointments.map((apt: any, idx: number) => (
                    <motion.tr
                      key={apt.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.02 }}
                      className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <td className="px-6 py-4 text-sm text-text-muted">{(page - 1) * PAGE_SIZE + idx + 1}</td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium text-text-primary">{apt.patient?.user?.name || apt.patientName || '—'}</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-text-secondary">{apt.doctor?.user?.name || apt.doctorName || '—'}</td>
                      <td className="px-6 py-4 text-sm text-text-secondary">{apt.slotDate ? formatDate(apt.slotDate) : '—'}</td>
                      <td className="px-6 py-4 text-sm text-text-secondary">{apt.slotTime ? formatTime(apt.slotTime) : '—'}</td>
                      <td className="px-6 py-4">
                        <Badge variant={getStatusBadgeVariant(apt.status)}>{apt.status}</Badge>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-text-secondary">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const start = Math.max(1, page - 2)
              const pNum = start + i
              if (pNum > totalPages) return null
              return (
                <Button key={pNum} variant={pNum === page ? 'primary' : 'outline'} size="sm" onClick={() => setPage(pNum)}>
                  {pNum}
                </Button>
              )
            })}
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
