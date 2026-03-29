import { useTranslation } from 'react-i18next'
import { Check, Coins, Gift, Lock, Sparkles, Tag } from 'lucide-react'
import type { LoyaltyPointEvent, LoyaltyProfile } from '@/shared/types'
import {
  LOYALTY_TIER_ORDER,
  getNextTierName,
  getTierIndex,
  isTopTier,
  normalizeTierName,
  tierToI18nKey,
} from '@/entities/user/model/loyaltyTiers'
import { cn, formatDate } from '@/shared/utils'

export type LoyaltyCardState =
  | { status: 'loading' }
  | { status: 'ok'; profile: LoyaltyProfile; events: LoyaltyPointEvent[] }
  | { status: 'missing' }
  | { status: 'error'; message?: string }

interface LoyaltyProgramCardProps {
  state: LoyaltyCardState
  onRetry?: () => void
}

function eventReasonLabel(reason: string, t: (k: string) => string): string {
  if (reason === 'order_ready') return t('client.profile.loyalty.eventReasonOrderReady')
  return reason
}

export function LoyaltyProgramCard({ state, onRetry }: LoyaltyProgramCardProps) {
  const { t } = useTranslation()

  if (state.status === 'loading') {
    return (
      <div
        className="rounded-xl border border-brand-border/80 bg-gradient-to-b from-brand-charcoal/50 to-brand-surface/80 p-6 space-y-6 animate-pulse motion-reduce:animate-none"
        aria-busy="true"
        aria-label={t('client.profile.loyalty.loadingLabel')}
      >
        <div className="h-3 w-32 bg-brand-border rounded" />
        <div className="h-8 w-48 bg-brand-border rounded" />
        <div className="h-2 w-full bg-brand-border rounded" />
        <div className="h-16 w-full bg-brand-border rounded" />
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <section
        className="rounded-xl border border-red-500/25 bg-brand-black/40 p-6 space-y-4"
        aria-labelledby="loyalty-error-title"
      >
        <h3 id="loyalty-error-title" className="text-sm font-medium text-brand-white">
          {t('client.profile.loyalty.loadError')}
        </h3>
        {state.message ? (
          <p className="text-xs text-brand-gray">{state.message}</p>
        ) : null}
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="text-xs font-semibold uppercase tracking-widest text-brand-gold hover:text-brand-gold/90"
          >
            {t('client.profile.loyalty.retry')}
          </button>
        ) : null}
      </section>
    )
  }

  const points = state.status === 'ok' ? state.profile.points : 0
  const level = state.status === 'ok' ? state.profile.level : 'Bronze'
  const progress = state.status === 'ok' ? state.profile.progress_percent : 0
  const events = state.status === 'ok' ? state.events : []

  const normalized = normalizeTierName(level)
  const currentIdx = getTierIndex(level)
  const nextTier = getNextTierName(level)
  const top = isTopTier(level)
  const headingId = 'loyalty-program-heading'

  return (
    <section
      className="rounded-xl border border-brand-gold/20 bg-gradient-to-br from-brand-charcoal via-brand-surface to-brand-black p-6 sm:p-8 space-y-8 shadow-[0_0_0_1px_rgba(201,169,110,0.08)]"
      aria-labelledby={headingId}
    >
      <header className="space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-brand-gold/90">
          {t('client.profile.loyalty.badge')}
        </p>
        <h3 id={headingId} className="text-xl sm:text-2xl font-display font-light text-brand-white tracking-tight">
          {t('client.profile.loyaltyTitle')}
        </h3>
        <p className="text-sm text-brand-gray leading-relaxed max-w-md">
          {t('client.profile.loyalty.subtitle')}
        </p>
      </header>

      {state.status === 'missing' ? (
        <p className="text-sm text-brand-gray-light border border-dashed border-brand-border/80 rounded-lg px-4 py-3 bg-brand-black/30">
          {t('client.profile.loyalty.missingHint')}
        </p>
      ) : null}

      {/* Tier roadmap */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-brand-gray-light mb-4">
          {t('client.profile.loyalty.tierRoadmap')}
        </p>
        <div className="flex items-center justify-between gap-1 sm:gap-2">
          {LOYALTY_TIER_ORDER.map((tier, idx) => {
            const tierState =
              idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : 'locked'
            return (
              <div
                key={tier}
                className="flex flex-col items-center flex-1 min-w-0 gap-2"
              >
                <div
                  className={cn(
                    'relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border transition-colors',
                    tierState === 'done' &&
                      'border-brand-gold/70 bg-brand-gold/15 text-brand-gold',
                    tierState === 'current' &&
                      'border-brand-gold ring-2 ring-brand-gold/35 ring-offset-2 ring-offset-brand-black text-brand-gold',
                    tierState === 'locked' &&
                      'border-brand-border bg-brand-black/40 text-brand-gray'
                  )}
                >
                  {tierState === 'done' ? (
                    <Check className="w-4 h-4" strokeWidth={2.5} aria-hidden />
                  ) : tierState === 'locked' ? (
                    <Lock className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden />
                  ) : (
                    <Sparkles className="w-4 h-4" strokeWidth={1.5} aria-hidden />
                  )}
                </div>
                <span
                  className={cn(
                    'text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.12em] text-center leading-tight line-clamp-2',
                    tierState === 'current' ? 'text-brand-gold' : 'text-brand-gray-light'
                  )}
                >
                  {t(`client.profile.loyalty.tier.${tierToI18nKey(tier)}`)}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Current level + progress */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-brand-gray-light mb-1">
              {t('client.profile.loyalty.currentTier')}
            </p>
            <p className="text-2xl font-display text-brand-white">
              {t(`client.profile.loyalty.tier.${tierToI18nKey(normalized)}`)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-widest text-brand-gray-light mb-1 flex items-center justify-end gap-1.5">
              <Coins className="w-3.5 h-3.5 text-brand-gold" strokeWidth={1.5} aria-hidden />
              {t('client.profile.loyalty.pointsBalance')}
            </p>
            <p className="text-2xl font-display text-brand-white tabular-nums">{points}</p>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span id="loyalty-progress-label" className="text-[11px] uppercase tracking-widest text-brand-gray-light">
              {t('client.profile.progress')}
            </span>
            <span className="text-xs text-brand-gold tabular-nums font-medium">{progress}%</span>
          </div>
          <div
            className="h-1.5 w-full rounded-full bg-brand-border overflow-hidden"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.max(0, progress))}
            aria-labelledby="loyalty-progress-label"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-gold/80 to-brand-gold transition-all duration-700 ease-out"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-brand-gray leading-relaxed">
            {top
              ? t('client.profile.loyalty.topTier')
              : t('client.profile.loyalty.progressLine', {
                  percent: progress,
                  next: t(`client.profile.loyalty.tier.${tierToI18nKey(nextTier!)}`),
                })}
          </p>
        </div>
      </div>

      {/* History */}
      {state.status === 'ok' ? (
        <div className="pt-2 border-t border-brand-border/60 space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-brand-gray-light">
            {t('client.profile.loyalty.historyTitle')}
          </p>
          {events.length === 0 ? (
            <p className="text-sm text-brand-gray">{t('client.profile.loyalty.historyEmpty')}</p>
          ) : (
            <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {events.map((ev) => (
                <li
                  key={ev.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 text-sm border-b border-brand-border/40 pb-2 last:border-0 last:pb-0"
                >
                  <span className="text-brand-gray-light tabular-nums">
                    {formatDate(ev.created_at)}
                  </span>
                  <span className="text-brand-white font-medium tabular-nums">
                    +{ev.delta}
                  </span>
                  <span className="text-xs text-brand-gray w-full sm:w-auto sm:text-right">
                    {eventReasonLabel(ev.reason, t)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {/* Benefits */}
      <div className="pt-2 border-t border-brand-border/60 space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-brand-gray-light">
          {t('client.profile.loyalty.benefitsTitle')}
        </p>
        <ul className="grid gap-3 sm:grid-cols-2">
          <li className="flex gap-3 text-sm text-brand-gray-light leading-snug">
            <Tag className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden />
            <span>{t('client.profile.loyalty.benefit1')}</span>
          </li>
          <li className="flex gap-3 text-sm text-brand-gray-light leading-snug">
            <Gift className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden />
            <span>{t('client.profile.loyalty.benefit2')}</span>
          </li>
          <li className="flex gap-3 text-sm text-brand-gray-light leading-snug sm:col-span-2">
            <Sparkles className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden />
            <span>{t('client.profile.loyalty.benefit3')}</span>
          </li>
        </ul>
      </div>

      {/* How it works */}
      <div className="rounded-lg border border-dashed border-brand-border/80 bg-brand-black/30 px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-gold/90 mb-2">
          {t('client.profile.loyalty.howItWorksTitle')}
        </p>
        <p className="text-xs text-brand-gray leading-relaxed">
          {t('client.profile.loyalty.howItWorksBody')}
        </p>
      </div>
    </section>
  )
}
