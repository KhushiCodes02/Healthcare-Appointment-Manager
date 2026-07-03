import { useState } from 'react'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { adminApi } from '@/services/api'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { formatDate, formatTime } from '@/lib/utils'
import {
  ChevronLeft, ChevronRight, ClipboardList, Activity, Shield,
} from 'lucide-react'

const PAGE_SIZE = 15

/**
 * AuditLogsPage - Read-only view of all system actions.
 * This is an immutable log, no editing allowed.
 */
export default function AuditLogsPage() {
  const [page, setPage] = useState(1)

  const { data, isLoading, error } = useQuery({
    queryKey: ['auditLogs', page],
    queryFn: () => adminApi.getAuditLogs({ page, limit: PAGE_SIZE }),
    // we dont want to refetch too often since logs are append-only
    refetchInterval: 30000,
  })

  const logs = data?.data?.data ?? []
  const totalPages = data?.data?.meta?.totalPages ?? 1
  const total = data?.data?.meta?.total ?? 0

  // map action to an icon for visual distinction
  const getActionIcon = (action: string) => {
    const a = action?.toLowerCase() || ''
    if (a.includes('create') || a.includes('add')) return '🟢'
    if (a.includes('update') || a.includes('edit')) return '🔵'
    if (a.includes('delete') || a.includes('remove')) return '🔴'
    if (a.includes('login') || a.includes('logout')) return '🟡'
    return '⚪'
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-text-muted">
        <Shield size={48} className="mb-4 opacity-50" />
        <p>Could not load audit logs.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Audit Logs</h1>
        <p className="text-text-secondary text-sm mt-1">
          System-wide activity log — read only
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 space-y-3 animate-pulse">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="flex gap-4">
                  <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-16 text-text-muted">
              <ClipboardList className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p>No audit logs available</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {logs.map((log: any, idx: number) => (
                <motion.div
                  key={log.id || idx}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: idx * 0.01 }}
                  className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    {/* timestamp column */}
                    <div className="text-right shrink-0 w-28 pt-0.5">
                      <p className="text-xs text-text-muted font-mono">
                        {log.timestamp ? formatDate(log.timestamp) : '—'}
                      </p>
                      <p className="text-xs text-text-muted font-mono">
                        {log.timestamp ? formatTime(log.timestamp) : ''}
                      </p>
                    </div>

                    {/* icon */}
                    <div className="text-lg mt-0.5 shrink-0">
                      {getActionIcon(log.action)}
                    </div>

                    {/* main content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-text-primary text-sm">
                          {log.user?.name || log.userName || 'System'}
                        </span>
                        <span className="text-text-muted text-sm">·</span>
                        <span className="text-sm text-text-secondary capitalize">
                          {log.action?.replace(/_/g, ' ') || 'Unknown action'}
                        </span>
                        <span className="text-text-muted text-sm">·</span>
                        <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-text-secondary">
                          {log.entity || log.entityType || '—'}
                        </span>
                      </div>

                      {log.details && (
                        <p className="text-sm text-text-muted mt-1 line-clamp-2">
                          {typeof log.details === 'string'
                            ? log.details
                            : JSON.stringify(log.details)}
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-text-secondary">
            Page {page} of {totalPages} ({total} total entries)
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const start = Math.max(1, page - 2)
              const pNum = start + i
              if (pNum > totalPages) return null
              return (
                <Button
                  key={pNum}
                  variant={pNum === page ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setPage(pNum)}
                >
                  {pNum}
                </Button>
              )
            })}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
