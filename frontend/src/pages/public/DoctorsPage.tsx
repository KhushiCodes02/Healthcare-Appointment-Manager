import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, MapPin, Star, Clock } from 'lucide-react';
import { publicApi } from '../../services/api';
import { Card, CardContent } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { cn, getInitials } from '../../lib/utils';

interface Doctor {
  id: string;
  user: { name: string; email: string };
  specialization: { name: string };
  consultationFee: number;
  experience: number;
  rating: number;
  bio: string;
}

export default function DoctorsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [specialization, setSpecialization] = useState(searchParams.get('specialization') || '');
  const [specializations, setSpecializations] = useState<{ name: string; _count: { doctors: number } }[]>([]);

  useEffect(() => {
    publicApi.getSpecializations().then(({ data }) => setSpecializations(data.data));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params: any = {};
    if (search) params.search = search;
    if (specialization) params.specialization = specialization;

    publicApi.getDoctors(params)
      .then(({ data }) => setDoctors(data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, specialization]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params: any = {};
    if (search) params.search = search;
    if (specialization) params.specialization = specialization;
    setSearchParams(params);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold text-text-primary mb-2">Find a Doctor</h1>
        <p className="text-text-secondary mb-6">Search by name, specialization, or condition.</p>

        {/* Search and filters */}
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-text-muted" />
            <input
              type="text"
              placeholder="Search doctors..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <select
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            className="px-4 py-2.5 rounded-lg border border-border bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Specializations</option>
            {specializations.map((s) => (
              <option key={s.name} value={s.name}>{s.name} ({s._count.doctors})</option>
            ))}
          </select>
          <Button type="submit">Search</Button>
        </form>

        {/* Doctor cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-border p-6 animate-pulse">
                <div className="flex items-center gap-4 mb-4">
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
          <div className="text-center py-12">
            <p className="text-text-muted text-lg">No doctors found matching your criteria.</p>
            <Button variant="outline" className="mt-4" onClick={() => { setSearch(''); setSpecialization(''); }}>
              Clear Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {doctors.map((doc, i) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              >
                <Card hover className="p-6">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                      {getInitials(doc.user.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-text-primary truncate">Dr. {doc.user.name}</h3>
                      <Badge variant="info">{doc.specialization.name}</Badge>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm text-text-secondary mb-4">
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4 text-yellow-500" />
                      <span>{doc.rating.toFixed(1)}</span>
                      <span className="text-text-muted">|</span>
                      <Clock className="h-4 w-4" />
                      <span>{doc.experience} years exp.</span>
                    </div>
                    {doc.bio && <p className="line-clamp-2">{doc.bio}</p>}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <span className="font-semibold text-primary">${doc.consultationFee}</span>
                    <Button size="sm" onClick={() => window.location.href = `/login?redirect=/patient/book&doctor=${doc.id}`}>
                      Book Now
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
