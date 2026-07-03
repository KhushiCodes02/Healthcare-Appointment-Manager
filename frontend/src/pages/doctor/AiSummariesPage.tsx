import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, ChevronDown, ChevronUp, AlertTriangle, Lightbulb,
  ClipboardList, MessageSquare, Activity, AlertCircle,
  HelpCircle, Stethoscope, Calendar, FileText, RefreshCw,
  Filter
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { appointmentApi, prescriptionApi } from '@/services/api';
import { cn, formatDate, formatTime } from '@/lib/utils';

interface AiSummary {
  id: string;
  appointmentId: string;
  date: string;
  time?: string;
  patientName: string;
  symptoms?: string;
  preVisit?: {
    urgencyLevel: string;
    chiefComplaint: string;
    possibleConcerns: string[];
    suggestedQuestions: string[];
  };
  createdAt: string;
}

export default function AiSummariesPage() {
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [generatingId, setGeneratingId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['doctor-appointments-summaries'],
    queryFn: () => appointmentApi.getDoctorAppointments({ limit: 50 }),
  });

  const appointments = data?.data?.data || [];
  const summaries = appointments.filter((a: any) => a.aiSummary || a.preVisitSummary);

  const generateMutation = useMutation({
    mutationFn: (appointmentId: string) =>
      prescriptionApi.generateAiSummary(appointmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments-summaries'] });
      setGeneratingId(null);
    },
    onError: () => {
      setGeneratingId(null);
    },
  });

  const handleGenerate = (appointmentId: string) => {
    setGeneratingId(appointmentId);
    generateMutation.mutate(appointmentId);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500">
          <Brain className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">AI Summaries</h1>
          <p className="text-text-secondary text-sm mt-1">
            AI-generated pre-visit summaries for your appointments
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-gray-800 rounded-xl border border-border p-5 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-gray-700" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : summaries.length === 0 ? (
        <div className="text-center py-16">
          <Brain className="h-16 w-16 text-text-muted mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text-primary">No AI summaries yet</h3>
          <p className="text-text-muted text-sm mt-1">
            AI summaries will appear here once generated for appointments
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {summaries.map((appt: any, i: number) => {
            const summary = appt.preVisitSummary || appt.aiSummary;
            const hasSummary = !!summary;

            return (
              <motion.div
                key={appt.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
              >
                <Card>
                  <button
                    onClick={() =>
                      setExpandedId(expandedId === appt.id ? null : appt.id)
                    }
                    className="w-full text-left"
                  >
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3 flex-1">
                          <div
                            className={cn(
                              'p-2.5 rounded-xl',
                              hasSummary
                                ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-500'
                                : 'bg-gray-100 dark:bg-gray-700 text-text-muted'
                            )}
                          >
                            {hasSummary ? (
                              <ClipboardList className="h-5 w-5" />
                            ) : (
                              <FileText className="h-5 w-5" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-text-primary">
                                {appt.patient?.user?.name || appt.patient?.name || 'Unknown Patient'}
                              </h3>
                              <Badge variant={hasSummary ? 'info' : 'default'}>
                                {hasSummary ? 'Summary Ready' : 'No Summary'}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" />
                                {formatDate(appt.slotDate)}
                              </span>
                              <span className="flex items-center gap-1">
                                <Stethoscope className="h-3.5 w-3.5" />
                                {formatTime(appt.slotTime)}
                              </span>
                            </div>
                            {appt.symptoms && (
                              <p className="text-sm text-text-muted mt-2 line-clamp-1">
                                "{appt.symptoms}"
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-text-muted mt-1">
                          {expandedId === appt.id ? (
                            <ChevronUp className="h-5 w-5" />
                          ) : (
                            <ChevronDown className="h-5 w-5" />
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </button>

                  <AnimatePresence>
                    {expandedId === appt.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-5 border-t border-border">
                          {summary && summary.urgencyLevel ? (
                            <div className="pt-4 space-y-4">
                              <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50">
                                <AlertTriangle
                                  className={cn(
                                    'h-5 w-5',
                                    summary.urgencyLevel === 'high'
                                      ? 'text-danger'
                                      : summary.urgencyLevel === 'medium'
                                      ? 'text-amber-500'
                                      : 'text-green-500'
                                  )}
                                />
                                <div>
                                  <p className="text-sm font-medium text-text-primary">
                                    Urgency Level
                                  </p>
                                  <p className="text-sm text-text-secondary capitalize">
                                    {summary.urgencyLevel}
                                  </p>
                                </div>
                              </div>

                              <div>
                                <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-1 flex items-center gap-1">
                                  <AlertCircle className="h-3.5 w-3.5" /> Chief Complaint
                                </p>
                                <p className="text-sm text-text-primary">
                                  {summary.chiefComplaint}
                                </p>
                              </div>

                              {summary.possibleConcerns && (
                                <div>
                                  <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2 flex items-center gap-1">
                                    <HelpCircle className="h-3.5 w-3.5" /> Possible Concerns
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {summary.possibleConcerns.map(
                                      (concern: string, ci: number) => (
                                        <span
                                          key={ci}
                                          className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-xs"
                                        >
                                          {concern}
                                        </span>
                                      )
                                    )}
                                  </div>
                                </div>
                              )}

                              {summary.suggestedQuestions && (
                                <div>
                                  <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2 flex items-center gap-1">
                                    <MessageSquare className="h-3.5 w-3.5" /> Suggested Questions
                                  </p>
                                  <ul className="space-y-1.5">
                                    {summary.suggestedQuestions.map(
                                      (q: string, qi: number) => (
                                        <li
                                          key={qi}
                                          className="flex items-start gap-2 text-sm text-text-secondary"
                                        >
                                          <span className="text-primary mt-1">•</span>
                                          {q}
                                        </li>
                                      )
                                    )}
                                  </ul>
                                </div>
                              )}
                            </div>
                          ) : summary && typeof summary === 'string' ? (
                            <div className="pt-4">
                              <p className="text-sm text-text-primary">{summary}</p>
                            </div>
                          ) : (
                            <div className="pt-4 text-center py-6">
                              <p className="text-text-muted text-sm mb-3">
                                No AI summary available for this appointment.
                              </p>
                            </div>
                          )}

                          <div className="pt-4 flex justify-end">
                            <Button
                              size="sm"
                              variant="outline"
                              loading={generatingId === appt.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleGenerate(appt.id);
                              }}
                            >
                              <RefreshCw className="h-4 w-4" />
                              {hasSummary ? 'Regenerate' : 'Generate'} Summary
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
