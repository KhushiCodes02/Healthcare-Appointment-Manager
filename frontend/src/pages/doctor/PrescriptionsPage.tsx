import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Pill, Plus, Trash2, Save, Calendar, Clock,
  User, AlertCircle, CheckCircle2, FileText
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import { appointmentApi, prescriptionApi } from '@/services/api';
import { cn, formatDate, formatTime, getStatusColor } from '@/lib/utils';

interface Medicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

const emptyMedicine = (): Medicine => ({
  name: '',
  dosage: '',
  frequency: '',
  duration: '',
});

export default function PrescriptionsPage() {
  const queryClient = useQueryClient();

  const [selectedAppointmentId, setSelectedAppointmentId] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [followUpAdvice, setFollowUpAdvice] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [medicines, setMedicines] = useState<Medicine[]>([emptyMedicine()]);

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data: appointmentsData } = useQuery({
    queryKey: ['doctor-appointments-for-prescriptions'],
    queryFn: () => appointmentApi.getDoctorAppointments({ status: 'COMPLETED,CONFIRMED', limit: 100 }),
  });

  const appointments = appointmentsData?.data?.data || [];

  const createMutation = useMutation({
    mutationFn: (data: any) => prescriptionApi.create(data),
    onSuccess: () => {
      setSuccessMsg('Prescription created successfully!');
      setErrorMsg('');
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments-for-prescriptions'] });
      // Reset form
      setSelectedAppointmentId('');
      setDiagnosis('');
      setClinicalNotes('');
      setFollowUpAdvice('');
      setFollowUpDate('');
      setMedicines([emptyMedicine()]);
      setTimeout(() => setSuccessMsg(''), 4000);
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to create prescription');
      setSuccessMsg('');
    },
  });

  const addMedicine = () => {
    setMedicines((prev) => [...prev, emptyMedicine()]);
  };

  const removeMedicine = (index: number) => {
    setMedicines((prev) => prev.filter((_, i) => i !== index));
  };

  const updateMedicine = (
    index: number,
    field: keyof Medicine,
    value: string
  ) => {
    setMedicines((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: value } : m))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointmentId) {
      setErrorMsg('Please select an appointment');
      return;
    }
    if (!diagnosis.trim()) {
      setErrorMsg('Please enter a diagnosis');
      return;
    }

    const validMeds = medicines.filter((m) => m.name.trim());
    if (validMeds.length === 0) {
      setErrorMsg('Please add at least one medicine');
      return;
    }

    const payload = {
      appointmentId: selectedAppointmentId,
      diagnosis: diagnosis.trim(),
      clinicalNotes: clinicalNotes.trim(),
      medicines: validMeds,
      followUpAdvice: followUpAdvice.trim(),
      followUpDate: followUpDate || undefined,
    };

    createMutation.mutate(payload);
  };

  const selectedAppt = appointments.find(
    (a: any) => a.id === selectedAppointmentId
  );

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-green-500 to-teal-500">
          <Pill className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Create Prescription</h1>
          <p className="text-text-secondary text-sm mt-1">
            Write and manage patient prescriptions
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

      <form onSubmit={handleSubmit}>
        <Card className="mb-6">
          <CardHeader>
            <h2 className="font-semibold text-text-primary flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Appointment Selection
            </h2>
          </CardHeader>
          <CardContent>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">
                Select Appointment *
              </label>
              <select
                value={selectedAppointmentId}
                onChange={(e) => setSelectedAppointmentId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">-- Select an appointment --</option>
                {appointments.map((appt: any) => (
                  <option key={appt.id} value={appt.id}>
                    {appt.patient?.user?.name || appt.patient?.name || 'Unknown'} - {formatDate(appt.slotDate)} {formatTime(appt.slotTime)}
                  </option>
                ))}
              </select>
            </div>

            {selectedAppt && (
              <div className="mt-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50 flex items-center gap-3">
                <User className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium text-text-primary">
                    {selectedAppt.patient?.user?.name || selectedAppt.patient?.name}
                  </p>
                  <p className="text-xs text-text-muted">
                    {formatDate(selectedAppt.slotDate)} at {formatTime(selectedAppt.slotTime)}
                    {selectedAppt.symptoms && ` - "${selectedAppt.symptoms}"`}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader>
            <h2 className="font-semibold text-text-primary flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Diagnosis & Notes
            </h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">
                Diagnosis *
              </label>
              <textarea
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="Enter diagnosis..."
                rows={2}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">
                Clinical Notes
              </label>
              <textarea
                value={clinicalNotes}
                onChange={(e) => setClinicalNotes(e.target.value)}
                placeholder="Additional clinical notes..."
                rows={2}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader className="flex justify-between items-center">
            <h2 className="font-semibold text-text-primary flex items-center gap-2">
              <Pill className="h-5 w-5 text-primary" />
              Medicines
            </h2>
            <Button type="button" size="sm" variant="outline" onClick={addMedicine}>
              <Plus className="h-4 w-4" /> Add Medicine
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {medicines.map((med, index) => (
              <div
                key={index}
                className="p-4 rounded-lg border border-border bg-gray-50 dark:bg-gray-700/30"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-text-primary">
                    Medicine #{index + 1}
                  </span>
                  {medicines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMedicine(index)}
                      className="text-danger hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    placeholder="Medicine name"
                    value={med.name}
                    onChange={(e) => updateMedicine(index, 'name', e.target.value)}
                  />
                  <Input
                    placeholder="Dosage (e.g. 500mg)"
                    value={med.dosage}
                    onChange={(e) => updateMedicine(index, 'dosage', e.target.value)}
                  />
                  <Input
                    placeholder="Frequency (e.g. 2x/day)"
                    value={med.frequency}
                    onChange={(e) => updateMedicine(index, 'frequency', e.target.value)}
                  />
                  <Input
                    placeholder="Duration (e.g. 7 days)"
                    value={med.duration}
                    onChange={(e) => updateMedicine(index, 'duration', e.target.value)}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader>
            <h2 className="font-semibold text-text-primary flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Follow-up
            </h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">
                Follow-up Advice
              </label>
              <textarea
                value={followUpAdvice}
                onChange={(e) => setFollowUpAdvice(e.target.value)}
                placeholder="Advice for the patient..."
                rows={2}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">
                Follow-up Date
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-end">
            <Button type="submit" loading={createMutation.isPending}>
              <Save className="h-4 w-4" /> Create Prescription
            </Button>
          </CardFooter>
        </Card>
      </form>
    </motion.div>
  );
}
