'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import type { DietaryRestriction, Profile } from '@/types'
import { getRestrictionLabel } from '@/lib/utils'
import BottomNav from '@/components/BottomNav'

const ALL_RESTRICTIONS: DietaryRestriction[] = [
  'lactosa', 'gluten', 'vegano', 'vegetariano', 'frutos-secos', 'huevo', 'marisco',
]

export default function PerfilPage() {
  const router = useRouter()
  const supabase = createClient()

  const [profile, setProfile] = useState<Profile | null>(null)
  const [name, setName] = useState('')
  const [restrictions, setRestrictions] = useState<DietaryRestriction[]>([])
  const [dislikeInput, setDislikeInput] = useState('')
  const [dislikes, setDislikes] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/auth'); return }

      let { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single()

      // Crear perfil si no existe (por si el trigger falló en el registro)
      if (!data) {
        const { data: created } = await supabase
          .from('profiles')
          .insert({ user_id: user.id, name: user.email?.split('@')[0] ?? 'Usuario' })
          .select('*')
          .single()
        data = created
      }

      if (data) {
        setProfile(data)
        setName(data.name ?? '')
        setRestrictions(data.restrictions ?? [])
        setDislikes(data.dislikes ?? [])
      }
    }
    loadProfile()
  }, [])

  function toggleRestriction(r: DietaryRestriction) {
    setRestrictions(prev =>
      prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r]
    )
  }

  function addDislike() {
    const val = dislikeInput.trim().toLowerCase()
    if (val && !dislikes.includes(val)) {
      setDislikes(prev => [...prev, val])
    }
    setDislikeInput('')
  }

  async function handleSave() {
    if (!name.trim()) return
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase
      .from('profiles')
      .update({ name, restrictions, dislikes, updated_at: new Date().toISOString() })
      .eq('user_id', user.id)

    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    setLoading(false)
  }

  return (
    <div className="pb-20">
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <h1 className="text-xl font-semibold text-primary">Mi perfil</h1>
        <p className="text-sm text-secondary mt-0.5">
          Tus preferencias se aplican a todos los grupos
        </p>
      </header>

      <div className="px-4 py-5 flex flex-col gap-6">
        <Input
          label="Nombre"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Tu nombre"
        />

        {/* Restricciones */}
        <div>
          <p className="text-xs font-medium text-secondary uppercase tracking-wide mb-3">
            Intolerancias y dieta
          </p>
          <div className="flex flex-wrap gap-2">
            {ALL_RESTRICTIONS.map(r => (
              <button
                key={r}
                onClick={() => toggleRestriction(r)}
                className={[
                  'text-xs px-3 py-1.5 border transition-colors',
                  restrictions.includes(r)
                    ? 'border-accent text-accent bg-accent/5'
                    : 'border-border text-secondary hover:border-primary hover:text-primary',
                ].join(' ')}
              >
                {getRestrictionLabel(r)}
              </button>
            ))}
          </div>
        </div>

        {/* Dislikes */}
        <div>
          <p className="text-xs font-medium text-secondary uppercase tracking-wide mb-3">
            Ingredientes que no me gustan
          </p>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={dislikeInput}
              onChange={e => setDislikeInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addDislike())}
              placeholder="ej: cebolla, cilantro..."
              className="flex-1 bg-surface border border-border px-3 py-2 text-sm text-primary placeholder:text-secondary outline-none focus:border-primary transition-colors"
            />
            <Button variant="secondary" size="sm" onClick={addDislike}>
              Añadir
            </Button>
          </div>
          {dislikes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {dislikes.map(d => (
                <button
                  key={d}
                  onClick={() => setDislikes(prev => prev.filter(x => x !== d))}
                  className="text-xs border border-border text-secondary px-2 py-0.5 hover:border-red-400 hover:text-red-500 transition-colors"
                >
                  {d} ×
                </button>
              ))}
            </div>
          )}
        </div>

        <Button size="lg" onClick={handleSave} loading={loading}>
          {saved ? 'Guardado' : 'Guardar cambios'}
        </Button>
      </div>

      <BottomNav />
    </div>
  )
}
