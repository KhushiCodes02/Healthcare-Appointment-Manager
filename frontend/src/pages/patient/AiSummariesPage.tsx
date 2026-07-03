import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, ChevronDown, ChevronUp, AlertTriangle, Lightbulb,
  ClipboardList, MessageSquare, Utensils, Activity, AlertCircle,
  HelpCircle, Stethoscope, Calendar, FileText
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { patientApi } from '@/services/api';
import { cn, formatDate } from '@/lib/utils';

interface AiSummary {
  id: string;
  appointmentId?: string;
  date: string;
  doctorName: string;
  type: 'PRE_VISIT' | 'POST_VISIT';
  preVisit?: {
    urgencyLevel: string;
    chiefComplaint: string;
    possibleConcerns: string[];
    suggestedQuestions: string[];
  };
  postVisit?: {
    explanation: string;
    medicationSchedule: string;
    dietLifestyleTips: string[];
    warningSigns: string[];
  };
  createdAt: string;
}

export default function AiSummariesPage() {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['ai-summaries'],
    queryFn: () => patientApi.getAiSummaries(),
  });

  const summaries: AiSummary[] = data?.data?.data || [];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        <div className="h-4 w-64 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-6" />
        {[1, 2, 3].map(i => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-border p-5 animate-pulse">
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
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500">
          <Brain className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">AI Summaries</h1>
          <p className="text-text-secondary text-sm mt-1">Smart insights from your visits</p>
        </div>
      </div>

      {summaries.length === 0 ? (
        <div className="text-center py-16">
          <Brain className="h-16 w-16 text-text-muted mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text-primary">No summaries yet</h3>
          <p className="text-text-muted text-sm mt-1">
            AI summaries will appear here after your appointments
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {summaries.map((summary, i) => (
            <motion.div
              key={summary.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <Card>
                <button
                  onClick={() => setExpandedId(expandedId === summary.id ? null : summary.id)}
                  className="w-full text-left"
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3 flex-1">
                        <div className={cn(
                          'p-2.5 rounded-xl',
                          summary.type === 'PRE_VISIT'
                            ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-500'
                            : 'bg-pink-50 dark:bg-pink-900/20 text-pink-500'
                        )}>
                          {summary.type === 'PRE_VISIT'
                            ? <ClipboardList className="h-5 w-5" />
                            : <FileText className="h-5 w-5" />
                          }
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-text-primary">
                              {summary.type === 'PRE_VISIT' ? 'Pre-Visit Summary' : 'Post-Visit Summary'}
                            </h3>
                            <Badge variant={summary.type === 'PRE_VISIT' ? 'info' : 'success'}>
                              {summary.type === 'PRE_VISIT' ? 'Pre-Visit' : 'Post-Visit'}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {formatDate(summary.date || summary.createdAt)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Stethoscope className="h-3.5 w-3.5" />
                              Dr. {summary.doctorName}
                            </span>
                          </div>

                          {/* Preview */}
                          {summary.type === 'PRE_VISIT' && summary.preVisit && (
                            <div className="mt-2 flex items-center gap-2 text-sm">
                              <AlertTriangle className={cn(
                                'h-4 w-4',
                                summary.preVisit.urgencyLevel === 'high' ? 'text-danger' :
                                summary.preVisit.urgencyLevel === 'medium' ? 'text-warning' : 'text-success'
                              )} />
                              <span className="text-text-secondary capitalize">
                                {summary.preVisit.urgencyLevel} urgency
                              </span>
                              <span className="text-text-muted">&middot;</span>
                              <span className="text-text-muted truncate max-w-[200px]">
                                {summary.preVisit.chiefComplaint}
                              </span>
                            </div>
                          )}
                          {summary.type === 'POST_VISIT' && summary.postVisit && (
                            <p className="text-sm text-text-muted mt-2 line-clamp-1">
                              {summary.postVisit.explanation}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-text-muted mt-1">
                        {expandedId === summary.id ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                      </div>
                    </div>
                  </CardContent>
                </button>

                <AnimatePresence>
                  {expandedId === summary.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 border-t border-border">
                        {summary.type === 'PRE_VISIT' && summary.preVisit && (
                          <div className="pt-4 space-y-4">
                            {/* Urgency */}
                            <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50">
                              <AlertTriangle className={cn(
                                'h-5 w-5',
                                summary.preVisit.urgencyLevel === 'high' ? 'text-danger' :
                                summary.preVisit.urgencyLevel === 'medium' ? 'text-warning' : 'text-success'
                              )} />
                              <div>
                                <p className="text-sm font-medium text-text-primary">Urgency Level</p>
                                <p className="text-sm text-text-secondary capitalize">{summary.preVisit.urgencyLevel}</p>
                              </div>
                            </div>

                            {/* Chief complaint */}
                            <div>
                              <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-1 flex items-center gap-1">
                                <AlertCircle className="h-3.5 w-3.5" /> Chief Complaint
                              </p>
                              <p className="text-sm text-text-primary">{summary.preVisit.chiefComplaint}</p>
                            </div>

                            {/* Possible concerns */}
                            <div>
                              <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2 flex items-center gap-1">
                                <HelpCircle className="h-3.5 w-3.5" /> Possible Concerns
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {summary.preVisit.possibleConcerns.map((concern, ci) => (
                                  <span key={ci} className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-xs">
                                    {concern}
                                  </span>
                                ))}
                              </div>
                            </div>

                            {/* Suggested questions */}
                            <div>
                              <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2 flex items-center gap-1">
                                <MessageSquare className="h-3.5 w-3.5" /> Suggested Questions for Doctor
                              </p>
                              <ul className="space-y-1.5">
                                {summary.preVisit.suggestedQuestions.map((q, qi) => (
                                  <li key={qi} className="flex items-start gap-2 text-sm text-text-secondary">
                                    <span className="text-primary mt-1">•</span>
                                    {q}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}

                        {summary.type === 'POST_VISIT' && summary.postVisit && (
                          <div className="pt-4 space-y-4">
                            {/* Explanation */}
                            <div>
                              <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-1 flex items-center gap-1">
                                <Lightbulb className="h-3.5 w-3.5" /> Explanation
                              </p>
                              <p className="text-sm text-text-primary">{summary.postVisit.explanation}</p>
                            </div>

                            {/* Medication schedule */}
                            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800">
                              <p className="text-xs font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                                <ClipboardList className="h-3.5 w-3.5" /> Medication Schedule
                              </p>
                              <p className="text-sm text-blue-800 dark:text-blue-200">{summary.postVisit.medicationSchedule}</p>
                            </div>

                            {/* Diet & lifestyle */}
                            <div>
                              <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2 flex items-center gap-1">
                                <Utensils className="h-3.5 w-3.5" /> Diet & Lifestyle Tips
                              </p>
                              <ul className="space-y-1.5">
                                {summary.postVisit.dietLifestyleTips.map((tip, ti) => (
                                  <li key={ti} className="flex items-start gap-2 text-sm text-text-secondary">
                                    <span className="text-green-500 mt-1">•</span>
                                    {tip}
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Warning signs */}
                            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800">
                              <p className="text-xs font-medium text-red-600 dark:text-red-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                                <AlertTriangle className="h-3.5 w-3.5" /> Warning Signs
                              </p>
                              <ul className="space-y-1">
                                {summary.postVisit.warningSigns.map((sign, si) => (
                                  <li key={si} className="flex items-start gap-2 text-sm text-red-700 dark:text-red-300">
                                    <span className="mt-1">⚠</span>
                                    {sign}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
