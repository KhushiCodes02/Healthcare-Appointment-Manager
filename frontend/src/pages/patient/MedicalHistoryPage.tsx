import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  FileText, Calendar, Download, Upload, Stethoscope, Pill,
  AlertCircle, ExternalLink, Loader2, Plus, FileUp, Eye
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { appointmentApi, patientApi } from '@/services/api';
import { cn, formatDate, formatTime, getStatusColor } from '@/lib/utils';

export default function MedicalHistoryPage() {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const { data: appointmentsData, isLoading } = useQuery({
    queryKey: ['medical-history'],
    queryFn: () => appointmentApi.getPatientAppointments({ status: 'COMPLETED', limit: 50 }),
  });

  const { data: reportsData } = useQuery({
    queryKey: ['medical-reports'],
    queryFn: () => patientApi.getReports(),
  });

  const appointments = appointmentsData?.data?.data || [];
  const reports = reportsData?.data?.data || [];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const form = new FormData();
    form.append('file', file);

    setUploadError('');
    setUploading(true);
    try {
      await patientApi.uploadReport(form);
      queryClient.invalidateQueries({ queryKey: ['medical-reports'] });
    } catch (err: any) {
      setUploadError(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Medical History</h1>
        <p className="text-text-secondary text-sm mt-1">Past appointments and medical reports</p>
      </div>

      {/* Past appointments */}
      <Card>
        <CardHeader>
          <h2 className="font-semibold text-text-primary flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Past Appointments
          </h2>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => (
                <div key={i} className="h-20 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-8">
              <Stethoscope className="h-10 w-10 text-text-muted mx-auto mb-2" />
              <p className="text-text-muted text-sm">No completed appointments yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {appointments.map((appt: any, i: number) => (
                <motion.div
                  key={appt.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="p-4 rounded-xl border border-border hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <Calendar className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-text-primary">Dr. {appt.doctor?.user?.name || 'Unknown'}</p>
                        <p className="text-sm text-text-secondary">{appt.doctor?.specialization?.name}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                          <span>{formatDate(appt.slotDate)}</span>
                          <span>{formatTime(appt.slotTime)}</span>
                        </div>
                        {appt.symptoms && (
                          <p className="text-sm text-text-muted mt-1 italic">"{appt.symptoms}"</p>
                        )}
                        {appt.diagnosis && (
                          <div className="mt-2 flex items-start gap-1">
                            <AlertCircle className="h-3.5 w-3.5 text-text-muted mt-0.5 shrink-0" />
                            <p className="text-sm text-text-primary">{appt.diagnosis}</p>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {appt.prescription && (
                        <button className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-text-muted hover:text-primary transition-colors" title="Download Prescription">
                          <Download className="h-4 w-4" />
                        </button>
                      )}
                      <Badge variant="success">COMPLETED</Badge>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Medical reports section */}
      <Card>
        <CardHeader>
          <h2 className="font-semibold text-text-primary flex items-center gap-2">
            <FileUp className="h-5 w-5 text-primary" />
            Medical Reports
          </h2>
        </CardHeader>
        <CardContent>
          {/* Upload */}
          <div className="mb-6 p-4 border-2 border-dashed border-border rounded-xl text-center hover:border-primary/50 transition-colors">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              onChange={handleFileUpload}
              className="hidden"
            />
            <Upload className="h-8 w-8 text-text-muted mx-auto mb-2" />
            <p className="text-sm text-text-primary font-medium">Upload a medical report</p>
            <p className="text-xs text-text-muted mb-3">PDF, JPG, PNG or DOC (max 10MB)</p>
            <Button
              size="sm"
              variant="outline"
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              <Plus className="h-4 w-4" /> Choose File
            </Button>
            {uploadError && (
              <p className="text-xs text-danger mt-2">{uploadError}</p>
            )}
          </div>

          {/* Uploaded reports */}
          {reports.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-text-muted text-sm">No reports uploaded yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {reports.map((report: any) => (
                <div
                  key={report.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                      <FileText className="h-4 w-4 text-blue-500" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-text-primary">{report.fileName || report.name || 'Report'}</p>
                      <p className="text-xs text-text-muted">{formatDate(report.createdAt || report.uploadedAt)}</p>
                    </div>
                  </div>
                  <button
                    className="p-2 rounded-lg hover:bg-white dark:hover:bg-gray-600 text-text-muted hover:text-primary transition-colors"
                    title="Download"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
