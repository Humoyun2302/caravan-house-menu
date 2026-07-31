import { useEffect, useState } from 'react'
import { Users } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'
import type { ProfileRole } from '@/types/database'
import {
  EmptyState,
  LoadingSkeleton,
  PageHeader,
  SectionCard,
  Select,
  StatusBadge,
  useToast,
} from '@/components/ui'

type UserRow = {
  id: string
  email: string | null
  full_name: string | null
  role: ProfileRole
  is_active: boolean
}

export default function UsersPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const toast = useToast()
  const rid = profile?.restaurant_id
  const [users, setUsers] = useState<UserRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!rid) return
    void (async () => {
      setLoading(true)
      const { data } = await supabase.from('profiles').select('id, email, full_name, role, is_active').eq('restaurant_id', rid)
      setUsers((data || []) as UserRow[])
      setLoading(false)
    })()
  }, [rid])

  const canManage = profile?.role === 'owner' || profile?.role === 'admin'

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.admin.users}
        subtitle="Staff accounts for this restaurant. Public signup is disabled."
      />

      <SectionCard title="Invite staff" description="Create users in Supabase Auth with the metadata below.">
        <pre className="overflow-x-auto rounded-xl bg-cream p-4 text-xs leading-relaxed text-brown">{`{
  "restaurant_id": "${rid}",
  "role": "editor",
  "full_name": "Staff Name"
}`}</pre>
      </SectionCard>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="Invite staff via Supabase Auth." icon={<Users className="h-5 w-5" />} />
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {users.map((u) => (
              <li key={u.id} className="rounded-2xl border border-border bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-brown">{u.full_name || u.email}</p>
                    <p className="mt-0.5 truncate text-xs text-brown-muted">{u.email}</p>
                  </div>
                  <StatusBadge tone={u.is_active ? 'success' : 'neutral'}>
                    {u.is_active ? 'Active' : 'Inactive'}
                  </StatusBadge>
                </div>
                <div className="mt-3">
                  {canManage && profile?.role === 'owner' ? (
                    <Select
                      value={u.role}
                      onChange={async (e) => {
                        await supabase
                          .from('profiles')
                          .update({ role: e.target.value })
                          .eq('id', u.id)
                          .eq('restaurant_id', rid!)
                        setUsers((prev) =>
                          prev.map((x) => (x.id === u.id ? { ...x, role: e.target.value as ProfileRole } : x)),
                        )
                        toast.success('Role updated')
                      }}
                    >
                      {(['owner', 'admin', 'editor', 'viewer'] as ProfileRole[]).map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <StatusBadge tone="gold">{u.role}</StatusBadge>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-hidden rounded-2xl border border-border bg-white shadow-sm md:block">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-border bg-cream/70 text-xs font-semibold uppercase tracking-wide text-brown-muted">
                <tr>
                  <th className="p-3">User</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-border/70 last:border-0 hover:bg-cream/40">
                    <td className="p-3">
                      <p className="font-medium">{u.full_name || u.email}</p>
                      <p className="text-xs text-brown-muted">{u.email}</p>
                    </td>
                    <td className="p-3">
                      <StatusBadge tone={u.is_active ? 'success' : 'neutral'}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </StatusBadge>
                    </td>
                    <td className="p-3">
                      {canManage && profile?.role === 'owner' ? (
                        <Select
                          className="h-10 w-36"
                          value={u.role}
                          onChange={async (e) => {
                            await supabase
                              .from('profiles')
                              .update({ role: e.target.value })
                              .eq('id', u.id)
                              .eq('restaurant_id', rid!)
                            setUsers((prev) =>
                              prev.map((x) => (x.id === u.id ? { ...x, role: e.target.value as ProfileRole } : x)),
                            )
                            toast.success('Role updated')
                          }}
                        >
                          {(['owner', 'admin', 'editor', 'viewer'] as ProfileRole[]).map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <StatusBadge tone="gold">{u.role}</StatusBadge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
