import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Stethoscope, Calendar, Clock, ChevronLeft, ChevronRight,
  Check, AlertCircle, FileText, DollarSign, Star, User
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { publicApi, appointmentApi } from '@/services/api';
import { cn, formatDate, formatTime, getInitials } from '@/lib/utils';

interface Doctor {
  id: string;
  user: { name: string };
  specialization: { name: string };
  consultationFee: number;
  experience: number;
  rating: number;
}

const STEPS = ['Doctor', 'Date & Time', 'Symptoms', 'Confirm'];

export default function BookAppointmentPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  // Step 1 state
  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);

  // Step 2 state
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Step 3 state
  const [symptoms, setSymptoms] = useState('');
  const [severity, setSeverity] = useState('moderate');
  const [duration, setDuration] = useState('');

  const [error, setError] = useState('');

  const { data: doctorsData } = useQuery({
    queryKey: ['doctors', search, specialization],
    queryFn: () => publicApi.getDoctors({ search, specialization }),
  });

  const { data: specializationsData } = useQuery({
    queryKey: ['specializations'],
    queryFn: () => publicApi.getSpecializations(),
  });

  const doctors = doctorsData?.data?.data || [];
  const specializations = specializationsData?.data?.data || [];

  // Load slots when doctor and date are selected
  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      setLoadingSlots(true);
      appointmentApi.getSlots({ doctorId: selectedDoctor.id, date: selectedDate })
        .then((res) => {
          const result = res.data?.data;
          setAvailableSlots(Array.isArray(result?.slots) ? result.slots : []);
        })
        .catch(() => setAvailableSlots([]))
        .finally(() => setLoadingSlots(false));
    }
  }, [selectedDoctor, selectedDate]);

  const bookMutation = useMutation({
    mutationFn: () => appointmentApi.book({
      doctorId: selectedDoctor?.id,
      slotDate: selectedDate,
      slotTime: selectedTime,
      reason: symptoms,
    }),
    onSuccess: () => {
      // Submit symptoms separately if needed
      navigate('/patient/appointments');
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Booking failed');
    },
  });

  const canProceed = () => {
    switch (step) {
      case 0: return !!selectedDoctor;
      case 1: return !!selectedDate && !!selectedTime;
      case 2: return symptoms.trim().length > 0;
      case 3: return true;
      default: return false;
    }
  };

  const handleNext = () => {
    if (!canProceed()) return;
    setError('');
    if (step === 3) {
      bookMutation.mutate();
    } else {
      setStep(s => s + 1);
    }
  };

  const getTodayString = () => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  };

  const getMinDate = () => getTodayString();
  const getMaxDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-text-primary mb-1">Book Appointment</h1>
      <p className="text-text-secondary text-sm mb-6">Schedule a new appointment with a doctor</p>

      {/* Progress indicator */}
      <div className="flex items-center justify-between mb-8">
        {STEPS.map((label, i) => (
          <div key={i} className="flex items-center flex-1">
            <div className="flex items-center gap-2">
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors',
                i < step ? 'bg-green-500 text-white' :
                i === step ? 'bg-primary text-white' :
                'bg-gray-200 dark:bg-gray-700 text-text-muted'
              )}>
                {i < step ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <span className={cn(
                'text-sm hidden sm:inline',
                i <= step ? 'text-text-primary font-medium' : 'text-text-muted'
              )}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={cn(
                'flex-1 h-0.5 mx-2',
                i < step ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-700'
              )} />
            )}
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-danger">
          {error}
        </div>
      )}

      <Card>
        <CardContent className="p-6">
          <AnimatePresence mode="wait">
            {/* Step 1: Select Doctor */}
            {step === 0 && (
              <motion.div key="step0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-lg font-semibold text-text-primary mb-4">Select Doctor</h2>

                <div className="flex gap-3 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                    <input
                      type="text"
                      placeholder="Search doctors..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <select
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">All</option>
                    {specializations.map((s: any) => (
                      <option key={s.name} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {doctors.map((doc: Doctor) => (
                    <button
                      key={doc.id}
                      onClick={() => setSelectedDoctor(doc)}
                      className={cn(
                        'w-full text-left p-4 rounded-xl border transition-all',
                        selectedDoctor?.id === doc.id
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0">
                          {getInitials(doc.user.name)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-text-primary">Dr. {doc.user.name}</p>
                          <p className="text-sm text-text-secondary">{doc.specialization.name}</p>
                          <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                            <span className="flex items-center gap-1"><Star className="h-3 w-3 text-yellow-500" /> {doc.rating?.toFixed(1)}</span>
                            <span>{doc.experience} yrs exp.</span>
                            <span className="font-medium text-primary">${doc.consultationFee}</span>
                          </div>
                        </div>
                        {selectedDoctor?.id === doc.id && (
                          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                            <Check className="h-3.5 w-3.5 text-white" />
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                  {doctors.length === 0 && (
                    <p className="text-center text-text-muted py-8">No doctors found</p>
                  )}
                </div>
              </motion.div>
            )}

            {/* Step 2: Date & Time */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-lg font-semibold text-text-primary mb-4">Pick Date & Time</h2>
                <p className="text-sm text-text-muted mb-4">
                  Dr. {selectedDoctor?.user.name} &middot; {selectedDoctor?.specialization.name}
                </p>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-text-secondary mb-2">Select Date</label>
                  <input
                    type="date"
                    value={selectedDate}
                    min={getMinDate()}
                    max={getMaxDate()}
                    onChange={(e) => { setSelectedDate(e.target.value); setSelectedTime(''); }}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                {selectedDate && (
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-2">Available Time Slots</label>
                    {loadingSlots ? (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {[1,2,3,4,5,6].map(i => (
                          <div key={i} className="h-10 rounded-lg bg-gray-200 dark:bg-gray-700 animate-pulse" />
                        ))}
                      </div>
                    ) : availableSlots.length > 0 ? (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {availableSlots.map((slot) => (
                          <button
                            key={slot}
                            onClick={() => setSelectedTime(slot)}
                            className={cn(
                              'py-2 px-3 rounded-lg text-sm font-medium transition-all border',
                              selectedTime === slot
                                ? 'bg-primary text-white border-primary'
                                : 'bg-white dark:bg-gray-800 border-border hover:border-primary text-text-primary'
                            )}
                          >
                            {formatTime(slot)}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-text-muted text-sm py-4 text-center">No available slots for this date</p>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* Step 3: Symptoms */}
            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-lg font-semibold text-text-primary mb-4">Describe Your Symptoms</h2>
                <p className="text-sm text-text-muted mb-4">
                  Dr. {selectedDoctor?.user.name} &middot; {formatDate(selectedDate)} at {formatTime(selectedTime)}
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">Symptoms Description</label>
                    <textarea
                      placeholder="Describe what you're experiencing..."
                      value={symptoms}
                      onChange={(e) => setSymptoms(e.target.value)}
                      rows={4}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-2">Severity</label>
                    <div className="flex gap-2">
                      {[
                        { value: 'mild', label: 'Mild', color: 'bg-green-100 text-green-700 border-green-300 dark:bg-green-900/30 dark:text-green-300' },
                        { value: 'moderate', label: 'Moderate', color: 'bg-yellow-100 text-yellow-700 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-300' },
                        { value: 'severe', label: 'Severe', color: 'bg-orange-100 text-orange-700 border-orange-300 dark:bg-orange-900/30 dark:text-orange-300' },
                        { value: 'emergency', label: 'Emergency', color: 'bg-red-100 text-red-700 border-red-300 dark:bg-red-900/30 dark:text-red-300' },
                      ].map((s) => (
                        <button
                          key={s.value}
                          onClick={() => setSeverity(s.value)}
                          className={cn(
                            'px-4 py-2 rounded-lg text-sm font-medium border transition-all',
                            severity === s.value ? s.color : 'bg-white dark:bg-gray-800 border-border text-text-secondary hover:border-primary'
                          )}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">Duration (how long have you had these symptoms?)</label>
                    <input
                      type="text"
                      placeholder="e.g., 3 days, 2 weeks, 1 month"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 4: Confirm */}
            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-lg font-semibold text-text-primary mb-4">Confirm Appointment</h2>

                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                    <h3 className="font-medium text-text-primary mb-2">Doctor Details</h3>
                    <p className="text-text-primary">Dr. {selectedDoctor?.user.name}</p>
                    <p className="text-sm text-text-secondary">{selectedDoctor?.specialization.name}</p>
                    <p className="text-sm text-text-muted">{selectedDoctor?.experience} years experience</p>
                  </div>

                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                    <h3 className="font-medium text-text-primary mb-2">Schedule</h3>
                    <p className="text-sm text-text-primary">{formatDate(selectedDate)}</p>
                    <p className="text-sm text-text-secondary">{formatTime(selectedTime)}</p>
                  </div>

                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                    <h3 className="font-medium text-text-primary mb-2">Symptoms</h3>
                    <p className="text-sm text-text-primary">{symptoms}</p>
                    <div className="flex gap-2 mt-2">
                      <Badge variant={severity === 'mild' ? 'success' : severity === 'severe' ? 'danger' : 'warning'}>
                        {severity}
                      </Badge>
                      {duration && <Badge>{duration}</Badge>}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 flex justify-between items-center">
                    <span className="font-medium text-text-primary">Consultation Fee</span>
                    <span className="text-xl font-bold text-primary">${selectedDoctor?.consultationFee}</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>

        <CardFooter className="flex justify-between">
          <Button
            variant="ghost"
            onClick={() => step === 0 ? navigate('/patient/dashboard') : setStep(s => s - 1)}
          >
            <ChevronLeft className="h-4 w-4" /> {step === 0 ? 'Cancel' : 'Back'}
          </Button>
          <Button
            onClick={handleNext}
            disabled={!canProceed()}
            loading={step === 3 && bookMutation.isPending}
          >
            {step === 3 ? 'Confirm & Book' : 'Next'} <ChevronRight className="h-4 w-4" />
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
