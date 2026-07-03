import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, User, Mail, Phone, Calendar, ChevronDown,
  ChevronUp, Clock, Stethoscope, Activity
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Input from '@/components/ui/Input';
import { doctorApi, appointmentApi } from '@/services/api';
import { cn, formatDate, formatTime, getInitials } from '@/lib/utils';

export default function PatientsPage() {
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [showHistory, setShowHistory] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['doctor-patients'],
    queryFn: () => doctorApi.getPatients(),
  });

  const patients = data?.data?.data || [];

  const filteredPatients = patients.filter((p: any) => {
    const name = p.user?.name || p.name || '';
    const email = p.user?.email || p.email || '';
    const q = search.toLowerCase();
    return name.toLowerCase().includes(q) || email.toLowerCase().includes(q);
  });

  const handleViewHistory = async (patient: any) => {
    setSelectedPatient(patient);
    setShowHistory(true);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">My Patients</h1>
        <p className="text-text-secondary text-sm mt-1">
          View and manage patients who have appointments with you
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
        <input
          type="text"
          placeholder="Search patients by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-gray-800 rounded-xl border border-border p-4 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-gray-700" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredPatients.length === 0 ? (
        <div className="text-center py-16">
          <User className="h-16 w-16 text-text-muted mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text-primary">
            {search ? 'No patients found' : 'No patients yet'}
          </h3>
          <p className="text-text-muted text-sm mt-1">
            {search
              ? 'Try a different search term'
              : 'Patients will appear here once they book appointments with you'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPatients.map((patient: any, i: number) => {
            const pName = patient.user?.name || patient.name || 'Unknown';
            const pEmail = patient.user?.email || patient.email || '';
            const pPhone = patient.user?.phone || patient.phone || '';
            const visitCount = patient._count?.appointments || patient.appointmentCount || 0;

            return (
              <motion.div
                key={patient.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-cyan-400 flex items-center justify-center text-white font-bold shrink-0">
                          {getInitials(pName)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-text-primary truncate">{pName}</h3>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted mt-0.5">
                            {pEmail && (
                              <span className="flex items-center gap-1">
                                <Mail className="h-3 w-3" /> {pEmail}
                              </span>
                            )}
                            {pPhone && (
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" /> {pPhone}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" /> {visitCount} visit{visitCount !== 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleViewHistory(patient)}
                        className="text-sm text-primary hover:underline whitespace-nowrap"
                      >
                        View History
                      </button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Patient History Modal */}
      <AnimatePresence>
        {showHistory && selectedPatient && (
          <PatientHistoryModal
            patient={selectedPatient}
            onClose={() => {
              setShowHistory(false);
              setSelectedPatient(null);
            }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function PatientHistoryModal({
  patient,
  onClose,
}: {
  patient: any;
  onClose: () => void;
}) {
  const pName = patient.user?.name || patient.name || 'Unknown';

  const { data, isLoading } = useQuery({
    queryKey: ['patient-history', patient.id],
    queryFn: () =>
      appointmentApi.getDoctorAppointments({
        patientId: patient.id,
        limit: 50,
      }),
    enabled: !!patient.id,
  });

  const appointments = data?.data?.data || [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-lg max-h-[80vh] overflow-y-auto shadow-xl"
      >
        <div className="p-6 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-cyan-400 flex items-center justify-center text-white font-bold">
              {getInitials(pName)}
            </div>
            <div>
              <h3 className="font-semibold text-text-primary">{pName}</h3>
              <p className="text-xs text-text-muted">
                {appointments.length} appointment{appointments.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-text-muted hover:text-text-primary transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="p-6">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse"
                />
              ))}
            </div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-10 w-10 text-text-muted mx-auto mb-2" />
              <p className="text-text-muted text-sm">No appointment history</p>
            </div>
          ) : (
            <div className="space-y-3">
              {appointments.map((appt: any) => (
                <div
                  key={appt.id}
                  className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-text-primary">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      {formatDate(appt.slotDate)}
                      <Clock className="h-3.5 w-3.5 ml-1 text-primary" />
                      {formatTime(appt.slotTime)}
                    </div>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-full text-xs font-medium',
                        appt.status === 'COMPLETED'
                          ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                          : appt.status === 'CANCELLED'
                          ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                      )}
                    >
                      {appt.status}
                    </span>
                  </div>
                  {appt.symptoms && (
                    <p className="text-xs text-text-muted mt-1 italic">"{appt.symptoms}"</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
