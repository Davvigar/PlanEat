import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase-server'
import { getGroupTypeLabel, formatPrice } from '@/lib/utils'
import BottomNav from '@/components/BottomNav'

export default async function GrupoDashboard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: profile } = await supabase
    .from('profiles').select('id').eq('user_id', user.id).single()
  if (!profile) redirect('/auth')

  const { data: group } = await supabase
    .from('groups').select('*').eq('id', id).single()
  if (!group) notFound()

  const { data: membership } = await supabase
    .from('group_members')
    .select('role, preferences_done')
    .eq('group_id', id)
    .eq('profile_id', profile.id)
    .single()
  if (!membership) redirect('/grupos')

  const { data: members } = await supabase
    .from('group_members')
    .select('role, preferences_done, profiles(name)')
    .eq('group_id', id)

  const { data: menu } = await supabase
    .from('menus').select('status').eq('group_id', id).single()

  const isAdmin = membership.role === 'admin'
  const totalMembers = members?.length ?? 0
  const doneCount = members?.filter((m: any) => m.preferences_done).length ?? 0

  return (
    <div className="pb-20">
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <Link href="/grupos" className="text-xs text-secondary hover:text-primary transition-colors block mb-3">
          Mis grupos
        </Link>
        <h1 className="text-xl font-semibold text-primary">{group.name}</h1>
        <p className="text-sm text-secondary mt-0.5">
          {getGroupTypeLabel(group.type)} · {group.duration_days} {group.duration_days === 1 ? 'día' : 'días'} · {formatPrice(group.budget_per_person)}/persona
        </p>
      </header>

      <div className="divide-y divide-border">
        {/* Mis preferencias */}
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-primary">Mis preferencias</p>
              <p className="text-xs text-secondary mt-0.5">
                {membership.preferences_done ? 'Completadas' : 'Pendiente de rellenar'}
              </p>
            </div>
            <Link
              href={`/grupos/${id}/preferencias`}
              className="text-xs border border-border px-3 py-1.5 text-secondary hover:border-primary hover:text-primary transition-colors"
            >
              {membership.preferences_done ? 'Editar' : 'Rellenar'}
            </Link>
          </div>
        </div>

        {/* Miembros */}
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-primary">Miembros ({totalMembers})</p>
            {isAdmin && (
              <div className="text-xs text-secondary">
                Código: <span className="font-mono font-semibold text-primary">{group.invite_code}</span>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            {members?.map((m: any) => (
              <div key={m.profiles?.name} className="flex items-center justify-between">
                <span className="text-sm text-primary">{m.profiles?.name}</span>
                <div className="flex items-center gap-2">
                  {m.role === 'admin' && (
                    <span className="text-xs text-accent">Admin</span>
                  )}
                  <span className={`text-xs ${m.preferences_done ? 'text-accent' : 'text-secondary'}`}>
                    {m.preferences_done ? 'Listo' : 'Pendiente'}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-secondary mt-3">{doneCount}/{totalMembers} han rellenado preferencias</p>
        </div>

        {/* Menu */}
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-primary">Menú</p>
              <p className="text-xs text-secondary mt-0.5">
                {!menu && 'Sin generar'}
                {menu?.status === 'borrador' && 'Generado, sin votar'}
                {menu?.status === 'votando' && 'Votación abierta'}
                {menu?.status === 'cerrado' && 'Menú cerrado'}
              </p>
            </div>
            <Link
              href={`/grupos/${id}/menu`}
              className="text-xs border border-border px-3 py-1.5 text-secondary hover:border-primary hover:text-primary transition-colors"
            >
              Ver
            </Link>
          </div>
        </div>

        {/* Lista de la compra */}
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-primary">Lista de la compra</p>
              <p className="text-xs text-secondary mt-0.5">Colaborativa, con precios Mercadona</p>
            </div>
            <Link
              href={`/grupos/${id}/lista`}
              className="text-xs border border-border px-3 py-1.5 text-secondary hover:border-primary hover:text-primary transition-colors"
            >
              Ver
            </Link>
          </div>
        </div>

        {/* Ajustes (solo admin) */}
        {isAdmin && (
          <div className="px-4 py-4">
            <Link
              href={`/grupos/${id}/ajustes`}
              className="text-sm text-secondary hover:text-primary transition-colors"
            >
              Ajustes del grupo
            </Link>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  )
}
