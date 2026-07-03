import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Clock, Save, Info, ToggleLeft, ToggleRight,
  Sun, AlertCircle, CheckCircle2
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/Card';
import { doctorApi } from '@/services/api';
import { cn, getDayName } from '@/lib/utils';

const DAYS = [0, 1, 2, 3, 4, 5, 6];

interface DaySchedule {
  day: number;
  active: boolean;
  startTime: string;
  endTime: string;
}

const defaultSchedule: DaySchedule[] = DAYS.map((day) => ({
  day,
  active: day !== 0,
  startTime: '09:00',
  endTime: '17:00',
}));

export default function AvailabilityPage() {
  const queryClient = useQueryClient();
  const [schedule, setSchedule] = useState<DaySchedule[]>(defaultSchedule);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['doctor-availability'],
    queryFn: () => doctorApi.getAvailability(),
  });

  useEffect(() => {
    if (data?.data?.data) {
      const apiData = data.data.data;
      if (Array.isArray(apiData)) {
        setSchedule(
          DAYS.map((day) => {
            const existing = apiData.find((d: any) => d.dayOfWeek === day);
            return existing
              ? {
                  day,
                  active: existing.isActive ?? true,
                  startTime: existing.startTime || '09:00',
                  endTime: existing.endTime || '17:00',
                }
              : {
                  day,
                  active: day !== 0,
                  startTime: '09:00',
                  endTime: '17:00',
                };
          })
        );
      }
    }
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: (data: { availabilities: { dayOfWeek: number; startTime: string; endTime: string; isActive: boolean }[] }) =>
      doctorApi.setAvailability(data),
    onSuccess: () => {
      setSuccessMsg('Availability updated successfully!');
      setErrorMsg('');
      queryClient.invalidateQueries({ queryKey: ['doctor-availability'] });
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to update availability');
      setSuccessMsg('');
    },
  });

  const toggleDay = (day: number) => {
    setSchedule((prev) =>
      prev.map((d) => (d.day === day ? { ...d, active: !d.active } : d))
    );
  };

  const updateTime = (
    day: number,
    field: 'startTime' | 'endTime',
    value: string
  ) => {
    setSchedule((prev) =>
      prev.map((d) => (d.day === day ? { ...d, [field]: value } : d))
    );
  };

  const handleSave = () => {
    updateMutation.mutate({
      availabilities: schedule.map((s) => ({
        dayOfWeek: s.day,
        startTime: s.startTime,
        endTime: s.endTime,
        isActive: s.active,
      })),
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500">
          <Clock className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Weekly Availability</h1>
          <p className="text-text-secondary text-sm mt-1">
            Set your working hours for each day of the week
          </p>
        </div>
      </div>

      <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 flex items-start gap-3">
        <Info className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700 dark:text-blue-300">
          <p className="font-medium">Slot Duration: 30 minutes</p>
          <p className="mt-1 text-blue-600 dark:text-blue-400">
            Appointments will be created in 30-minute slots between your start and end times.
            Patients can book any available slot.
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
          <CheckCircle2 className="h-4 w-4" />
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="h-4 w-4" />
          {errorMsg}
        </div>
      )}

      {isLoading ? (
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-16 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse" />
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <h2 className="font-semibold text-text-primary">Weekly Schedule</h2>
          </CardHeader>
          <CardContent className="space-y-3 p-6">
            {schedule.map((day) => (
              <div
                key={day.day}
                className={cn(
                  'flex items-center gap-4 p-4 rounded-lg transition-colors',
                  day.active
                    ? 'bg-gray-50 dark:bg-gray-700/50'
                    : 'bg-gray-100/50 dark:bg-gray-800/50 opacity-60'
                )}
              >
                <button
                  onClick={() => toggleDay(day.day)}
                  className="text-text-muted hover:text-primary transition-colors"
                  title={day.active ? 'Disable' : 'Enable'}
                >
                  {day.active ? (
                    <ToggleRight className="h-6 w-6 text-primary" />
                  ) : (
                    <ToggleLeft className="h-6 w-6" />
                  )}
                </button>

                <div className="flex items-center gap-2 w-32">
                  <Sun className="h-4 w-4 text-text-muted" />
                  <span className="font-medium text-text-primary text-sm">
                    {getDayName(day.day)}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-1">
                  <input
                    type="time"
                    value={day.startTime}
                    onChange={(e) => updateTime(day.day, 'startTime', e.target.value)}
                    disabled={!day.active}
                    className="px-3 py-1.5 rounded-lg border border-border bg-white dark:bg-gray-700 text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                  />
                  <span className="text-text-muted text-sm">to</span>
                  <input
                    type="time"
                    value={day.endTime}
                    onChange={(e) => updateTime(day.day, 'endTime', e.target.value)}
                    disabled={!day.active}
                    className="px-3 py-1.5 rounded-lg border border-border bg-white dark:bg-gray-700 text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                  />
                </div>
              </div>
            ))}
          </CardContent>
          <CardFooter className="flex justify-end">
            <Button
              onClick={handleSave}
              loading={updateMutation.isPending}
            >
              <Save className="h-4 w-4" /> Save Availability
            </Button>
          </CardFooter>
        </Card>
      )}
    </motion.div>
  );
}
