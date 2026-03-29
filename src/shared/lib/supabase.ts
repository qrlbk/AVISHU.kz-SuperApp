import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

const isPlaceholderConfig =
  !supabaseUrl ||
  !supabaseAnonKey ||
  supabaseUrl.includes('your-project') ||
  supabaseAnonKey === 'your-anon-key'

if (isPlaceholderConfig) {
  console.warn(
    '[AVISHU] Supabase: set real VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env (see README and dashboard.supabase.com). Placeholder config does not connect to a live project.'
  )
}

/**
 * Local Supabase in .env is usually http://127.0.0.1:54321. That works on the
 * laptop only: on a phone, 127.0.0.1 is the phone itself, so auth/API "load failed".
 * In dev, if the app is opened via a LAN hostname (e.g. http://172.x.x.x:5173),
 * rewrite the API host to match so requests hit the machine running Docker.
 */
function resolveSupabaseUrlForDev(url: string): string {
  if (!import.meta.env.DEV || typeof window === 'undefined') return url

  const pageHost = window.location.hostname
  const openedViaLanIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(pageHost)
  const openedViaMdns = pageHost.endsWith('.local') && pageHost !== 'localhost.local'
  if (!openedViaLanIp && !openedViaMdns) return url

  try {
    const u = new URL(url)
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
      u.hostname = pageHost
      return u.toString().replace(/\/$/, '')
    }
  } catch {
    /* ignore */
  }
  return url
}

const rawUrl = supabaseUrl || 'https://placeholder.supabase.co'
const resolvedUrl = resolveSupabaseUrlForDev(rawUrl)

export const supabase = createClient(
  resolvedUrl,
  supabaseAnonKey || 'placeholder-key'
)
