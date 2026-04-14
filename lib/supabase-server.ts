import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

function safeUrl(val: string | undefined): string {
  if (!val) return 'https://placeholder.supabase.co'
  try { new URL(val); return val } catch { return 'https://placeholder.supabase.co' }
}

export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    safeUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder',
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}
