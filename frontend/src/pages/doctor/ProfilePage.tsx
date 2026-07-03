import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  User, Phone, Mail, Award, BookOpen, Clock,
  DollarSign, FileText, Stethoscope, Save, AlertCircle,
  CheckCircle2, PenLine, BadgeCheck
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import { doctorApi } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { cn, getInitials } from '@/lib/utils';

interface DoctorProfile {
  licenseNumber: string;
  qualification: string;
  experience: number;
  consultationFee: number;
  bio: string;
  specialization: string;
  specializationId?: string;
}

export default function ProfilePage() {
  const { user } = useAuth();

  const [form, setForm] = useState<DoctorProfile>({
    licenseNumber: '',
    qualification: '',
    experience: 0,
    consultationFee: 0,
    bio: '',
    specialization: '',
  });

  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setLoading(true);
    doctorApi
      .getProfile()
      .then(({ data }) => {
        const p = data.data || data;
        setForm({
          licenseNumber: p.licenseNumber || '',
          qualification: p.qualification || '',
          experience: p.experience || 0,
          consultationFee: p.consultationFee || 0,
          bio: p.bio || '',
          specialization: p.specialization?.name || p.specialization || '',
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const updateMutation = useMutation({
    mutationFn: (data: DoctorProfile) => doctorApi.updateProfile(data),
    onSuccess: () => {
      setSuccessMsg('Profile updated successfully!');
      setErrorMsg('');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to update profile');
      setSuccessMsg('');
    },
  });

  const handleChange =
    (field: keyof DoctorProfile) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >
    ) => {
      const value =
        field === 'experience' || field === 'consultationFee'
          ? Number(e.target.value)
          : e.target.value;
      setForm((prev) => ({ ...prev, [field]: value }));
    };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(form);
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="h-8 w-48 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-border p-8 animate-pulse">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-20 h-20 rounded-full bg-gray-200 dark:bg-gray-700" />
            <div className="space-y-2 flex-1">
              <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-12 bg-gray-200 dark:bg-gray-700 rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl mx-auto"
    >
      <h1 className="text-2xl font-bold text-text-primary mb-6">Doctor Profile</h1>

      {successMsg && (
        <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
          <CheckCircle2 className="h-4 w-4" />
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="h-4 w-4" />
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Profile header */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-cyan-400 flex items-center justify-center text-white font-bold text-3xl">
                {getInitials(user?.name || 'D')}
              </div>
              <div>
                <h2 className="text-xl font-bold text-text-primary">
                  Dr. {user?.name || 'Doctor'}
                </h2>
                <p className="text-text-secondary text-sm">{user?.email}</p>
                <p className="text-text-muted text-xs mt-0.5 capitalize">
                  {form.specialization || 'Specialization not set'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Professional Information */}
        <Card className="mb-6">
          <CardHeader>
            <h2 className="font-semibold text-text-primary flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-primary" />
              Professional Information
            </h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="License Number"
                value={form.licenseNumber}
                onChange={handleChange('licenseNumber')}
                placeholder="e.g. MP-12345"
              />
              <Input
                label="Qualification"
                value={form.qualification}
                onChange={handleChange('qualification')}
                placeholder="e.g. MBBS, MD"
              />
              <Input
                label="Years of Experience"
                type="number"
                min={0}
                value={form.experience || ''}
                onChange={handleChange('experience')}
                placeholder="e.g. 10"
              />
              <Input
                label="Consultation Fee ($)"
                type="number"
                min={0}
                value={form.consultationFee || ''}
                onChange={handleChange('consultationFee')}
                placeholder="e.g. 50"
              />
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-text-secondary mb-1">
                  Specialization
                </label>
                <input
                  value={form.specialization}
                  onChange={handleChange('specialization')}
                  placeholder="e.g. Cardiologist, Dermatologist"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">
                Bio
              </label>
              <textarea
                value={form.bio}
                onChange={handleChange('bio')}
                placeholder="Tell patients about yourself, your experience, and approach..."
                rows={4}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </CardContent>
        </Card>

        {/* Account Information (read-only) */}
        <Card className="mb-6">
          <CardHeader>
            <h2 className="font-semibold text-text-primary flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Account Information
            </h2>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">
                  Name
                </label>
                <input
                  value={user?.name || ''}
                  disabled
                  className="w-full px-3 py-2 rounded-lg border border-border bg-gray-50 dark:bg-gray-700 text-text-muted cursor-not-allowed"
                />
                <p className="text-xs text-text-muted mt-1">
                  Managed by account settings
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">
                  Email
                </label>
                <input
                  value={user?.email || ''}
                  disabled
                  className="w-full px-3 py-2 rounded-lg border border-border bg-gray-50 dark:bg-gray-700 text-text-muted cursor-not-allowed"
                />
                <p className="text-xs text-text-muted mt-1">
                  Managed by account settings
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">
                  Phone
                </label>
                <input
                  value={user?.phone || ''}
                  disabled
                  className="w-full px-3 py-2 rounded-lg border border-border bg-gray-50 dark:bg-gray-700 text-text-muted cursor-not-allowed"
                />
                <p className="text-xs text-text-muted mt-1">
                  Managed by account settings
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">
                  Role
                </label>
                <input
                  value={user?.role || ''}
                  disabled
                  className="w-full px-3 py-2 rounded-lg border border-border bg-gray-50 dark:bg-gray-700 text-text-muted cursor-not-allowed"
                />
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-end">
            <Button type="submit" loading={updateMutation.isPending}>
              <Save className="h-4 w-4" /> Save Changes
            </Button>
          </CardFooter>
        </Card>
      </form>
    </motion.div>
  );
}
