import { useEffect, useState } from 'react'
import {
  ensureLoyaltyProfile,
  fetchLoyaltyHistory,
  fetchLoyaltyProfile,
} from '@/entities/user/api/loyalty'
import { LoyaltyProgramCard, type LoyaltyCardState } from './LoyaltyProgramCard'

interface ProfileLoyaltySectionProps {
  clientId: string
}

export function ProfileLoyaltySection({ clientId }: ProfileLoyaltySectionProps) {
  const [loyaltyState, setLoyaltyState] = useState<LoyaltyCardState>({ status: 'loading' })
  const [retryToken, setRetryToken] = useState(0)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoyaltyState({ status: 'loading' })
      await ensureLoyaltyProfile()
      if (cancelled) return

      const [profileRes, historyRes] = await Promise.all([
        fetchLoyaltyProfile(clientId),
        fetchLoyaltyHistory(clientId, 15),
      ])
      if (cancelled) return

      if (profileRes.status === 'error') {
        setLoyaltyState({ status: 'error', message: profileRes.message })
        return
      }
      if (profileRes.status === 'missing') {
        setLoyaltyState({ status: 'missing' })
        return
      }

      const events = historyRes.status === 'ok' ? historyRes.events : []
      setLoyaltyState({ status: 'ok', profile: profileRes.profile, events })
    })()

    return () => {
      cancelled = true
    }
  }, [clientId, retryToken])

  return (
    <LoyaltyProgramCard
      state={loyaltyState}
      onRetry={() => setRetryToken((n) => n + 1)}
    />
  )
}
