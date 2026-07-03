import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminApi } from '@/services/api'
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Badge from '@/components/ui/Badge'
import {
  Plus, X, Trash2, Stethoscope, Loader2, AlertTriangle,
} from 'lucide-react'

export default function SpecializationsPage() {
  const queryClient = useQueryClient()

  // form state
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  // fetch specializations
  const { data, isLoading } = useQuery({
    queryKey: ['specializations'],
    queryFn: () => adminApi.getSpecializations(),
  })

  const specs = data?.data?.data ?? []

  // create mutation
  const createMutation = useMutation({
    mutationFn: (payload: { name: string; description: string }) =>
      adminApi.createSpecialization(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['specializations'] })
      setName('')
      setDescription('')
      setShowForm(false)
    },
  })

  // delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteSpecialization(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['specializations'] })
      setDeleteConfirm(null)
    },
  })

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    createMutation.mutate({ name: name.trim(), description: description.trim() })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Specializations</h1>
          <p className="text-text-secondary text-sm mt-1">
            Manage doctor specializations ({specs.length} total)
          </p>
        </div>
        <Button onClick={() => setShowForm((prev) => !prev)}>
          <Plus className="w-4 h-4" />
          {showForm ? 'Cancel' : 'Add New'}
        </Button>
      </div>

      {/* add form - slides in when toggled */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <Card className="border-primary/20">
              <form onSubmit={handleCreate}>
                <CardHeader>
                  <h3 className="font-semibold text-text-primary">New Specialization</h3>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">
                      Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      placeholder="e.g. Cardiology"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">
                      Description
                    </label>
                    <textarea
                      className="w-full rounded-lg border border-border bg-white dark:bg-gray-800 px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[80px] resize-y"
                      placeholder="Brief description of this specialization..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-3">
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={!name.trim() || createMutation.isPending}>
                    {createMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : null}
                    Create
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* list of specializations */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-28 bg-gray-100 dark:bg-gray-700 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : specs.length === 0 ? (
        <div className="text-center py-20 text-text-muted">
          <Stethoscope className="w-16 h-16 mx-auto mb-3 opacity-30" />
          <p className="text-lg">No specializations yet</p>
          <p className="text-sm mt-1">Click "Add New" to create one</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {specs.map((spec: any, idx: number) => (
            <motion.div
              key={spec.id || idx}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.03 }}
            >
              <Card className="h-full relative group">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-lg bg-primary/10 text-primary">
                        <Stethoscope size={20} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-text-primary">{spec.name}</h3>
                        {spec._count?.doctors !== undefined && (
                          <p className="text-sm text-text-secondary">
                            {spec._count.doctors} doctor{spec._count.doctors !== 1 ? 's' : ''}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* delete button - hidden until hover on desktop, always visible on mobile */}
                    <button
                      onClick={() => setDeleteConfirm(spec.id)}
                      className="p-1.5 rounded-lg text-text-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 opacity-0 group-hover:opacity-100 transition-all sm:opacity-0 opacity-100"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {spec.description && (
                    <p className="text-sm text-text-muted mt-3 line-clamp-2">{spec.description}</p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* delete confirmation modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-sm p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center mb-4">
                <div className="mx-auto w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center mb-3">
                  <AlertTriangle className="w-6 h-6 text-red-500" />
                </div>
                <h3 className="text-lg font-semibold text-text-primary">Delete Specialization?</h3>
                <p className="text-sm text-text-secondary mt-2">
                  This action cannot be undone. Doctors assigned to this specialization may be affected.
                </p>
              </div>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setDeleteConfirm(null)}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                  onClick={() => deleteMutation.mutate(deleteConfirm)}
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    'Delete'
                  )}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
