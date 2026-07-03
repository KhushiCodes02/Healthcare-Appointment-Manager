import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  User, Phone, Mail, Calendar, MapPin, Home, Building,
  Heart, AlertCircle, Save, CheckCircle2, Droplets,
  Users, Shield
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import { patientApi } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { cn, formatDate, getInitials } from '@/lib/utils';

interface ProfileData {
  name: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  address: string;
  city: string;
  state: string;
  emergencyContact: string;
}

export default function ProfilePage() {
  const { user } = useAuth();

  const [form, setForm] = useState<ProfileData>({
    name: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    bloodGroup: '',
    address: '',
    city: '',
    state: '',
    emergencyContact: '',
  });
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    patientApi.getProfile()
      .then(({ data }) => {
        const p = data.data || data;
        setForm({
          name: p.name || user?.name || '',
          phone: p.phone || '',
          dateOfBirth: p.dateOfBirth ? p.dateOfBirth.split('T')[0] : '',
          gender: p.gender || '',
          bloodGroup: p.bloodGroup || '',
          address: p.address || '',
          city: p.city || '',
          state: p.state || '',
          emergencyContact: p.emergencyContact || '',
        });
      })
      .catch(() => {
        // fallback to user data
        setForm(prev => ({ ...prev, name: user?.name || '' }));
      })
      .finally(() => setLoadingProfile(false));
  }, [user]);

  const updateMutation = useMutation({
    mutationFn: (data: ProfileData) => patientApi.updateProfile(data),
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

  const handleChange = (field: keyof ProfileData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(form);
  };

  if (loadingProfile) {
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
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="h-12 bg-gray-200 dark:bg-gray-700 rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-text-primary mb-6">Profile Settings</h1>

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
                {getInitials(form.name || 'U')}
              </div>
              <div>
                <h2 className="text-xl font-bold text-text-primary">{form.name || 'Your Name'}</h2>
                <p className="text-text-secondary text-sm">{user?.email}</p>
                <p className="text-text-muted text-xs mt-0.5 capitalize">{user?.role?.toLowerCase()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Personal info */}
        <Card className="mb-6">
          <CardHeader>
            <h2 className="font-semibold text-text-primary flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Personal Information
            </h2>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={form.name}
                onChange={handleChange('name')}
                placeholder="Enter your full name"
              />
              <Input
                label="Phone Number"
                type="tel"
                value={form.phone}
                onChange={handleChange('phone')}
                placeholder="Enter phone number"
              />
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={handleChange('dateOfBirth')}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Gender</label>
                <select
                  value={form.gender}
                  onChange={handleChange('gender')}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Blood Group</label>
                <select
                  value={form.bloodGroup}
                  onChange={handleChange('bloodGroup')}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select blood group</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
              <Input
                label="Emergency Contact"
                type="tel"
                value={form.emergencyContact}
                onChange={handleChange('emergencyContact')}
                placeholder="Emergency contact number"
              />
            </div>
          </CardContent>
        </Card>

        {/* Contact info */}
        <Card className="mb-6">
          <CardHeader>
            <h2 className="font-semibold text-text-primary flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              Contact Information
            </h2>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Address</label>
              <textarea
                value={form.address}
                onChange={(e: any) => handleChange('address')(e)}
                placeholder="Enter your address"
                rows={2}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-800 text-text-primary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="City"
                value={form.city}
                onChange={handleChange('city')}
                placeholder="Enter city"
              />
              <Input
                label="State"
                value={form.state}
                onChange={handleChange('state')}
                placeholder="Enter state"
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setErrorMsg('');
                setSuccessMsg('');
              }}
            >
              Reset
            </Button>
            <Button
              type="submit"
              loading={updateMutation.isPending}
            >
              <Save className="h-4 w-4" /> Save Changes
            </Button>
          </CardFooter>
        </Card>
      </form>
    </motion.div>
  );
}
