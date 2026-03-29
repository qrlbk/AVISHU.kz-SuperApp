import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth'
import { LanguageSwitcher } from '@/shared/ui'

export function ProductionLayout() {
  const { t } = useTranslation()
  const { user, logout } = useAuthStore()

  return (
    <div className="min-h-screen bg-brand-black flex flex-col font-mono">
      <header className="border-b border-brand-border px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-3 h-3 bg-production-action rounded-full animate-pulse shrink-0" />
          <h1 className="text-xs sm:text-sm font-bold uppercase tracking-widest text-brand-white truncate">
            {t('production.layout.title')}
          </h1>
        </div>
        <div className="flex items-center gap-3 sm:gap-6 shrink-0 flex-wrap justify-end">
          <LanguageSwitcher />
          <span className="text-xs text-brand-gray-light max-w-[120px] sm:max-w-none truncate">{user?.full_name}</span>
          <button
            type="button"
            onClick={logout}
            className="text-xs font-bold uppercase tracking-widest text-brand-gray hover:text-brand-white transition-colors"
          >
            {t('production.layout.exit')}
          </button>
        </div>
      </header>

      <main className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  )
}
