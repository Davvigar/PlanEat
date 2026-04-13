'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import type { GroupType } from '@/types'

const GROUP_TYPES: { value: GroupType; label: string; desc: string }[] = [
  { value: 'viaje', label: 'Viaje', desc: 'Con amigos o familia fuera de casa' },
  { value: 'familia', label: 'Familia', desc: 'Planificación semanal en casa' },
  { value: 'fiesta', label: 'Fiesta', desc: 'Celebración o reunión' },
  { value: 'otro', label: 'Otro', desc: 'Cualquier otro tipo de grupo' },
]

export default function NuevoGrupoPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [type, setType] = useState<GroupType>('viaje')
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

    if (!profile) { setError('No se encontró tu perfil'); setLoading(false); return }

    // Generar invite_code (la función SQL lo genera pero la llamamos via rpc o lo hacemos aquí)
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    const code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')

    const { data: group, error: groupError } = await supabase
      .from('groups')
      .insert({
        name: name.trim(),
        type,
        budget_per_person: parseFloat(budget),
        duration_days: parseInt(days),
        invite_code: code,
        created_by: profile.id,
      })
      .select()
      .single()

    if (groupError) {
      setError('Error al crear el grupo. Inténtalo de nuevo.')
      setLoading(false)
      return
    }

    // Añadir creator como admin
    await supabase.from('group_members').insert({
      group_id: group.id,
      profile_id: profile.id,
      role: 'admin',
    })

    router.push(`/grupos/${group.id}`)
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
