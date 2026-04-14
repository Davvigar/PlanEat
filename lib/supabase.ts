import { createBrowserClient } from '@supabase/ssr'

function safeUrl(val: string | undefined): string {
  if (!val) return 'https://placeholder.supabase.co'
  try { new URL(val); return val } catch { return 'https://placeholder.supabase.co' }
}

export function createClient() {
  return createBrowserClient(
    safeUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder'
  )
}
