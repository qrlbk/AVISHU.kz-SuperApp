import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth'
import { LanguageSwitcher } from '@/shared/ui'
import { cn } from '@/shared/utils'

const navItems = [
  { to: '/franchisee', labelKey: 'franchisee.nav.dashboard', end: true },
  { to: '/franchisee/orders', labelKey: 'franchisee.nav.orders', end: false },
] as const

function navLinkClass(isActive: boolean, mobile?: boolean) {
  return cn(
    'text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors focus-visible:outline-none focus-visible:text-brand-gold',
    mobile
      ? cn(
          'block w-full text-left py-3 px-4 border-b border-brand-border last:border-b-0',
          isActive ? 'text-brand-gold bg-brand-gold/5' : 'text-brand-gray hover:text-brand-white'
        )
      : cn(
          'py-2 px-4',
          isActive ? 'text-brand-gold' : 'text-brand-gray hover:text-brand-white'
        )
  )
}

export function FranchiseeLayout() {
  const { t } = useTranslation()
  const { user, logout } = useAuthStore()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <div className="min-h-screen bg-brand-black flex flex-col">
      <header
        className="sticky top-0 z-30 border-b border-brand-border bg-brand-black/95 backdrop-blur-md supports-[backdrop-filter]:bg-brand-black/80 px-4 md:px-8 py-3 md:py-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1 md:flex-initial md:max-w-none">
          <h1 className="text-base md:text-lg font-display tracking-tight text-brand-white truncate">
            AVISHU{' '}
            <span className="text-brand-gray-light font-sans text-[10px] md:text-xs ml-1 md:ml-2 whitespace-nowrap">
              {t('common.partner')}
            </span>
          </h1>
          <nav className="hidden md:flex items-center gap-1 ml-6">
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

        <div className="flex items-center gap-2 md:gap-4 shrink-0 flex-wrap justify-end">
          <LanguageSwitcher />
          <button
            type="button"
            className="md:hidden inline-flex items-center justify-center min-h-11 min-w-11 rounded-sm text-brand-gray-light hover:text-brand-white transition-colors focus-visible:outline-none focus-visible:text-brand-gold"
            aria-expanded={mobileNavOpen}
            aria-controls="franchisee-mobile-nav"
            aria-label={mobileNavOpen ? t('franchisee.layout.closeMenu') : t('franchisee.layout.openMenu')}
            onClick={() => setMobileNavOpen((open) => !open)}
          >
            {mobileNavOpen ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>

          <span className="hidden md:inline text-xs text-brand-gray-light max-w-[160px] lg:max-w-[220px] truncate">
            {user?.full_name}
          </span>
          <button
            type="button"
            onClick={logout}
            className="hidden md:inline text-[11px] font-semibold uppercase tracking-widest text-brand-gray hover:text-brand-white transition-colors py-2 focus-visible:outline-none focus-visible:text-brand-gold"
          >
            {t('franchisee.layout.signOut')}
          </button>
        </div>
      </header>

      {mobileNavOpen ? (
        <div
          id="franchisee-mobile-nav"
          className="md:hidden border-b border-brand-border bg-brand-surface z-20 animate-fade-in"
        >
          <nav className="flex flex-col">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                viewTransition
                className={({ isActive }) => navLinkClass(isActive, true)}
                onClick={() => setMobileNavOpen(false)}
              >
                {t(item.labelKey)}
              </NavLink>
            ))}
          </nav>
          <div className="px-4 py-4 space-y-3 border-t border-brand-border">
            <p className="text-xs text-brand-gray-light truncate">{user?.full_name}</p>
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false)
                logout()
              }}
              className="w-full text-left text-[11px] font-semibold uppercase tracking-widest text-brand-gray hover:text-brand-white transition-colors py-2 focus-visible:outline-none focus-visible:text-brand-gold"
            >
              {t('franchisee.layout.signOut')}
            </button>
          </div>
        </div>
      ) : null}

      <main className="flex-1 px-4 py-6 md:px-8 md:py-8 min-h-0">
        <Outlet />
      </main>
    </div>
  )
}
