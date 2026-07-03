import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Pill, Clock, CalendarDays, AlertCircle, CheckCircle2,
  Timer, RefreshCw, FlaskConical, Syringe
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { patientApi } from '@/services/api';
import { cn, formatDate } from '@/lib/utils';

interface Medication {
  id: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  timing: string;
  duration: string;
  notes?: string;
  status: 'ACTIVE' | 'COMPLETED';
  prescribedBy?: string;
  startDate?: string;
  endDate?: string;
}

export default function MedicationsPage() {
  const [showActive, setShowActive] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ['medications'],
    queryFn: () => patientApi.getMedications(),
  });

  const allMeds: Medication[] = data?.data?.data || [];
  const medications = allMeds.filter(m => showActive ? m.status === 'ACTIVE' : m.status === 'COMPLETED');

  const getMedIcon = (name: string) => {
    const icons = [Pill, FlaskConical, Syringe, Timer];
    return icons[name.length % icons.length];
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        <div className="h-4 w-64 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-6" />
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-border p-5 animate-pulse">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-gray-700" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Medications</h1>
        <p className="text-text-secondary text-sm mt-1">View your prescribed medications</p>
      </div>

      {/* Toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setShowActive(true)}
          className={cn(
            'px-4 py-2 rounded-lg text-sm font-medium transition-all',
            showActive
              ? 'bg-primary text-white shadow-sm'
              : 'bg-gray-100 dark:bg-gray-800 text-text-secondary hover:text-text-primary'
          )}
        >
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            Active
          </div>
        </button>
        <button
          onClick={() => setShowActive(false)}
          className={cn(
            'px-4 py-2 rounded-lg text-sm font-medium transition-all',
            !showActive
              ? 'bg-primary text-white shadow-sm'
              : 'bg-gray-100 dark:bg-gray-800 text-text-secondary hover:text-text-primary'
          )}
        >
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            Completed
          </div>
        </button>
      </div>

      {medications.length === 0 ? (
        <div className="text-center py-16">
          <Pill className="h-16 w-16 text-text-muted mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text-primary">
            No {showActive ? 'active' : 'completed'} medications
          </h3>
          <p className="text-text-muted text-sm mt-1">
            {showActive
              ? 'You don\'t have any active prescriptions right now.'
              : 'No completed medication history found.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {medications.map((med, i) => {
            const MedIcon = getMedIcon(med.medicineName);
            return (
              <motion.div
                key={med.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card>
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3">
                      <div className={cn(
                        'p-2.5 rounded-xl',
                        med.status === 'ACTIVE'
                          ? 'bg-green-50 dark:bg-green-900/20 text-green-500'
                          : 'bg-gray-100 dark:bg-gray-700 text-text-muted'
                      )}>
                        <MedIcon className="h-5 w-5" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-text-primary">{med.medicineName}</h3>
                            <p className="text-sm text-text-secondary">{med.dosage}</p>
                          </div>
                          <Badge variant={med.status === 'ACTIVE' ? 'success' : 'default'}>
                            {med.status}
                          </Badge>
                        </div>

                        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
                          <div className="flex items-center gap-1.5 text-xs text-text-muted">
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>{med.frequency}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-text-muted">
                            <Clock className="h-3.5 w-3.5" />
                            <span>{med.timing}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-text-muted">
                            <CalendarDays className="h-3.5 w-3.5" />
                            <span>{med.duration}</span>
                          </div>
                        </div>

                        {med.notes && (
                          <div className="mt-3 p-2.5 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-lg flex items-start gap-2">
                            <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-700 dark:text-amber-400">{med.notes}</p>
                          </div>
                        )}

                        {med.prescribedBy && (
                          <p className="text-xs text-text-muted mt-2">
                            Prescribed by Dr. {med.prescribedBy}
                            {med.startDate && ` • Started ${formatDate(med.startDate)}`}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
