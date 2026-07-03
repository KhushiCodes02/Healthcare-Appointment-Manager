import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, Clock, User, ChevronDown, ChevronUp, CheckCircle2,
  FileText, Activity, Pill, Stethoscope, AlertCircle,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { appointmentApi, prescriptionApi } from '@/services/api';
import { cn, formatDate, formatTime, getStatusColor } from '@/lib/utils';

const PAGE_SIZE = 6;

export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'TODAY' | 'UPCOMING' | 'PAST'>('TODAY');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const today = new Date().toISOString().split('T')[0];

  const getParams = () => {
    switch (tab) {
      case 'TODAY':
        return { date: today, page, limit: PAGE_SIZE };
      case 'UPCOMING':
        return { status: 'CONFIRMED,PENDING', page, limit: PAGE_SIZE };
      case 'PAST':
        return { status: 'COMPLETED,CANCELLED', page, limit: PAGE_SIZE };
      default:
        return { page, limit: PAGE_SIZE };
    }
  };

  const { data, isLoading } = useQuery({
    queryKey: ['doctor-appointments', tab, page],
    queryFn: () => appointmentApi.getDoctorAppointments(getParams()),
  });

  const completeMutation = useMutation({
    mutationFn: (id: string) => appointmentApi.complete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments'] });
    },
  });

  const appointments = data?.data?.data || [];
  const totalPages = Math.ceil((data?.data?.total || 0) / PAGE_SIZE);

  const tabs = ['TODAY', 'UPCOMING', 'PAST'] as const;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Appointments</h1>
        <p className="text-text-secondary text-sm mt-1">
          Manage all your patient appointments
        </p>
      </div>

      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg w-fit">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => {
              setTab(t);
              setPage(1);
            }}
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

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-gray-800 rounded-xl border border-border p-5 animate-pulse"
            >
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
      ) : appointments.length === 0 ? (
        <div className="text-center py-16">
          <Calendar className="h-16 w-16 text-text-muted mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text-primary mb-1">
            No {tab.toLowerCase()} appointments
          </h3>
          <p className="text-text-muted text-sm">
            {tab === 'TODAY'
              ? "You don't have any appointments scheduled for today."
              : tab === 'UPCOMING'
              ? 'No upcoming appointments found.'
              : 'No past appointments found.'}
          </p>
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
                        {(appt.patient?.user?.name?.[0] || appt.patient?.name?.[0] || 'P').toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-semibold text-text-primary">
                          {appt.patient?.user?.name || appt.patient?.name || 'Unknown'}
                        </h3>
                        <p className="text-sm text-text-secondary">
                          {appt.patient?.email || ''}
                        </p>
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
                      <span
                        className={cn(
                          'px-2.5 py-0.5 rounded-full text-xs font-medium',
                          getStatusColor(appt.status)
                        )}
                      >
                        {appt.status}
                      </span>
                      <button
                        onClick={() =>
                          setExpandedId(expandedId === appt.id ? null : appt.id)
                        }
                        className="text-text-muted hover:text-text-primary transition-colors"
                      >
                        {expandedId === appt.id ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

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
                              <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-1">
                                Symptoms
                              </p>
                              <p className="text-sm text-text-primary">{appt.symptoms}</p>
                            </div>
                          )}

                          {appt.patient && (
                            <div>
                              <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-1">
                                Patient Details
                              </p>
                              <div className="text-sm text-text-secondary space-y-1">
                                <p>
                                  Email: {appt.patient?.user?.email || appt.patient?.email || 'N/A'}
                                </p>
                                <p>
                                  Phone: {appt.patient?.user?.phone || appt.patient?.phone || 'N/A'}
                                </p>
                              </div>
                            </div>
                          )}

                          {appt.aiSummary && (
                            <div className="p-3 rounded-lg bg-purple-50 dark:bg-purple-900/10 border border-purple-200 dark:border-purple-800">
                              <p className="text-xs font-medium text-purple-600 dark:text-purple-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                                <Activity className="h-3.5 w-3.5" /> AI Summary
                              </p>
                              <p className="text-sm text-purple-700 dark:text-purple-300">
                                {appt.aiSummary}
                              </p>
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2">
                            {appt.status === 'CONFIRMED' && (
                              <Button
                                size="sm"
                                loading={completeMutation.isPending}
                                onClick={() => completeMutation.mutate(appt.id)}
                              >
                                <CheckCircle2 className="h-4 w-4" /> Complete
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => navigate(`/doctor/prescriptions?appointmentId=${appt.id}`)}
                            >
                              <Pill className="h-4 w-4" /> Prescription
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => navigate(`/doctor/ai-summaries?appointmentId=${appt.id}`)}
                            >
                              <Activity className="h-4 w-4" /> AI Summary
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                alert(
                                  `Symptoms: ${appt.symptoms || 'No symptoms recorded'}`
                                )
                              }
                            >
                              <Stethoscope className="h-4 w-4" /> Symptoms
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>
          ))}

          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-6">
              <Button
                size="sm"
                variant="outline"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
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
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
