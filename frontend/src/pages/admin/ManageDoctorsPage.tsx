import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { adminApi } from '@/services/api'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Badge from '@/components/ui/Badge'
import { formatDate, cn } from '@/lib/utils'
import {
  Search, Stethoscope, Mail, Award, DollarSign,
  ChevronLeft, ChevronRight, X, ExternalLink,
} from 'lucide-react'

const PAGE_SIZE = 10

export default function ManageDoctorsPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['adminDoctors', search, page],
    queryFn: () => adminApi.getUsers({ role: 'DOCTOR', search, page, limit: PAGE_SIZE }),
  })

  const doctors = data?.data?.data ?? []
  const totalPages = data?.data?.meta?.totalPages ?? 1
  const totalDoctors = data?.data?.meta?.total ?? 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Manage Doctors</h1>
        <p className="text-text-secondary text-sm mt-1">View and manage doctor profiles</p>
      </div>

      {/* search */}
      <div className="relative w-full sm:w-80">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
        <Input
          placeholder="Search doctors by name..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="pl-10"
        />
      </div>

      {/* doctor cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 dark:bg-gray-700 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : doctors.length === 0 ? (
        <div className="text-center py-20 text-text-muted">
          <Stethoscope className="w-16 h-16 mx-auto mb-3 opacity-30" />
          <p className="text-lg">No doctors found</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {doctors.map((doctor: any, idx: number) => (
              <motion.div
                key={doctor.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
              >
                <Card
                  className={cn(
                    'cursor-pointer transition-all hover:shadow-md',
                    selectedDoctor?.id === doctor.id && 'ring-2 ring-primary'
                  )}
                  onClick={() => setSelectedDoctor(doctor)}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-lg shrink-0">
                        {doctor.name?.charAt(0)?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-text-primary truncate">{doctor.name}</h3>
                          <Badge variant={doctor.isVerified ? 'default' : 'destructive'} className="shrink-0">
                            {doctor.isVerified ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <div className="space-y-1 text-sm text-text-secondary">
                          {doctor.email && (
                            <p className="flex items-center gap-1.5 truncate">
                              <Mail size={14} /> {doctor.email}
                            </p>
                          )}
                          {doctor.doctor?.specialization?.name && (
                            <p className="flex items-center gap-1.5">
                              <Award size={14} /> {doctor.doctor?.specialization?.name}
                            </p>
                          )}
                          <div className="flex gap-4 flex-wrap">
                            {doctor.doctor?.experience !== undefined && (
                              <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">
                                {doctor.doctor?.experience} yrs exp
                              </span>
                            )}
                            {doctor.doctor?.consultationFee && (
                              <span className="text-xs bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 px-2 py-0.5 rounded flex items-center gap-1">
                                <DollarSign size={12} /> ${doctor.doctor?.consultationFee}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <ExternalLink size={16} className="text-text-muted shrink-0 mt-1" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-text-secondary">
                Page {page} of {totalPages} ({totalDoctors} doctors)
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const start = Math.max(1, page - 2)
                  const pNum = start + i
                  if (pNum > totalPages) return null
                  return (
                    <Button key={pNum} variant={pNum === page ? 'primary' : 'outline'} size="sm" onClick={() => setPage(pNum)}>
                      {pNum}
                    </Button>
                  )
                })}
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* doctor detail modal */}
      <AnimatePresence>
        {selectedDoctor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedDoctor(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* modal header */}
              <div className="flex items-center justify-between p-5 border-b border-border">
                <h2 className="text-lg font-semibold text-text-primary">Doctor Details</h2>
                <button onClick={() => setSelectedDoctor(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                  <X size={20} className="text-text-muted" />
                </button>
              </div>

              {/* modal body */}
              <div className="p-5 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary text-2xl font-bold">
                    {selectedDoctor.name?.charAt(0)?.toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-text-primary">{selectedDoctor.name}</h3>
                    <p className="text-text-secondary text-sm">{selectedDoctor.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                    <p className="text-xs text-text-muted mb-1">Specialization</p>
                    <p className="font-medium text-text-primary">{selectedDoctor.specialization || '—'}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                    <p className="text-xs text-text-muted mb-1">Experience</p>
                    <p className="font-medium text-text-primary">{selectedDoctor.experience ? `${selectedDoctor.experience} years` : '—'}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                    <p className="text-xs text-text-muted mb-1">Consultation Fee</p>
                    <p className="font-medium text-primary">{selectedDoctor.fee ? `$${selectedDoctor.fee}` : '—'}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                    <p className="text-xs text-text-muted mb-1">Status</p>
                    <Badge variant={selectedDoctor.active ? 'default' : 'destructive'}>
                      {selectedDoctor.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>

                <div className="text-sm text-text-muted pt-2">
                  <p>Joined: {selectedDoctor.createdAt ? formatDate(selectedDoctor.createdAt) : '—'}</p>
                  {selectedDoctor.updatedAt && (
                    <p>Last updated: {formatDate(selectedDoctor.updatedAt)}</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 p-5 border-t border-border">
                <Button variant="outline" onClick={() => setSelectedDoctor(null)}>Close</Button>
                <Button>Edit Profile</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
