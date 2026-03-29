import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth'
import { LanguageSwitcher } from '@/shared/ui'
import { cn } from '@/shared/utils'

const navItems = [
  { to: '/manager', labelKey: 'manager.nav.dashboard', end: true },
  { to: '/manager/orders', labelKey: 'manager.nav.orders', end: false },
  { to: '/manager/assortment', labelKey: 'manager.nav.assortment', end: false },
  { to: '/manager/materials', labelKey: 'manager.nav.materials', end: false },
  { to: '/manager/alerts', labelKey: 'manager.nav.alerts', end: false },
  { to: '/manager/checkout', labelKey: 'manager.nav.checkout', end: false },
  { to: '/manager/staff', labelKey: 'manager.nav.staff', end: false },
  { to: '/manager/activity', labelKey: 'manager.nav.activity', end: false },
] as const

function navLinkClass(isActive: boolean, mobile?: boolean) {
  return cn(
    'text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors focus-visible:outline-none focus-visible:text-brand-gold',
    mobile
      ? cn(
          'block w-full text-left py-3 px-4 border-b border-brand-border last:border-b-0',
          isActive ? 'text-brand-gold bg-brand-gold/5' : 'text-brand-gray hover:text-brand-white'
        )
      : cn('py-2 px-4', isActive ? 'text-brand-gold' : 'text-brand-gray hover:text-brand-white')
  )
}

export function ManagerLayout() {
  const { t } = useTranslation()
  const { user, logout } = useAuthStore()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <div className="min-h-screen bg-brand-black flex flex-col">
      <header
        className="sticky top-0 z-30 border-b border-brand-border bg-brand-black/95 backdrop-blur-md px-4 md:px-8 py-3 md:py-4 flex flex-wrap items-center justify-between gap-3"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1 md:flex-initial">
          <h1 className="text-base md:text-lg font-display text-brand-white truncate">
            AVISHU <span className="text-brand-gold text-xs ml-2">MANAGER</span>
          </h1>
          <nav className="hidden md:flex items-center gap-1 ml-4">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                viewTransition
                className={({ isActive }) => navLinkClass(isActive, false)}
              >
                {t(item.labelKey)}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitcher />
          <button
            type="button"
            className="md:hidden min-h-11 min-w-11 text-brand-gray-light"
            aria-label={mobileNavOpen ? t('manager.layout.closeMenu') : t('manager.layout.openMenu')}
            onClick={() => setMobileNavOpen((o) => !o)}
          >
            {mobileNavOpen ? '✕' : '☰'}
          </button>
          <span className="hidden md:inline text-xs text-brand-gray-light truncate max-w-[120px]">
            {user?.full_name}
          </span>
          <button
            type="button"
            onClick={logout}
            className="hidden md:inline text-[11px] font-semibold uppercase tracking-widest text-brand-gray hover:text-brand-white"
          >
            {t('manager.layout.signOut')}
          </button>
        </div>
      </header>
      {mobileNavOpen ? (
        <nav className="md:hidden border-b border-brand-border bg-brand-surface flex flex-col">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => navLinkClass(isActive, true)}
              onClick={() => setMobileNavOpen(false)}
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false)
              logout()
            }}
            className="text-left py-3 px-4 text-[11px] uppercase tracking-widest text-brand-gray"
          >
            {t('manager.layout.signOut')}
          </button>
        </nav>
      ) : null}
      <main className="flex-1 px-4 py-6 md:px-8 md:py-8">
        <Outlet />
      </main>
    </div>
  )
}
