/** Ordered membership tiers (low → high). Names align with DB `level` values. */
export const LOYALTY_TIER_ORDER = ['Bronze', 'Silver', 'Gold', 'Platinum'] as const

export type LoyaltyTierName = (typeof LOYALTY_TIER_ORDER)[number]

export function normalizeTierName(level: string): LoyaltyTierName {
  const key = level.trim().toLowerCase()
  const found = LOYALTY_TIER_ORDER.find((t) => t.toLowerCase() === key)
  return found ?? 'Bronze'
}

export function getTierIndex(level: string): number {
  return LOYALTY_TIER_ORDER.indexOf(normalizeTierName(level))
}

export function getNextTierName(level: string): LoyaltyTierName | null {
  const i = getTierIndex(level)
  if (i < 0 || i >= LOYALTY_TIER_ORDER.length - 1) return null
  return LOYALTY_TIER_ORDER[i + 1]
}

export function isTopTier(level: string): boolean {
  return getNextTierName(level) === null
}

/** i18n key suffix: client.profile.loyalty.tier.bronze etc. */
export function tierToI18nKey(tier: LoyaltyTierName): string {
  return tier.toLowerCase()
}
