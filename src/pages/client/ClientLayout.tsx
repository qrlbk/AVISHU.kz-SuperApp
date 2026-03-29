import { Home, Package, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { cn } from '@/shared/utils'

const navItems = [
  { to: '/client', labelKey: 'client.nav.home', end: true, Icon: Home },
  { to: '/client/orders', labelKey: 'client.nav.orders', end: false, Icon: Package },
  { to: '/client/profile', labelKey: 'client.nav.profile', end: false, Icon: UserRound },
] as const

const productDetailPath = /^\/client\/product\/[^/]+$/

function ClientChrome() {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const isProductDetail = productDetailPath.test(location.pathname)

  return (
    <>
      <header
        className={cn(
          'border-b border-brand-border px-6 py-4 flex items-center shrink-0',
          isProductDetail &&
            'sticky top-0 z-30 bg-brand-black/95 backdrop-blur-md supports-[backdrop-filter]:bg-brand-black/80'
        )}
        style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
      >
        {isProductDetail ? (
          <>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-gray-light hover:text-brand-gold transition-colors min-h-11 min-w-11 flex items-center justify-start -ml-2 pl-2 pr-2 focus-visible:outline-none focus-visible:text-brand-gold shrink-0"
            >
              {t('client.header.back')}
            </button>
            <h1 className="flex-1 text-center text-base font-display tracking-tight text-brand-white pointer-events-none select-none min-w-0">
              AVISHU
            </h1>
            <div className="w-8 h-px bg-brand-gold shrink-0" aria-hidden />
          </>
        ) : (
          <>
            <h1 className="text-lg font-display tracking-tight text-brand-white">AVISHU</h1>
            <div className="w-8 h-px bg-brand-gold" />
          </>
        )}
      </header>

      <main className="flex-1 min-h-0">
        <Outlet />
      </main>

      {!isProductDetail && (
        <nav
          className="border-t border-brand-border bg-brand-black sticky bottom-0 z-20"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="flex items-center justify-around py-3 min-h-[52px]">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                viewTransition
                aria-label={t(item.labelKey)}
                className={({ isActive }) =>
                  cn(
                    'relative min-w-0 max-w-[33%] text-[10px] font-semibold uppercase tracking-[0.12em] py-2 px-2 sm:px-3 min-h-11 flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:text-brand-gold leading-tight text-center',
                    isActive ? 'text-brand-gold' : 'text-brand-gray hover:text-brand-white'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <item.Icon
                      className={cn(
                        'w-5 h-5 shrink-0 motion-safe:transition-transform motion-safe:duration-300',
                        isActive && 'scale-105'
                      )}
                      strokeWidth={1.5}
                      aria-hidden
                    />
                    <span className="line-clamp-2">{t(item.labelKey)}</span>
                    <span
                      className={cn(
                        'h-px rounded-full bg-brand-gold motion-safe:transition-all motion-safe:duration-300 motion-safe:ease-out',
                        isActive ? 'w-8 opacity-100' : 'w-0 opacity-0'
                      )}
                      aria-hidden
                    />
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </>
  )
}

export function ClientLayout() {
  return (
    <div className="min-h-screen bg-brand-black flex flex-col">
      <ClientChrome />
    </div>
  )
}
