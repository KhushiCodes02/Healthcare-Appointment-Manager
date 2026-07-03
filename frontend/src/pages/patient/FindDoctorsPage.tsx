import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, MapPin, Star, Clock, DollarSign, Award, X,
  ChevronRight, Stethoscope, Briefcase, GraduationCap
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { publicApi } from '@/services/api';
import { cn, getInitials } from '@/lib/utils';

interface Doctor {
  id: string;
  user: { name: string; email: string };
  specialization: { name: string };
  consultationFee: number;
  experience: number;
  rating: number;
  bio: string;
  qualifications?: string;
  clinicAddress?: string;
  city?: string;
}

export default function FindDoctorsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [specialization, setSpecialization] = useState(searchParams.get('specialization') || '');
  const [selectedDoc, setSelectedDoc] = useState<Doctor | null>(null);

  const { data: doctorsData, isLoading } = useQuery({
    queryKey: ['doctors', search, specialization],
    queryFn: () => publicApi.getDoctors({ search, specialization }),
  });

  const { data: specializationsData } = useQuery({
    queryKey: ['specializations'],
    queryFn: () => publicApi.getSpecializations(),
  });

  const doctors = doctorsData?.data?.data || [];
  const specializations = specializationsData?.data?.data || [];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params: Record<string, string> = {};
    if (search) params.search = search;
    if (specialization) params.specialization = specialization;
    setSearchParams(params);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Find Doctors</h1>
          <p className="text-text-secondary text-sm mt-1">Search and book appointments with specialists</p>
        </div>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
          <input
            type="text"
            placeholder="Search by name or specialization..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-border bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <select
          value={specialization}
          onChange={(e) => setSpecialization(e.target.value)}
          className="px-3 py-2.5 rounded-lg border border-border bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">All Specializations</option>
          {specializations.map((s: any) => (
            <option key={s.name} value={s.name}>
              {s.name} {s._count?.doctors ? `(${s._count.doctors})` : ''}
            </option>
          ))}
        </select>
        <Button type="submit">Search</Button>
      </form>

      {/* Loading skeletons */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-border p-5 animate-pulse">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-14 h-14 rounded-full bg-gray-200 dark:bg-gray-700" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : doctors.length === 0 ? (
        <div className="text-center py-16">
          <Stethoscope className="h-16 w-16 text-text-muted mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text-primary">No doctors found</h3>
          <p className="text-text-muted text-sm mt-1">Try adjusting your search or filters</p>
          <Button variant="outline" className="mt-4" onClick={() => { setSearch(''); setSpecialization(''); }}>
            Clear Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map((doc: Doctor, i: number) => (
            <motion.div
              key={doc.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Card hover className="overflow-hidden">
                <div className="p-5">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-cyan-400 flex items-center justify-center text-white font-bold text-lg shrink-0">
                      {getInitials(doc.user.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3
                        className="font-semibold text-text-primary hover:text-primary cursor-pointer truncate"
                        onClick={() => setSelectedDoc(doc)}
                      >
                        Dr. {doc.user.name}
                      </h3>
                      <Badge variant="info">{doc.specialization.name}</Badge>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-sm text-text-secondary mb-4">
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 text-yellow-500" />
                        {doc.rating?.toFixed(1)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {doc.experience} yrs
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <DollarSign className="h-3.5 w-3.5 text-green-500" />
                      <span className="font-medium text-primary">${doc.consultationFee}</span>
                    </div>
                    {doc.bio && (
                      <p className="text-text-muted text-xs line-clamp-2 mt-2">{doc.bio}</p>
                    )}
                  </div>

                  <button
                    onClick={() => setSelectedDoc(doc)}
                    className="text-xs text-primary hover:underline mb-3 flex items-center gap-1"
                  >
                    View full profile <ChevronRight className="h-3 w-3" />
                  </button>
                </div>

                <div className="px-5 pb-4">
                  <Button
                    className="w-full"
                    size="sm"
                    onClick={() => navigate(`/patient/book?doctor=${doc.id}`)}
                  >
                    Book Appointment
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Doctor detail modal */}
      <AnimatePresence>
        {selectedDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => setSelectedDoc(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-xl"
            >
              <div className="relative">
                <div className="h-24 gradient-primary" />
                <button
                  onClick={() => setSelectedDoc(null)}
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-white/20 text-white hover:bg-white/30"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="absolute left-6 -bottom-10">
                  <div className="w-20 h-20 rounded-full border-4 border-white dark:border-gray-800 bg-gradient-to-br from-primary to-cyan-400 flex items-center justify-center text-white font-bold text-2xl">
                    {getInitials(selectedDoc.user.name)}
                  </div>
                </div>
              </div>

              <div className="pt-12 p-6">
                <h2 className="text-xl font-bold text-text-primary">Dr. {selectedDoc.user.name}</h2>
                <p className="text-text-secondary text-sm">{selectedDoc.specialization.name}</p>

                <div className="flex flex-wrap gap-3 mt-4">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-sm text-blue-600 dark:text-blue-400">
                    <Star className="h-4 w-4" />
                    {selectedDoc.rating?.toFixed(1)} Rating
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 dark:bg-green-900/20 rounded-lg text-sm text-green-600 dark:text-green-400">
                    <Clock className="h-4 w-4" />
                    {selectedDoc.experience} Years Exp.
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 dark:bg-purple-900/20 rounded-lg text-sm text-purple-600 dark:text-purple-400">
                    <DollarSign className="h-4 w-4" />
                    ${selectedDoc.consultationFee}
                  </div>
                </div>

                {selectedDoc.qualifications && (
                  <div className="mt-4">
                    <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-1">Qualifications</p>
                    <p className="text-sm text-text-primary">{selectedDoc.qualifications}</p>
                  </div>
                )}

                {selectedDoc.bio && (
                  <div className="mt-3">
                    <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-1">About</p>
                    <p className="text-sm text-text-secondary">{selectedDoc.bio}</p>
                  </div>
                )}

                <Button
                  className="w-full mt-6"
                  onClick={() => { setSelectedDoc(null); navigate(`/patient/book?doctor=${selectedDoc.id}`); }}
                >
                  Book Appointment with Dr. {selectedDoc.user.name.split(' ')[0]}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
