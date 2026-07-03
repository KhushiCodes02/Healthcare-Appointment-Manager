import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminApi } from '@/services/api'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { formatDate, cn } from '@/lib/utils'
import {
  CalendarClock, CheckCircle, XCircle, Loader2,
  Stethoscope, CalendarRange, MessageSquare,
} from 'lucide-react'

const STATUS_TABS = ['All', 'PENDING', 'APPROVED', 'REJECTED'] as const

export default function LeavesPage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState('All')
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['adminLeaves', statusFilter],
    queryFn: () => adminApi.getLeaves({ status: statusFilter === 'All' ? undefined : statusFilter }),
  })

  const approveMutation = useMutation({
    mutationFn: (leaveId: string) => adminApi.approveLeave(leaveId, 'APPROVED'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminLeaves'] })
      setActionLoading(null)
    },
    onError: () => setActionLoading(null),
  })

  const rejectMutation = useMutation({
    mutationFn: (leaveId: string) => adminApi.approveLeave(leaveId, 'REJECTED'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminLeaves'] })
      setActionLoading(null)
    },
    onError: () => setActionLoading(null),
  })

  const handleAction = (leaveId: string, action: 'APPROVED' | 'REJECTED') => {
    setActionLoading(leaveId)
    if (action === 'APPROVED') {
      approveMutation.mutate(leaveId)
    } else {
      rejectMutation.mutate(leaveId)
    }
  }

  const leaves = data?.data?.data ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Leave Requests</h1>
        <p className="text-text-secondary text-sm mt-1">Review and manage doctor leave applications</p>
      </div>

      {/* status filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {STATUS_TABS.map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={cn(
              'px-4 py-2 text-sm rounded-lg transition-colors',
              statusFilter === status
                ? 'bg-primary text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-text-secondary hover:bg-gray-200 dark:hover:bg-gray-600'
            )}
          >
            {status === 'All' ? 'All Requests' : status.charAt(0) + status.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-48 bg-gray-100 dark:bg-gray-700 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : leaves.length === 0 ? (
        <div className="text-center py-20 text-text-muted">
          <CalendarClock className="w-16 h-16 mx-auto mb-3 opacity-30" />
          <p className="text-lg">No leave requests found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {leaves.map((leave: any, idx: number) => (
            <motion.div
              key={leave.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
            >
              <Card className="h-full">
                <CardContent className="p-5 flex flex-col h-full">
                  {/* header: doctor info + status */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
                        {leave.doctor?.user?.name?.charAt(0)?.toUpperCase() || 'D'}
                      </div>
                      <div>
                        <h3 className="font-semibold text-text-primary text-sm">
                          {leave.doctor?.user?.name || 'Unknown Doctor'}
                        </h3>
                        <p className="text-xs text-text-muted flex items-center gap-1 mt-0.5">
                          <Stethoscope size={12} />
                          {leave.doctor?.specialization?.name || '—'}
                        </p>
                      </div>
                    </div>
                    <Badge variant={
                      leave.status === 'APPROVED' ? 'default' :
                      leave.status === 'REJECTED' ? 'destructive' : 'secondary'
                    }>
                      {leave.status}
                    </Badge>
                  </div>

                  {/* date range */}
                  <div className="bg-gray-50 dark:bg-gray-700/30 rounded-lg p-3 mb-3">
                    <p className="text-xs text-text-muted mb-1 flex items-center gap-1">
                      <CalendarRange size={13} /> Leave Period
                    </p>
                    <p className="text-sm font-medium text-text-primary">
                      {leave.startDate ? formatDate(leave.startDate) : '—'} — {leave.endDate ? formatDate(leave.endDate) : '—'}
                    </p>
                  </div>

                  {/* reason */}
                  {leave.reason && (
                    <div className="flex-1 mb-4">
                      <p className="text-xs text-text-muted mb-1 flex items-center gap-1">
                        <MessageSquare size={13} /> Reason
                      </p>
                      <p className="text-sm text-text-secondary bg-gray-50 dark:bg-gray-700/30 rounded-lg p-3">
                        {leave.reason}
                      </p>
                    </div>
                  )}

                  {/* action buttons (only for pending) */}
                  {leave.status === 'PENDING' && (
                    <div className="flex gap-3 mt-auto pt-2">
                      <Button
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                        onClick={() => handleAction(leave.id, 'APPROVED')}
                        disabled={actionLoading === leave.id}
                      >
                        {actionLoading === leave.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle className="w-4 h-4" />
                        )}
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1 border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                        onClick={() => handleAction(leave.id, 'REJECTED')}
                        disabled={actionLoading === leave.id}
                      >
                        {actionLoading === leave.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        Reject
                      </Button>
                    </div>
                  )}

                  {/* show approver info for already-processed leaves */}
                  {(leave.status === 'APPROVED' || leave.status === 'REJECTED') && leave.approvedBy && (
                    <p className="text-xs text-text-muted mt-3 pt-3 border-t border-border">
                      {leave.status === 'APPROVED' ? 'Approved' : 'Rejected'} by {leave.approvedBy}
                      {leave.updatedAt && ` on ${formatDate(leave.updatedAt)}`}
                    </p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
