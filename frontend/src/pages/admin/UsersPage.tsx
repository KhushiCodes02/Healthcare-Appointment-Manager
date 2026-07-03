import { useState } from 'react'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { adminApi } from '@/services/api'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Badge from '@/components/ui/Badge'
import { formatDate, cn } from '@/lib/utils'
import {
  Search, ChevronLeft, ChevronRight, Filter,
} from 'lucide-react'

const ROLES = ['All', 'PATIENT', 'DOCTOR', 'ADMIN'] as const
const PAGE_SIZE = 10

export default function UsersPage() {
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('All')
  const [page, setPage] = useState(1)

  // fetch users via admin api
  const { data, isLoading } = useQuery({
    queryKey: ['adminUsers', search, roleFilter, page],
    queryFn: () => adminApi.getUsers({ search, role: roleFilter === 'All' ? undefined : roleFilter, page, limit: PAGE_SIZE }),
  })

  const users = data?.data?.data ?? []
  const totalPages = data?.data?.meta?.totalPages ?? 1
  const totalUsers = data?.data?.meta?.total ?? 0

  // filter bar for role selection
  const roleTabs = ROLES.map((role) => (
    <button
      key={role}
      onClick={() => { setRoleFilter(role); setPage(1) }}
      className={cn(
        'px-4 py-2 text-sm rounded-lg transition-colors',
        roleFilter === role
          ? 'bg-primary text-white'
          : 'bg-gray-100 dark:bg-gray-700 text-text-secondary hover:bg-gray-200 dark:hover:bg-gray-600'
      )}
    >
      {role === 'All' ? 'All Roles' : role.charAt(0) + role.slice(1).toLowerCase()}
    </button>
  ))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Users</h1>
        <p className="text-text-secondary text-sm mt-1">Manage all platform users</p>
      </div>

      {/* Filters row */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <Input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {roleTabs}
        </div>
      </div>

      {/* Users table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 space-y-4 animate-pulse">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-12 bg-gray-100 dark:bg-gray-700 rounded" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-16 text-text-muted">
              <Filter className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p>No users found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="px-6 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">Email</th>
                    <th className="px-6 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">Role</th>
                    <th className="px-6 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-xs font-medium text-text-secondary uppercase tracking-wider">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((user: any, idx: number) => (
                    <motion.tr
                      key={user.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-medium">
                            {user.name?.charAt(0)?.toUpperCase()}
                          </div>
                          <span className="text-sm font-medium text-text-primary">{user.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-text-secondary">{user.email}</td>
                      <td className="px-6 py-4">
                        <Badge variant={user.role === 'ADMIN' ? 'default' : user.role === 'DOCTOR' ? 'secondary' : 'outline'}>
                          {user.role}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          'inline-flex items-center gap-1.5 text-sm',
                          user.isVerified ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                        )}>
                          <span className={cn(
                            'w-2 h-2 rounded-full',
                            user.isVerified ? 'bg-green-500' : 'bg-red-500'
                          )} />
                          {user.isVerified ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-text-muted">
                        {user.createdAt ? formatDate(user.createdAt) : '—'}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-text-secondary">
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalUsers)} of {totalUsers}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const start = Math.max(1, page - 2)
              const pNum = start + i
              if (pNum > totalPages) return null
              return (
                <Button
                  key={pNum}
                  variant={pNum === page ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setPage(pNum)}
                >
                  {pNum}
                </Button>
              )
            })}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
