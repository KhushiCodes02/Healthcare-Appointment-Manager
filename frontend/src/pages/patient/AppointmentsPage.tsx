import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, Clock, User, ChevronDown, ChevronUp, X, AlertCircle,
  FileText, Activity, RefreshCw, Download, Stethoscope
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { appointmentApi, prescriptionApi } from '@/services/api';
import { cn, formatDate, formatTime, getStatusColor } from '@/lib/utils';

const PAGE_SIZE = 5;

export default function AppointmentsPage() {
  const [tab, setTab] = useState<'UPCOMING' | 'PAST' | 'CANCELLED'>('UPCOMING');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelModal, setShowCancelModal] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const statusMap: Record<string, string> = {
    UPCOMING: 'CONFIRMED,PENDING',
    PAST: 'COMPLETED',
    CANCELLED: 'CANCELLED',
  };

  const { data, isLoading } = useQuery({
    queryKey: ['appointments', tab, page],
    queryFn: () => appointmentApi.getPatientAppointments({
      status: statusMap[tab],
      page,
      limit: PAGE_SIZE,
    }),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => appointmentApi.cancel(id, cancelReason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      setShowCancelModal(null);
      setCancelReason('');
    },
  });

  const appointments = data?.data?.data || [];
  const totalPages = Math.ceil((data?.data?.total || 0) / PAGE_SIZE);

  const handleDownloadPrescription = async (appointmentId: string) => {
    try {
      const { data } = await prescriptionApi.getAiSummary(appointmentId);
      // In a real app, this would be a PDF download
      alert('Prescription download started (mock)');
    } catch (err) {
      console.error('Failed to download prescription');
    }
  };

  const Skeleton = () => (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-border p-5 animate-pulse">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-gray-700" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/4" />
            </div>
            <div className="h-6 w-20 bg-gray-200 dark:bg-gray-700 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">My Appointments</h1>
        <p className="text-text-secondary text-sm mt-1">View and manage your appointments</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg w-fit">
        {(['UPCOMING', 'PAST', 'CANCELLED'] as const).map((t) => (
          <button
            key={t}
            onClick={() => { setTab(t); setPage(1); }}
            className={cn(
              'px-4 py-2 rounded-md text-sm font-medium transition-all',
              tab === t
                ? 'bg-white dark:bg-gray-700 text-text-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
            )}
          >
            {t.charAt(0) + t.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* List */}
      {isLoading ? (
        <Skeleton />
      ) : appointments.length === 0 ? (
        <div className="text-center py-16">
          <Calendar className="h-16 w-16 text-text-muted mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text-primary mb-1">No appointments found</h3>
          <p className="text-text-muted text-sm">There are no {tab.toLowerCase()} appointments to show.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt: any, i: number) => (
            <motion.div
              key={appt.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0">
                        {appt.doctor?.user?.name?.[0] || 'D'}
                      </div>
                      <div>
                        <h3 className="font-semibold text-text-primary">Dr. {appt.doctor?.user?.name || 'Unknown'}</h3>
                        <p className="text-sm text-text-secondary">{appt.doctor?.specialization?.name || 'General'}</p>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-text-muted">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" /> {formatDate(appt.slotDate)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" /> {formatTime(appt.slotTime)}
                          </span>
                        </div>
                        {appt.symptoms && (
                          <p className="text-sm text-text-muted mt-2 italic line-clamp-1">
                            "{appt.symptoms}"
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-medium', getStatusColor(appt.status))}>
                        {appt.status}
                      </span>
                      <button
                        onClick={() => setExpandedId(expandedId === appt.id ? null : appt.id)}
                        className="text-text-muted hover:text-text-primary transition-colors"
                      >
                        {expandedId === appt.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded details */}
                  <AnimatePresence>
                    {expandedId === appt.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-4 pt-4 border-t border-border space-y-3">
                          {appt.symptoms && (
                            <div>
                              <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-1">Symptoms</p>
                              <p className="text-sm text-text-primary">{appt.symptoms}</p>
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2">
                            {appt.status === 'COMPLETED' && (
                              <>
                                <Button size="sm" variant="outline" onClick={() => handleDownloadPrescription(appt.id)}>
                                  <Download className="h-4 w-4" /> Prescription
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => alert('Loading AI summary...')}>
                                  <Activity className="h-4 w-4" /> AI Summary
                                </Button>
                              </>
                            )}
                            {appt.status === 'CONFIRMED' && (
                              <>
                                <Button size="sm" variant="danger" onClick={() => setShowCancelModal(appt.id)}>
                                  <X className="h-4 w-4" /> Cancel
                                </Button>
                                <Button size="sm" variant="outline">
                                  <RefreshCw className="h-4 w-4" /> Reschedule
                                </Button>
                              </>
                            )}
                            {appt.status === 'PENDING' && (
                              <>
                                <Button size="sm" variant="danger" onClick={() => setShowCancelModal(appt.id)}>
                                  <X className="h-4 w-4" /> Cancel
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-6">
              <Button
                size="sm"
                variant="outline"
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={cn(
                    'w-8 h-8 rounded-lg text-sm font-medium transition-colors',
                    page === p
                      ? 'bg-primary text-white'
                      : 'text-text-secondary hover:bg-gray-100 dark:hover:bg-gray-700'
                  )}
                >
                  {p}
                </button>
              ))}
              <Button
                size="sm"
                variant="outline"
                disabled={page === totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Cancel modal */}
      <AnimatePresence>
        {showCancelModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => setShowCancelModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md shadow-xl"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-full">
                  <AlertCircle className="h-5 w-5 text-danger" />
                </div>
                <h3 className="font-semibold text-text-primary">Cancel Appointment</h3>
              </div>
              <p className="text-sm text-text-secondary mb-4">
                Are you sure you want to cancel this appointment? This action cannot be undone.
              </p>
              <textarea
                placeholder="Reason for cancellation (optional)"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-700 text-text-primary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary mb-4"
                rows={3}
              />
              <div className="flex gap-3 justify-end">
                <Button variant="ghost" onClick={() => setShowCancelModal(null)}>Keep</Button>
                <Button
                  variant="danger"
                  loading={cancelMutation.isPending}
                  onClick={() => showCancelModal && cancelMutation.mutate(showCancelModal)}
                >
                  Yes, Cancel
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
