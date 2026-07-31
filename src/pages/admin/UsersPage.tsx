import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'
import type { ProfileRole } from '@/types/database'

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
  const rid = profile?.restaurant_id
  const [users, setUsers] = useState<UserRow[]>([])

  useEffect(() => {
    if (!rid) return
    void (async () => {
      const { data } = await supabase.from('profiles').select('id, email, full_name, role, is_active').eq('restaurant_id', rid)
      setUsers((data || []) as UserRow[])
    })()
  }, [rid])

  const canManage = profile?.role === 'owner' || profile?.role === 'admin'

  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-heading)] text-3xl">{t.admin.users}</h1>
      <div className="rounded-2xl bg-white p-5 text-sm shadow-sm leading-relaxed">
        <p>Public signup is disabled. Invite users in Supabase Auth with user metadata:</p>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-[var(--color-cream)] p-3 text-xs">{`{
  "restaurant_id": "${rid}",
  "role": "editor",
  "full_name": "Staff Name"
}`}</pre>
      </div>
      <ul className="space-y-2">
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-4 shadow-sm">
            <div>
              <p className="font-medium">{u.full_name || u.email}</p>
              <p className="text-xs text-[var(--color-brown)]/50">{u.email}</p>
            </div>
            {canManage && profile?.role === 'owner' ? (
              <select
                className="rounded-lg border px-2 py-1 text-sm"
                value={u.role}
                onChange={async (e) => {
                  await supabase.from('profiles').update({ role: e.target.value }).eq('id', u.id).eq('restaurant_id', rid!)
                  setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, role: e.target.value as ProfileRole } : x)))
                }}
              >
                {(['owner', 'admin', 'editor', 'viewer'] as ProfileRole[]).map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            ) : (
              <span className="rounded-full bg-[var(--color-cream)] px-3 py-1 text-xs">{u.role}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
