import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth'
import { Button, Card, Input, LanguageSwitcher } from '@/shared/ui'

export function LoginPage() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { login, isLoading, error, clearError } = useAuthStore()
  const navigate = useNavigate()

  const errorMessage = useMemo(() => {
    if (!error) return null
    if (error === 'Authentication failed') return t('auth.errors.authFailed')
    if (error === 'User profile not found') return t('auth.errors.profileNotFound')
    if (error === 'Login failed') return t('auth.errors.loginFailed')
    return error
  }, [error, t])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await login(email, password)
      const user = useAuthStore.getState().user
      if (user) {
        switch (user.role) {
          case 'client':
            navigate('/client', { viewTransition: true })
            break
          case 'franchisee':
            navigate('/franchisee', { viewTransition: true })
            break
          case 'production':
            navigate('/production', { viewTransition: true })
            break
          case 'owner':
            navigate('/owner', { viewTransition: true })
            break
          case 'manager':
            navigate('/manager', { viewTransition: true })
            break
          case 'warehouse':
            navigate('/warehouse', { viewTransition: true })
            break
        }
      }
    } catch {
      // error is set in store
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-brand-black px-6 relative">
      <div
        className="absolute z-10"
        style={{ top: 'max(1rem, env(safe-area-inset-top))', right: 'max(1rem, env(safe-area-inset-right))' }}
      >
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-sm stagger-fade-in-up flex flex-col gap-12">
        <div className="text-center">
          <h1 className="text-4xl font-display font-light tracking-tight text-brand-white">
            AVISHU
          </h1>
          <div className="mt-2 w-12 h-px bg-brand-gold mx-auto" />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gray-light">
            {t('auth.tagline')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Input
            label={t('auth.email')}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (error) clearError()
            }}
            placeholder={t('auth.emailPlaceholder')}
            required
          />
          <Input
            label={t('auth.password')}
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              if (error) clearError()
            }}
            placeholder="••••••••"
            required
          />

          {errorMessage && (
            <p className="text-xs text-brand-danger text-center">{errorMessage}</p>
          )}

          <Button
            type="submit"
            fullWidth
            size="lg"
            isLoading={isLoading}
            className="whitespace-normal text-center"
          >
            {t('auth.signIn')}
          </Button>
        </form>

        <div className="border-t border-brand-border pt-8">
          <p className="text-[11px] uppercase tracking-widest text-brand-gray text-center mb-4">
            {t('auth.demoAccounts')}
          </p>
          <Card padding="none" className="divide-y divide-brand-border overflow-hidden">
            <button
              type="button"
              className="w-full text-left px-4 py-3.5 min-h-11 text-xs text-brand-gray-light hover:bg-brand-black/50 transition-colors focus-visible:outline-none focus-visible:bg-brand-black/50"
              onClick={() => {
                setEmail('client@avishu.kz')
                setPassword('demo123456')
              }}
            >
              <span className="text-brand-gold font-semibold uppercase tracking-wider">{t('auth.roleClient')}</span>
              <span className="ml-3 text-brand-gray-light">client@avishu.kz</span>
            </button>
            <button
              type="button"
              className="w-full text-left px-4 py-3.5 min-h-11 text-xs text-brand-gray-light hover:bg-brand-black/50 transition-colors focus-visible:outline-none focus-visible:bg-brand-black/50"
              onClick={() => {
                setEmail('partner@avishu.kz')
                setPassword('demo123456')
              }}
            >
              <span className="text-brand-gold font-semibold uppercase tracking-wider">{t('auth.rolePartner')}</span>
              <span className="ml-3 text-brand-gray-light">partner@avishu.kz</span>
            </button>
            <button
              type="button"
              className="w-full text-left px-4 py-3.5 min-h-11 text-xs text-brand-gray-light hover:bg-brand-black/50 transition-colors focus-visible:outline-none focus-visible:bg-brand-black/50"
              onClick={() => {
                setEmail('production@avishu.kz')
                setPassword('demo123456')
              }}
            >
              <span className="text-brand-gold font-semibold uppercase tracking-wider">{t('auth.roleProduction')}</span>
              <span className="ml-3 text-brand-gray-light">production@avishu.kz</span>
            </button>
            <button
              type="button"
              className="w-full text-left px-4 py-3.5 min-h-11 text-xs text-brand-gray-light hover:bg-brand-black/50 transition-colors focus-visible:outline-none focus-visible:bg-brand-black/50"
              onClick={() => {
                setEmail('owner@avishu.kz')
                setPassword('demo123456')
              }}
            >
              <span className="text-brand-gold font-semibold uppercase tracking-wider">{t('auth.roleOwner')}</span>
              <span className="ml-3 text-brand-gray-light">owner@avishu.kz</span>
            </button>
            <button
              type="button"
              className="w-full text-left px-4 py-3.5 min-h-11 text-xs text-brand-gray-light hover:bg-brand-black/50 transition-colors focus-visible:outline-none focus-visible:bg-brand-black/50"
              onClick={() => {
                setEmail('manager@avishu.kz')
                setPassword('demo123456')
              }}
            >
              <span className="text-brand-gold font-semibold uppercase tracking-wider">{t('auth.roleManager')}</span>
              <span className="ml-3 text-brand-gray-light">manager@avishu.kz</span>
            </button>
            <button
              type="button"
              className="w-full text-left px-4 py-3.5 min-h-11 text-xs text-brand-gray-light hover:bg-brand-black/50 transition-colors focus-visible:outline-none focus-visible:bg-brand-black/50"
              onClick={() => {
                setEmail('warehouse@avishu.kz')
                setPassword('demo123456')
              }}
            >
              <span className="text-brand-gold font-semibold uppercase tracking-wider">{t('auth.roleWarehouse')}</span>
              <span className="ml-3 text-brand-gray-light">warehouse@avishu.kz</span>
            </button>
          </Card>
        </div>
      </div>
    </div>
  )
}
