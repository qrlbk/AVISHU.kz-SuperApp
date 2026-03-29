import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/utils'

const LANGS = [
  { code: 'en', labelKey: 'lang.en' },
  { code: 'kk', labelKey: 'lang.kk' },
  { code: 'ru', labelKey: 'lang.ru' },
] as const

function matchesLang(resolved: string, code: string): boolean {
  const base = resolved.split('-')[0]?.toLowerCase() ?? ''
  return base === code
}

export function LanguageSwitcher({ className }: { className?: string }) {
  const { i18n, t } = useTranslation()
  const resolved = i18n.resolvedLanguage ?? i18n.language

  return (
    <div
      className={cn(
        'inline-flex items-center gap-0.5 rounded-lg border border-brand-border p-0.5 bg-brand-surface/80',
        className
      )}
      role="group"
      aria-label={t('lang.label')}
    >
      {LANGS.map(({ code, labelKey }) => (
        <button
          key={code}
          type="button"
          onClick={() => void i18n.changeLanguage(code)}
          className={cn(
            'px-2 sm:px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider rounded-md transition-colors min-h-9 min-w-[2.25rem]',
            matchesLang(resolved, code)
              ? 'bg-brand-gold text-brand-black'
              : 'text-brand-gray-light hover:text-brand-white'
          )}
        >
          {t(labelKey)}
        </button>
      ))}
    </div>
  )
}
