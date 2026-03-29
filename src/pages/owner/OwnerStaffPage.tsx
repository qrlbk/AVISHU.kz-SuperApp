import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth'
import {
  deactivateStaffMember,
  fetchNetworkStaff,
} from '@/entities/operations/api/staff'
import { fetchOrganizations } from '@/entities/operations/api/organizations'
import { Spinner } from '@/shared/ui'
import type { Organization, User } from '@/shared/types'

export function OwnerStaffPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const [staff, setStaff] = useState<User[]>([])
  const [orgs, setOrgs] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<string | null>(null)

  const orgNameById = useMemo(() => {
    const m = new Map<string, string>()
    for (const o of orgs) m.set(o.id, o.name)
    return m
  }, [orgs])

  const load = async () => {
    setLoading(true)
    try {
      const [people, orgList] = await Promise.all([fetchNetworkStaff(), fetchOrganizations()])
      setStaff(people)
      setOrgs(orgList)
    } catch {
      setStaff([])
      setOrgs([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  if (loading) {
    return <Spinner className="py-20" />
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 stagger-fade-in-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-light text-brand-white">{t('owner.staff.title')}</h2>
          <p className="text-sm text-brand-gray mt-1">{t('owner.staff.subtitle')}</p>
        </div>
        <Link
          to="/owner/staff/invite"
          className="text-xs font-semibold uppercase tracking-widest text-brand-gold hover:underline"
        >
          {t('owner.staff.inviteLink')} →
        </Link>
      </div>

      {message ? <p className="text-xs text-brand-gray-light">{message}</p> : null}

      <ul className="space-y-2 text-sm text-brand-gray-light">
        {staff.map((s) => {
          const orgLabel =
            s.organization_id == null
              ? t('owner.dashboard.unassignedOrg')
              : orgNameById.get(s.organization_id) ?? s.organization_id.slice(0, 8)
          const canDeactivate =
            user &&
            s.id !== user.id &&
            s.role !== 'owner' &&
            s.is_active !== false &&
            s.organization_id != null &&
            s.organization_id === user.organization_id

          return (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border/60 pb-2"
            >
              <div className="min-w-0">
                <span className="text-brand-white">{s.full_name}</span>
                {s.is_active === false ? (
                  <span className="ml-2 text-[10px] uppercase text-brand-gray">
                    ({t('manager.staff.inactive')})
                  </span>
                ) : null}
                <p className="text-[11px] text-brand-gray mt-0.5">
                  {orgLabel} · {s.email}
                </p>
              </div>
              <span className="flex items-center gap-2 shrink-0">
                <span className="text-brand-gray text-xs uppercase">{s.role}</span>
                {canDeactivate ? (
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
          )
        })}
      </ul>
    </div>
  )
}
