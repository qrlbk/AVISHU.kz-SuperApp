import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store/auth'
import { Button, LanguageSwitcher } from '@/shared/ui'
import { ProfileLoyaltySection } from './ProfileLoyaltySection'

export function ProfilePage() {
  const { t } = useTranslation()
  const { user, logout } = useAuthStore()

  if (!user) return null

  return (
    <div className="px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gray-light mb-6">
            {t('client.profile.title')}
          </h2>
          <div className="space-y-1">
            <p className="text-2xl font-display font-light text-brand-white">
              {user.full_name}
            </p>
            <p className="text-sm text-brand-gray">{user.email}</p>
          </div>
        </div>
        <LanguageSwitcher className="shrink-0" />
      </div>

      <ProfileLoyaltySection key={user.id} clientId={user.id} />

      <Button variant="secondary" fullWidth onClick={logout} className="whitespace-normal text-center">
        {t('client.profile.signOut')}
      </Button>
    </div>
  )
}
