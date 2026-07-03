import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Calendar, CalendarDays, Plus, X, Clock,
  AlertCircle, CheckCircle2, Ban, FileText
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Input from '@/components/ui/Input';
import { doctorApi } from '@/services/api';
import { cn, formatDate } from '@/lib/utils';

const getLeaveStatusVariant = (status: string) => {
  switch (status) {
    case 'APPROVED':
      return 'success' as const;
    case 'REJECTED':
      return 'danger' as const;
    case 'PENDING':
      return 'warning' as const;
    default:
      return 'default' as const;
  }
};

export default function LeavesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['doctor-leaves'],
    queryFn: () => doctorApi.getLeaves(),
  });

  const leaves = data?.data?.data || [];

  const applyMutation = useMutation({
    mutationFn: (leaveData: any) => doctorApi.applyLeave(leaveData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doctor-leaves'] });
      setShowForm(false);
      setStartDate('');
      setEndDate('');
      setReason('');
      setFormError('');
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.message || 'Failed to apply leave');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => doctorApi.cancelLeave(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doctor-leaves'] });
    },
  });

  const handleApplyLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      setFormError('Please select both start and end dates');
      return;
    }
    if (new Date(startDate) > new Date(endDate)) {
      setFormError('Start date must be before end date');
      return;
    }
    applyMutation.mutate({ startDate, endDate, reason });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500">
            <CalendarDays className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">Leave Management</h1>
            <p className="text-text-secondary text-sm mt-1">
              Apply for leave and view your leave history
            </p>
          </div>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" /> Apply Leave
        </Button>
      </div>

      {/* Leave form */}
      {showForm && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          className="overflow-hidden"
        >
          <Card className="mb-6">
            <form onSubmit={handleApplyLeave}>
              <CardHeader>
                <h2 className="font-semibold text-text-primary">Apply for Leave</h2>
              </CardHeader>
              <CardContent className="space-y-4">
                {formError && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-sm text-danger">
                    <AlertCircle className="h-4 w-4" />
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      min={startDate || new Date().toISOString().split('T')[0]}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">
                    Reason for Leave
                  </label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Describe the reason for your leave..."
                    rows={3}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </CardContent>
              <CardFooter className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setShowForm(false);
                    setFormError('');
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={applyMutation.isPending}>
                  <CalendarDays className="h-4 w-4" /> Apply
                </Button>
              </CardFooter>
            </form>
          </Card>
        </motion.div>
      )}

      {/* Leave list */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-gray-800 rounded-xl border border-border p-5 animate-pulse"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-gray-700" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : leaves.length === 0 ? (
        <div className="text-center py-16">
          <CalendarDays className="h-16 w-16 text-text-muted mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text-primary">No leave requests</h3>
          <p className="text-text-muted text-sm mt-1">
            You haven't applied for any leave yet
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {leaves.map((leave: any, i: number) => (
            <motion.div
              key={leave.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          'p-2.5 rounded-xl',
                          leave.status === 'APPROVED'
                            ? 'bg-green-50 dark:bg-green-900/20 text-green-500'
                            : leave.status === 'REJECTED'
                            ? 'bg-red-50 dark:bg-red-900/20 text-red-500'
                            : 'bg-amber-50 dark:bg-amber-900/20 text-amber-500'
                        )}
                      >
                        {leave.status === 'APPROVED' ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : leave.status === 'REJECTED' ? (
                          <Ban className="h-5 w-5" />
                        ) : (
                          <Clock className="h-5 w-5" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-text-primary">
                            {formatDate(leave.startDate)}
                          </span>
                          <span className="text-text-muted text-sm">to</span>
                          <span className="font-semibold text-text-primary">
                            {formatDate(leave.endDate)}
                          </span>
                        </div>
                        {leave.reason && (
                          <p className="text-sm text-text-secondary mt-1">{leave.reason}</p>
                        )}
                        <div className="flex items-center gap-2 mt-1 text-xs text-text-muted">
                          <Calendar className="h-3 w-3" />
                          Applied on {formatDate(leave.createdAt || leave.appliedAt)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={getLeaveStatusVariant(leave.status)}>
                        {leave.status}
                      </Badge>
                      {leave.status === 'PENDING' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => cancelMutation.mutate(leave.id)}
                          loading={cancelMutation.isPending}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
