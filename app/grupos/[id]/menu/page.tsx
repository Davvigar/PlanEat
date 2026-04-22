'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Button from '@/components/ui/Button'
import { formatPrice, getMealTypeLabel } from '@/lib/utils'
import type { MenuOption, MenuStatus } from '@/types'

type SkippedSlot = { day: number; meal_type: string }
type MenuState = { id: string; status: MenuStatus; skipped_slots: SkippedSlot[] }
type DayGroup = { day: number; comida: MenuOption[]; cena: MenuOption[] }

export default function MenuPage({ params }: { params: { id: string } }) {
  const { id } = params
  const router = useRouter()
  const supabase = createClient()

  const [menu, setMenu] = useState<MenuState | null>(null)
  const [options, setOptions] = useState<MenuOption[]>([])
  const [votes, setVotes] = useState<Record<string, string>>({})
  const [voteNames, setVoteNames] = useState<Record<string, string[]>>({})
  const [isAdmin, setIsAdmin] = useState(false)
  const [profileId, setProfileId] = useState<string | null>(null)
  const [memberCount, setMemberCount] = useState(0)
  const [generating, setGenerating] = useState(false)
  const [loading, setLoading] = useState(true)

  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dragOverSlot, setDragOverSlot] = useState<{ day: number; meal_type: string } | null>(null)

  useEffect(() => { loadData() }, [id])

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth'); return }

    const { data: profile } = await supabase.from('profiles').select('id').eq('user_id', user.id).single()
    if (!profile) return
    setProfileId(profile.id)

    const { data: membership } = await supabase
      .from('group_members').select('role').eq('group_id', id).eq('profile_id', profile.id).single()
    setIsAdmin(membership?.role === 'admin')

    const { count } = await supabase.from('group_members').select('id', { count: 'exact', head: true }).eq('group_id', id)
    setMemberCount(count ?? 1)

    const { data: menuData } = await supabase.from('menus').select('*').eq('group_id', id).maybeSingle()
    if (menuData) {
      setMenu({ ...menuData, skipped_slots: menuData.skipped_slots ?? [] })

      const { data: optData } = await supabase.from('menu_options').select('*').eq('menu_id', menuData.id)
      setOptions(optData ?? [])

      const { data: voteData } = await supabase
        .from('menu_votes').select('menu_option_id, day, meal_type').eq('profile_id', profile.id)
      const voteMap: Record<string, string> = {}
      voteData?.forEach((v: any) => { voteMap[`${v.day}-${v.meal_type}`] = v.menu_option_id })
      setVotes(voteMap)

      const { data: allVotes } = await supabase
        .from('menu_votes').select('menu_option_id, profiles(name)').eq('menu_id', menuData.id)
      const namesMap: Record<string, string[]> = {}
      allVotes?.forEach((v: any) => {
        const name = v.profiles?.name
        if (!name) return
        if (!namesMap[v.menu_option_id]) namesMap[v.menu_option_id] = []
        namesMap[v.menu_option_id].push(name)
      })
      setVoteNames(namesMap)
    }
    setLoading(false)
  }

  function isSkipped(day: number, mealType: string) {
    return menu?.skipped_slots?.some(s => s.day === day && s.meal_type === mealType) ?? false
  }

  async function handleToggleSkip(day: number, mealType: string) {
    if (!menu || !isAdmin) return
    const current = menu.skipped_slots ?? []
    const alreadySkipped = isSkipped(day, mealType)
    const newSlots = alreadySkipped
      ? current.filter(s => !(s.day === day && s.meal_type === mealType))
      : [...current, { day, meal_type: mealType }]
    await supabase.from('menus').update({ skipped_slots: newSlots }).eq('id', menu.id)
    setMenu(prev => prev ? { ...prev, skipped_slots: newSlots } : null)
  }

  async function handleGenerate() {
    setGenerating(true)
    const res = await fetch(`/api/grupos/${id}/generar-menu`, { method: 'POST' })
    if (res.ok) {
      await loadData()
    } else {
      const body = await res.json().catch(() => ({}))
      alert(`Error al generar el menú: ${body.error ?? res.status}`)
    }
    setGenerating(false)
  }

  async function handleDrop(targetDay: number, targetMealType: 'comida' | 'cena') {
    if (!draggingId || !isAdmin || menu?.status !== 'borrador') {
      setDraggingId(null)
      setDragOverSlot(null)
      return
    }
    const opt = options.find(o => o.id === draggingId)
    if (!opt || (opt.day === targetDay && opt.meal_type === targetMealType)) {
      setDraggingId(null)
      setDragOverSlot(null)
      return
    }
    const { error } = await supabase.from('menu_options')
      .update({ day: targetDay, meal_type: targetMealType })
      .eq('id', draggingId)
    if (error) { alert(`Error al mover el plato: ${error.message}`); setDraggingId(null); setDragOverSlot(null); return }
    setOptions(prev => prev.map(o =>
      o.id === draggingId ? { ...o, day: targetDay, meal_type: targetMealType } : o
    ))
    setOptions(prev => prev.map(o =>
      o.id === draggingId ? { ...o, day: targetDay, meal_type: targetMealType } : o
    ))
    setDraggingId(null)
    setDragOverSlot(null)
  }

  async function handleVote(option: MenuOption) {
    if (!profileId || menu?.status !== 'votando') return
    const key = `${option.day}-${option.meal_type}`
    const prevVote = votes[key]
    if (prevVote === option.id) return

    if (prevVote) {
      await supabase.from('menu_votes')
        .delete()
        .eq('profile_id', profileId)
        .eq('day', option.day)
        .eq('meal_type', option.meal_type)
    }
    await supabase.from('menu_votes').insert({
      menu_option_id: option.id,
      menu_id: menu!.id,
      profile_id: profileId,
      day: option.day,
      meal_type: option.meal_type,
    })
    setVotes(prev => ({ ...prev, [key]: option.id }))
  }

  async function handleCloseVoting() {
    if (!menu) return
    await supabase.from('menus').update({ status: 'cerrado', closed_at: new Date().toISOString() }).eq('id', menu.id)
    setMenu(prev => prev ? { ...prev, status: 'cerrado' } : null)
  }

  // Collect all days that exist in options
  const allDays = Array.from(new Set(options.map(o => o.day))).sort((a, b) => a - b)
  const byDay: DayGroup[] = allDays.map(d => ({
    day: d,
    comida: options.filter(o => o.day === d && o.meal_type === 'comida'),
    cena: options.filter(o => o.day === d && o.meal_type === 'cena'),
  }))

  const canDrag = isAdmin && menu?.status === 'borrador'

  if (loading) return <div className="px-4 pt-8 text-sm text-secondary">Cargando...</div>

  return (
    <div className="pb-8">
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <button onClick={() => router.push(`/grupos/${id}`)} className="text-xs text-secondary hover:text-primary block mb-3">
          Atrás
        </button>
        <div className="flex items-start justify-between">
          <h1 className="text-xl font-semibold text-primary">Menú</h1>
          {menu && (
            <span className="text-xs border border-border text-secondary px-2 py-0.5">
              {menu.status === 'borrador' && 'Sin publicar'}
              {menu.status === 'votando' && 'Votando'}
              {menu.status === 'cerrado' && 'Cerrado'}
            </span>
          )}
        </div>
        {memberCount > 0 && (
          <p className="text-xs text-secondary mt-1">{memberCount} persona{memberCount !== 1 ? 's' : ''} en el grupo</p>
        )}
        {canDrag && (
          <p className="text-xs text-secondary mt-1">Arrastra los platos para moverlos entre días y comidas.</p>
        )}
      </header>

      {!menu && isAdmin && (
        <div className="px-4 py-6 text-center">
          <p className="text-sm text-secondary mb-1">Cuando todos hayan rellenado sus preferencias, genera el menú.</p>
          <p className="text-xs text-secondary mb-4">
            {memberCount === 1 ? 'Solo hay 1 persona en el grupo.' : `${memberCount} personas en el grupo.`}
          </p>
          <Button onClick={handleGenerate} loading={generating}>
            Generar menú con IA
          </Button>
        </div>
      )}

      {!menu && !isAdmin && (
        <div className="px-4 py-6 text-center">
          <p className="text-sm text-secondary">El admin todavía no ha generado el menú.</p>
        </div>
      )}

      {menu && byDay.length === 0 && (
        <div className="px-4 py-6 text-center">
          <p className="text-sm text-secondary">El menú está vacío.</p>
        </div>
      )}

      {byDay.map(day => (
        <div key={day.day} className="border-b border-border">
          <div className="px-4 py-3 bg-bg">
            <h2 className="text-sm font-semibold text-primary">Día {day.day}</h2>
          </div>

          {(['comida', 'cena'] as const).map(mealType => {
            const mealOptions = mealType === 'comida' ? day.comida : day.cena
            const voted = votes[`${day.day}-${mealType}`]
            const skipped = isSkipped(day.day, mealType)
            const isDropTarget = dragOverSlot?.day === day.day && dragOverSlot?.meal_type === mealType

            return (
              <div
                key={mealType}
                className={[
                  'border-t border-border transition-colors',
                  isDropTarget ? 'bg-accent/5' : '',
                ].join(' ')}
                onDragOver={e => {
                  if (!canDrag) return
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'move'
                  setDragOverSlot({ day: day.day, meal_type: mealType })
                }}
                onDragLeave={e => {
                  // Only clear if leaving the container entirely
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragOverSlot(null)
                  }
                }}
                onDrop={e => { e.preventDefault(); handleDrop(day.day, mealType) }}
              >
                <div className="px-4 py-2 flex items-center justify-between">
                  <p className={`text-xs font-medium uppercase tracking-wide ${skipped ? 'text-border' : 'text-secondary'}`}>
                    {getMealTypeLabel(mealType)}
                    {isDropTarget && (
                      <span className="ml-2 text-accent normal-case font-normal">Soltar aquí</span>
                    )}
                  </p>
                  {isAdmin && (
                    <button
                      onClick={() => handleToggleSkip(day.day, mealType)}
                      className={`text-xs transition-colors ${skipped ? 'text-accent' : 'text-secondary hover:text-primary'}`}
                    >
                      {skipped ? 'Restaurar' : 'Saltar'}
                    </button>
                  )}
                </div>

                {skipped ? (
                  <div className="px-4 py-3 text-xs text-secondary italic border-t border-border">
                    No hay {getMealTypeLabel(mealType).toLowerCase()} este día — no se incluirá en la lista de la compra
                  </div>
                ) : (
                  <>
                    {mealOptions.map(opt => {
                      const isVoted = voted === opt.id
                      const canVote = menu?.status === 'votando'
                      const isDragging = draggingId === opt.id
                      return (
                        <div
                          key={opt.id}
                          draggable={canDrag}
                          onDragStart={e => {
                            e.dataTransfer.effectAllowed = 'move'
                            setDraggingId(opt.id)
                          }}
                          onDragEnd={() => {
                            setDraggingId(null)
                            setDragOverSlot(null)
                          }}
                          onClick={() => canVote && handleVote(opt)}
                          className={[
                            'w-full text-left px-4 py-3 border-t border-border transition-colors',
                            canVote ? 'hover:bg-border/20 active:bg-border/40 cursor-pointer' : '',
                            canDrag ? 'cursor-grab active:cursor-grabbing' : '',
                            isVoted ? 'bg-accent/5' : '',
                            isDragging ? 'opacity-30' : '',
                          ].join(' ')}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                {canDrag && (
                                  <svg width="10" height="14" viewBox="0 0 10 14" fill="none" className="text-border shrink-0 mt-0.5">
                                    <circle cx="3" cy="2" r="1.5" fill="currentColor"/>
                                    <circle cx="7" cy="2" r="1.5" fill="currentColor"/>
                                    <circle cx="3" cy="7" r="1.5" fill="currentColor"/>
                                    <circle cx="7" cy="7" r="1.5" fill="currentColor"/>
                                    <circle cx="3" cy="12" r="1.5" fill="currentColor"/>
                                    <circle cx="7" cy="12" r="1.5" fill="currentColor"/>
                                  </svg>
                                )}
                                {isVoted && (
                                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-accent shrink-0">
                                    <path d="M2 7L5.5 10.5L12 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                                  </svg>
                                )}
                                <p className={`text-sm font-medium ${isVoted ? 'text-accent' : 'text-primary'}`}>{opt.name}</p>
                              </div>
                              {opt.description && <p className="text-xs text-secondary mt-0.5 ml-4">{opt.description}</p>}
                              {(() => {
                                const voters = voteNames[opt.id] ?? []
                                if (voters.length === 0) return null
                                return (
                                  <p className="text-xs text-secondary mt-1 ml-4">
                                    {voters.length} voto{voters.length !== 1 ? 's' : ''}
                                    {menu?.status === 'cerrado' && ` · ${voters.join(', ')}`}
                                  </p>
                                )
                              })()}
                            </div>
                            <span className="text-xs text-secondary shrink-0">{formatPrice(opt.total_cost)}</span>
                          </div>
                        </div>
                      )
                    })}
                    {/* Drop zone hint when slot is empty */}
                    {mealOptions.length === 0 && (
                      <div className={[
                        'px-4 py-4 border-t border-border text-xs text-secondary text-center border-dashed',
                        isDropTarget ? 'text-accent' : '',
                      ].join(' ')}>
                        {isDropTarget ? 'Soltar aquí' : 'Sin platos — arrastra uno aquí'}
                      </div>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </div>
      ))}

      {isAdmin && menu && (
        <div className="px-4 pt-5 flex flex-col gap-3">
          {menu.status === 'borrador' && (
            <Button onClick={async () => {
              await supabase.from('menus').update({ status: 'votando' }).eq('id', menu.id)
              setMenu(prev => prev ? { ...prev, status: 'votando' } : null)
            }} size="lg">
              Abrir votación
            </Button>
          )}
          {menu.status === 'votando' && (
            <Button onClick={handleCloseVoting} size="lg">
              Cerrar votación
            </Button>
          )}
          {menu.status === 'cerrado' && (
            <>
              <Button
                onClick={async () => {
                  const res = await fetch(`/api/grupos/${id}/poblar-lista`, { method: 'POST' })
                  if (res.ok) {
                    router.push(`/grupos/${id}/lista`)
                  } else {
                    const body = await res.json().catch(() => ({}))
                    alert(`Error ${res.status}: ${body.error ?? 'desconocido'}`)
                  }
                }}
                size="lg"
              >
                Generar lista de la compra
              </Button>
              <Button onClick={() => router.push(`/grupos/${id}/lista`)} size="lg" variant="secondary">
                Ver lista de la compra
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
