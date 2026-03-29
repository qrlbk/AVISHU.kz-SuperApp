import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth'
import { LanguageSwitcher } from '@/shared/ui'
import { cn } from '@/shared/utils'

export function WarehouseLayout() {
  const { t } = useTranslation()
  const { logout } = useAuthStore()
  const [open, setOpen] = useState(false)

  return (
    <div className="min-h-screen bg-brand-black flex flex-col">
      <header
        className="sticky top-0 z-30 border-b border-brand-border bg-brand-black/95 px-4 py-3 flex items-center justify-between gap-3"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <nav className="flex items-center gap-4 min-w-0">
          <NavLink
            to="/warehouse"
            end
            className={({ isActive }) =>
              cn(
                'text-base font-display text-brand-white shrink-0',
                isActive && 'text-brand-gold'
              )
            }
          >
            AVISHU <span className="text-xs text-brand-gold ml-2">{t('warehouse.nav.stock')}</span>
          </NavLink>
          <NavLink
            to="/warehouse/orders"
            className={({ isActive }) =>
              cn(
                'text-[11px] uppercase tracking-widest shrink-0',
                isActive ? 'text-brand-gold' : 'text-brand-gray hover:text-brand-white'
              )
            }
          >
            {t('warehouse.nav.orders')}
          </NavLink>
          <NavLink
            to="/warehouse/alerts"
            className={({ isActive }) =>
              cn(
                'text-[11px] uppercase tracking-widest shrink-0',
                isActive ? 'text-brand-gold' : 'text-brand-gray hover:text-brand-white'
              )
            }
          >
            {t('warehouse.nav.alerts')}
          </NavLink>
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <button type="button" className="md:hidden p-2 text-brand-gray" onClick={() => setOpen((o) => !o)}>
            {open ? '✕' : '☰'}
          </button>
          <button
            type="button"
            onClick={logout}
            className="hidden md:inline text-[11px] uppercase tracking-widest text-brand-gray hover:text-brand-white"
          >
            {t('warehouse.layout.signOut')}
          </button>
        </div>
      </header>
      {open ? (
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            logout()
          }}
          className="md:hidden text-left px-4 py-3 border-b border-brand-border text-xs uppercase text-brand-gray"
        >
          {t('warehouse.layout.signOut')}
        </button>
      ) : null}
      <main className="flex-1 px-4 py-6 md:px-8">
        <Outlet />
      </main>
    </div>
  )
}
