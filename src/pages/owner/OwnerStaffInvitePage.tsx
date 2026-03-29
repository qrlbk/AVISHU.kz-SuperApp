import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { fetchOrganizations } from '@/entities/operations/api/organizations'
import { inviteStaffMember } from '@/entities/operations/api/staff'
import { Button, Card, Input, Spinner } from '@/shared/ui'
import type { Organization, UserRole } from '@/shared/types'

const INVITE_ROLES: UserRole[] = ['warehouse', 'production', 'franchisee', 'manager']

export function OwnerStaffInvitePage() {
  const { t } = useTranslation()
  const [orgs, setOrgs] = useState<Organization[]>([])
  const [orgsLoading, setOrgsLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const [organizationId, setOrganizationId] = useState('')
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('warehouse')
  const [productionUnitId, setProductionUnitId] = useState('')
  const [franchiseId, setFranchiseId] = useState('')

  useEffect(() => {
    void (async () => {
      try {
        const list = await fetchOrganizations()
        setOrgs(list)
        if (list.length === 1) setOrganizationId(list[0].id)
      } catch {
        setOrgs([])
      } finally {
        setOrgsLoading(false)
      }
    })()
  }, [])

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!organizationId) return
    setSubmitting(true)
    setMessage(null)
    const res = await inviteStaffMember({
      email,
      full_name: fullName,
      role,
      password,
      organization_id: organizationId,
      production_unit_id: role === 'production' ? productionUnitId.trim() : undefined,
      franchise_id: role === 'franchisee' && franchiseId.trim() !== '' ? franchiseId.trim() : undefined,
    })
    setSubmitting(false)
    if (res.ok) {
      setMessage(t('manager.staff.success'))
      setEmail('')
      setFullName('')
      setPassword('')
    } else {
      setMessage(res.message ?? t('manager.staff.error'))
    }
  }

  if (orgsLoading) {
    return <Spinner className="py-20" />
  }

  if (orgs.length === 0) {
    return <p className="text-sm text-brand-gray">{t('owner.staff.noOrgs')}</p>
  }

  return (
    <div className="max-w-lg mx-auto space-y-8 stagger-fade-in-up">
      <Link
        to="/owner/staff"
        className="inline-block text-xs font-semibold uppercase tracking-widest text-brand-gold hover:underline"
      >
        ← {t('owner.staff.backToList')}
      </Link>

      <h2 className="text-2xl font-display font-light text-brand-white">{t('owner.staff.inviteTitle')}</h2>

      <Card padding="md" className="space-y-4">
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-widest text-brand-gray-light mb-2">
              {t('owner.staff.organization')}
            </label>
            <select
              value={organizationId}
              onChange={(e) => setOrganizationId(e.target.value)}
              required
              className="w-full bg-brand-surface border border-brand-border text-brand-white text-sm px-3 py-2 rounded-sm"
            >
              <option value="">{t('owner.staff.pickOrganization')}</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.slug})
                </option>
              ))}
            </select>
          </div>
          <Input
            label={t('manager.staff.email')}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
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
          <Button type="submit" fullWidth isLoading={submitting} disabled={!organizationId} className="whitespace-normal text-center">
            {t('manager.staff.submit')}
          </Button>
        </form>
      </Card>
    </div>
  )
}
