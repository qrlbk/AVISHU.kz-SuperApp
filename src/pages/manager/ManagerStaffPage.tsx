import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store/auth'
import {
  deactivateStaffMember,
  fetchStaffByOrganization,
  inviteStaffMember,
} from '@/entities/operations/api/staff'
import { Button, Card, Input, Spinner } from '@/shared/ui'
import type { User, UserRole } from '@/shared/types'

const INVITE_ROLES: UserRole[] = ['warehouse', 'production', 'franchisee', 'manager']

export function ManagerStaffPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const [staff, setStaff] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('warehouse')
  const [productionUnitId, setProductionUnitId] = useState('')
  const [franchiseId, setFranchiseId] = useState('')

  const orgId = user?.organization_id ?? null

  const load = async () => {
    if (!orgId) return
    setLoading(true)
    try {
      const list = await fetchStaffByOrganization(orgId)
      setStaff(list)
    } catch {
      setStaff([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when org changes only
  }, [orgId])

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!orgId) return
    setSubmitting(true)
    setMessage(null)
    const res = await inviteStaffMember({
      email,
      full_name: fullName,
      role,
      password,
      organization_id: orgId,
      production_unit_id: role === 'production' ? productionUnitId.trim() : undefined,
      franchise_id: role === 'franchisee' && franchiseId.trim() !== '' ? franchiseId.trim() : undefined,
    })
    setSubmitting(false)
    if (res.ok) {
      setMessage(t('manager.staff.success'))
      setEmail('')
      setFullName('')
      setPassword('')
      void load()
    } else {
      setMessage(res.message ?? t('manager.staff.error'))
    }
  }

  if (!orgId) {
    return <p className="text-sm text-brand-gray">No organization assigned.</p>
  }

  if (loading) {
    return <Spinner className="py-20" />
  }

  return (
    <div className="max-w-lg mx-auto space-y-8 stagger-fade-in-up">
      <h2 className="text-2xl font-display font-light text-brand-white">{t('manager.staff.title')}</h2>

      <Card padding="md" className="space-y-4">
        <h3 className="text-sm font-semibold text-brand-gold">{t('manager.staff.invite')}</h3>
        <form onSubmit={handleInvite} className="space-y-4">
          <Input label={t('manager.staff.email')} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input label={t('manager.staff.fullName')} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          <Input
            label={t('manager.staff.password')}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
          <div>
            <label className="block text-[11px] uppercase tracking-widest text-brand-gray-light mb-2">
              {t('manager.staff.role')}
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full bg-brand-surface border border-brand-border text-brand-white text-sm px-3 py-2 rounded-sm"
            >
              {INVITE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          {role === 'production' ? (
            <Input
              label={t('manager.staff.productionUnitId')}
              value={productionUnitId}
              onChange={(e) => setProductionUnitId(e.target.value)}
              required
              placeholder="unit-1"
            />
          ) : null}
          {role === 'franchisee' ? (
            <Input
              label={t('manager.staff.franchiseIdOptional')}
              value={franchiseId}
              onChange={(e) => setFranchiseId(e.target.value)}
              placeholder={t('manager.staff.franchiseIdPlaceholder')}
            />
          ) : null}
          {message ? <p className="text-xs text-brand-gray-light">{message}</p> : null}
          <Button type="submit" fullWidth isLoading={submitting} className="whitespace-normal text-center">
            {t('manager.staff.submit')}
          </Button>
        </form>
        <p className="text-[10px] text-brand-gray leading-relaxed">
          Requires Edge Function <code className="text-brand-gray-light">invite-staff</code> deployed with service role.
        </p>
      </Card>

      <div>
        <h3 className="text-sm font-semibold text-brand-white mb-3">{t('manager.staff.listTitle')}</h3>
        <ul className="space-y-2 text-sm text-brand-gray-light">
          {staff.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border/60 pb-2">
              <span>
                {s.full_name}
                {s.is_active === false ? (
                  <span className="ml-2 text-[10px] uppercase text-brand-gray">({t('manager.staff.inactive')})</span>
                ) : null}
              </span>
              <span className="flex items-center gap-2">
                <span className="text-brand-gray text-xs uppercase">{s.role}</span>
                {user && s.id !== user.id && s.role !== 'owner' && s.is_active !== false ? (
                  <button
                    type="button"
                    className="text-[10px] uppercase tracking-wide text-brand-gold hover:underline"
                    onClick={async () => {
                      const ok = window.confirm(t('manager.staff.deactivateConfirm', { name: s.full_name }))
                      if (!ok) return
                      const res = await deactivateStaffMember(s.id)
                      if (res.ok) void load()
                      else setMessage(res.message ?? t('manager.staff.error'))
                    }}
                  >
                    {t('manager.staff.deactivate')}
                  </button>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
