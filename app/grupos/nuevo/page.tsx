'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import type { GroupType, CookingLevel, BudgetMode } from '@/types'

const GROUP_TYPES: { value: GroupType; label: string; desc: string }[] = [
  { value: 'amigos', label: 'Viaje de amigos', desc: 'Universitario o de amigos: comida abundante, raciones generosas y platos casuales' },
  { value: 'viaje', label: 'Viaje familiar', desc: 'Con familia fuera de casa, cocina equilibrada' },
  { value: 'familia', label: 'Familia en casa', desc: 'Planificación semanal en casa' },
  { value: 'fiesta', label: 'Fiesta', desc: 'Celebración o reunión' },
  { value: 'otro', label: 'Otro', desc: 'Cualquier otro tipo de grupo' },
]

const COOKING_LEVELS: { value: CookingLevel; label: string; desc: string }[] = [
  { value: 'sencillo', label: 'Sencillo', desc: 'Platos rápidos y fáciles, menos de 30 minutos' },
  { value: 'normal', label: 'Normal', desc: 'Cocina casera con algo de elaboración' },
  { value: 'gourmet', label: 'Gourmet', desc: 'Platos elaborados con productos premium' },
]

export default function NuevoGrupoPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [type, setType] = useState<GroupType>('viaje')
  const [cookingLevel, setCookingLevel] = useState<CookingLevel>('normal')
  const [budgetMode, setBudgetMode] = useState<BudgetMode>('orientativo')
  const [budget, setBudget] = useState('')
  const [days, setDays] = useState('3')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !budget) return
    setLoading(true)
    setError('')

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth'); return }

    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (!profile) { setError('No se encontró tu perfil. Recarga la página.'); setLoading(false); return }

    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    const code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
    const groupId = crypto.randomUUID()

    const { error: groupError } = await supabase
      .from('groups')
      .insert({
        id: groupId,
        name: name.trim(),
        type,
        cooking_level: cookingLevel,
        budget_mode: budgetMode,
        budget_per_person: parseFloat(budget),
        duration_days: parseInt(days),
        invite_code: code,
        created_by: profile.id,
      })

    if (groupError) {
      setError(`Error: ${groupError.message}`)
      setLoading(false)
      return
    }

    // Añadir creator como admin
    await supabase.from('group_members').insert({
      group_id: groupId,
      profile_id: profile.id,
      role: 'admin',
    })

    router.push(`/grupos/${groupId}`)
  }

  return (
    <div>
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <button onClick={() => router.back()} className="text-xs text-secondary hover:text-primary transition-colors block mb-3">
          Atrás
        </button>
        <h1 className="text-xl font-semibold text-primary">Nuevo grupo</h1>
      </header>

      <form onSubmit={handleCreate} className="px-4 py-5 flex flex-col gap-6">
        <Input
          label="Nombre del grupo"
          placeholder="ej: Viaje a Valencia"
          value={name}
          onChange={e => setName(e.target.value)}
          required
        />

        <div>
          <p className="text-xs font-medium text-secondary uppercase tracking-wide mb-3">Tipo</p>
          <div className="flex flex-col gap-2">
            {GROUP_TYPES.map(gt => (
              <button
                key={gt.value}
                type="button"
                onClick={() => setType(gt.value)}
                className={[
                  'flex items-center justify-between px-4 py-3 border text-left transition-colors',
                  type === gt.value
                    ? 'border-accent bg-accent/5'
                    : 'border-border hover:border-primary',
                ].join(' ')}
              >
                <div>
                  <p className={`text-sm font-medium ${type === gt.value ? 'text-accent' : 'text-primary'}`}>{gt.label}</p>
                  <p className="text-xs text-secondary mt-0.5">{gt.desc}</p>
                </div>
                {type === gt.value && (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-accent shrink-0">
                    <path d="M3 8L6.5 11.5L13 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-secondary uppercase tracking-wide mb-3">Nivel de elaboración</p>
          <div className="flex flex-col gap-2">
            {COOKING_LEVELS.map(cl => (
              <button
                key={cl.value}
                type="button"
                onClick={() => setCookingLevel(cl.value)}
                className={[
                  'flex items-center justify-between px-4 py-3 border text-left transition-colors',
                  cookingLevel === cl.value
                    ? 'border-accent bg-accent/5'
                    : 'border-border hover:border-primary',
                ].join(' ')}
              >
                <div>
                  <p className={`text-sm font-medium ${cookingLevel === cl.value ? 'text-accent' : 'text-primary'}`}>{cl.label}</p>
                  <p className="text-xs text-secondary mt-0.5">{cl.desc}</p>
                </div>
                {cookingLevel === cl.value && (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-accent shrink-0">
                    <path d="M3 8L6.5 11.5L13 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-secondary uppercase tracking-wide mb-3">Presupuesto</p>
          <div className="flex flex-col gap-2">
            {([
              { value: 'orientativo', label: 'Orientativo', desc: 'El presupuesto es una referencia, puede variar según preferencias' },
              { value: 'estricto', label: 'Estricto', desc: 'No se supera el presupuesto: se eliminan extras si es necesario' },
            ] as { value: BudgetMode; label: string; desc: string }[]).map(bm => (
              <button
                key={bm.value}
                type="button"
                onClick={() => setBudgetMode(bm.value)}
                className={[
                  'flex items-center justify-between px-4 py-3 border text-left transition-colors',
                  budgetMode === bm.value ? 'border-accent bg-accent/5' : 'border-border hover:border-primary',
                ].join(' ')}
              >
                <div>
                  <p className={`text-sm font-medium ${budgetMode === bm.value ? 'text-accent' : 'text-primary'}`}>{bm.label}</p>
                  <p className="text-xs text-secondary mt-0.5">{bm.desc}</p>
                </div>
                {budgetMode === bm.value && (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-accent shrink-0">
                    <path d="M3 8L6.5 11.5L13 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <Input
            label="Dias"
            type="number"
            min="1"
            max="30"
            value={days}
            onChange={e => setDays(e.target.value)}
            className="w-24"
          />
          <Input
            label="Presupuesto por persona (€)"
            type="number"
            min="1"
            step="0.5"
            placeholder="ej: 14"
            value={budget}
            onChange={e => setBudget(e.target.value)}
            required
          />
        </div>

        {error && <p className="text-xs text-red-500">{error}</p>}

        <Button type="submit" size="lg" loading={loading}>
          Crear grupo
        </Button>
      </form>
    </div>
  )
}
