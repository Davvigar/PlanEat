import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase-server'
import { getGroupTypeLabel } from '@/lib/utils'
import BottomNav from '@/components/BottomNav'

export default async function GruposPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  const { data: memberships } = await supabase
    .from('group_members')
    .select('group_id, role, preferences_done, groups(*)')
    .eq('profile_id', profile?.id)
    .order('joined_at', { ascending: false })

  const groups = memberships ?? []

  return (
    <div className="pb-20">
      <header className="px-4 pt-8 pb-4 border-b border-border flex items-end justify-between">
        <div>
          <h1 className="text-xl font-semibold text-primary">Mis grupos</h1>
          <p className="text-sm text-secondary mt-0.5">{groups.length} {groups.length === 1 ? 'grupo' : 'grupos'}</p>
        </div>
      </header>

      {groups.length === 0 ? (
        <div className="px-4 pt-12 text-center">
          <p className="text-sm text-secondary mb-6">Todavía no eres parte de ningún grupo.</p>
          <div className="flex flex-col gap-3">
            <Link href="/grupos/nuevo" className="block w-full bg-accent text-white text-sm font-medium py-3 text-center hover:bg-accent/90 transition-colors">
              Crear un grupo
            </Link>
            <Link href="/grupos/unirse" className="block w-full border border-border text-sm text-primary py-3 text-center hover:bg-border/30 transition-colors">
              Unirme con código
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="divide-y divide-border">
            {groups.map((m: any) => {
              const g = m.groups
              return (
                <Link
                  key={g.id}
                  href={`/grupos/${g.id}`}
                  className="flex items-center justify-between px-4 py-4 hover:bg-border/20 transition-colors active:bg-border/40"
                >
                  <div>
                    <p className="text-sm font-medium text-primary">{g.name}</p>
                    <p className="text-xs text-secondary mt-0.5">
                      {getGroupTypeLabel(g.type)} · {g.duration_days} {g.duration_days === 1 ? 'día' : 'días'} · {g.budget_per_person}€/persona
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {m.role === 'admin' && (
                      <span className="text-xs text-accent border border-accent px-1.5 py-0.5">Admin</span>
                    )}
                    {!m.preferences_done && (
                      <span className="text-xs text-orange-500">Pendiente</span>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>

          <div className="px-4 pt-5 flex flex-col gap-3">
            <Link href="/grupos/nuevo" className="block w-full bg-accent text-white text-sm font-medium py-3 text-center hover:bg-accent/90 transition-colors">
              Crear grupo
            </Link>
            <Link href="/grupos/unirse" className="block w-full border border-border text-sm text-primary py-3 text-center hover:bg-border/30 transition-colors">
              Unirme con código
            </Link>
          </div>
        </>
      )}

      <BottomNav />
    </div>
  )
}
