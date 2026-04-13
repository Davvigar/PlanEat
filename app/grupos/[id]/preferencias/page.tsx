'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Button from '@/components/ui/Button'
import type { BreakfastStyle, DrinkPreference } from '@/types'

const BREAKFAST_ITEMS = ['Bollería', 'Tostadas', 'Cereales', 'Fruta', 'Yogur', 'Tortitas']
const DRINK_TYPES = [
  'Agua', 'Refresco', 'Cerveza', 'Vino blanco', 'Vino tinto',
  'Vermut', 'Gin-tonic', 'Ron con cola', 'Sin alcohol',
]

const COFFEE_TYPES = ['Solo', 'Con leche', 'Cortado', 'Americano', 'Cappuccino']

export default function PreferenciasPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const supabase = createClient()

  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)

  // Desayuno
  const [breakfastStyle, setBreakfastStyle] = useState<BreakfastStyle | null>(null)
  const [breakfastItems, setBreakfastItems] = useState<string[]>([])
  const [takesCoffee, setTakesCoffee] = useState(false)
  const [coffeeType, setCoffeeType] = useState('')
  const [takesJuice, setTakesJuice] = useState(false)

  // Bebidas
  const [drinks, setDrinks] = useState<DrinkPreference[]>([])

  // Notes
  const [notes, setNotes] = useState('')

  function toggleItem(list: string[], setList: (v: string[]) => void, item: string) {
    setList(list.includes(item) ? list.filter(x => x !== item) : [...list, item])
  }

  function setDrinkQty(type: string, qty: number) {
    setDrinks(prev => {
      const existing = prev.find(d => d.type === type)
      if (qty === 0) return prev.filter(d => d.type !== type)
      if (existing) return prev.map(d => d.type === type ? { ...d, daily_quantity: qty } : d)
      return [...prev, { type, daily_quantity: qty }]
    })
  }

  async function handleSave() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: profile } = await supabase.from('profiles').select('id').eq('user_id', user.id).single()
    if (!profile) return

    await supabase.from('group_preferences').upsert({
      group_id: id,
      profile_id: profile.id,
      breakfast_style: breakfastStyle,
      breakfast_items: breakfastItems,
      takes_coffee: takesCoffee,
      coffee_type: coffeeType || null,
      takes_juice: takesJuice,
      drinks,
      notes: notes || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'group_id,profile_id' })

    await supabase.from('group_members')
      .update({ preferences_done: true })
      .eq('group_id', id)
      .eq('profile_id', profile.id)

    router.push(`/grupos/${id}`)
  }

  const steps = [
    // Step 0: Desayuno estilo
    <div key="s0" className="flex flex-col gap-4">
      <h2 className="text-base font-semibold text-primary">Desayuno</h2>
      <p className="text-sm text-secondary">¿Prefieres desayuno dulce o salado?</p>
      <div className="flex flex-col gap-2">
        {(['dulce', 'salado', 'ambos'] as BreakfastStyle[]).map(s => (
          <button
            key={s}
            onClick={() => setBreakfastStyle(s)}
            className={[
              'py-3 px-4 border text-sm text-left transition-colors capitalize',
              breakfastStyle === s ? 'border-accent text-accent bg-accent/5' : 'border-border text-primary hover:border-primary',
            ].join(' ')}
          >
            {s}
          </button>
        ))}
      </div>
    </div>,

    // Step 1: Items desayuno
    <div key="s1" className="flex flex-col gap-4">
      <h2 className="text-base font-semibold text-primary">¿Qué sueles tomar?</h2>
      <p className="text-sm text-secondary">Selecciona todo lo que te guste</p>
      <div className="flex flex-wrap gap-2">
        {BREAKFAST_ITEMS.map(item => (
          <button
            key={item}
            onClick={() => toggleItem(breakfastItems, setBreakfastItems, item)}
            className={[
              'px-3 py-2 border text-sm transition-colors',
              breakfastItems.includes(item) ? 'border-accent text-accent bg-accent/5' : 'border-border text-primary hover:border-primary',
            ].join(' ')}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="pt-2 border-t border-border flex flex-col gap-3">
        <button
          onClick={() => setTakesCoffee(!takesCoffee)}
          className={`py-2.5 px-4 border text-sm text-left transition-colors ${takesCoffee ? 'border-accent text-accent bg-accent/5' : 'border-border text-primary'}`}
        >
          Tomo café
        </button>
        {takesCoffee && (
          <div className="flex flex-wrap gap-2">
            {COFFEE_TYPES.map(t => (
              <button
                key={t}
                onClick={() => setCoffeeType(t)}
                className={`px-3 py-1.5 border text-xs transition-colors ${coffeeType === t ? 'border-accent text-accent bg-accent/5' : 'border-border text-secondary hover:border-primary'}`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        <button
          onClick={() => setTakesJuice(!takesJuice)}
          className={`py-2.5 px-4 border text-sm text-left transition-colors ${takesJuice ? 'border-accent text-accent bg-accent/5' : 'border-border text-primary'}`}
        >
          Tomo zumo
        </button>
      </div>
    </div>,

    // Step 2: Bebidas
    <div key="s2" className="flex flex-col gap-4">
      <h2 className="text-base font-semibold text-primary">Bebidas</h2>
      <p className="text-sm text-secondary">¿Qué beberías? Indica la cantidad diaria aproximada</p>
      <div className="flex flex-col gap-3">
        {DRINK_TYPES.map(type => {
          const current = drinks.find(d => d.type === type)?.daily_quantity ?? 0
          return (
            <div key={type} className="flex items-center justify-between border-b border-border pb-3 last:border-0">
              <span className="text-sm text-primary">{type}</span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setDrinkQty(type, Math.max(0, current - 1))}
                  className="w-7 h-7 border border-border text-secondary hover:border-primary hover:text-primary transition-colors flex items-center justify-center text-sm"
                >
                  −
                </button>
                <span className="text-sm text-primary w-4 text-center">{current}</span>
                <button
                  onClick={() => setDrinkQty(type, current + 1)}
                  className="w-7 h-7 border border-border text-secondary hover:border-primary hover:text-primary transition-colors flex items-center justify-center text-sm"
                >
                  +
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>,

    // Step 3: Notas finales
    <div key="s3" className="flex flex-col gap-4">
      <h2 className="text-base font-semibold text-primary">Algo más</h2>
      <p className="text-sm text-secondary">¿Alguna preferencia o restricción que no hayamos preguntado?</p>
      <textarea
        value={notes}
        onChange={e => setNotes(e.target.value)}
        placeholder="ej: Prefiero poco picante, no me gusta la cebolla cruda..."
        className="bg-surface border border-border px-3 py-2.5 text-sm text-primary placeholder:text-secondary outline-none focus:border-primary transition-colors resize-none h-28"
      />
    </div>,
  ]

  return (
    <div>
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <button onClick={() => step > 0 ? setStep(step - 1) : router.back()} className="text-xs text-secondary hover:text-primary block mb-3">
          Atrás
        </button>
        <div className="flex gap-1 mb-4">
          {steps.map((_, i) => (
            <div key={i} className={`h-0.5 flex-1 ${i <= step ? 'bg-accent' : 'bg-border'}`} />
          ))}
        </div>
        <p className="text-xs text-secondary">{step + 1} de {steps.length}</p>
      </header>

      <div className="px-4 py-5">
        {steps[step]}
      </div>

      <div className="px-4 pb-8">
        {step < steps.length - 1 ? (
          <Button
            size="lg"
            onClick={() => setStep(step + 1)}
            disabled={step === 0 && !breakfastStyle}
          >
            Siguiente
          </Button>
        ) : (
          <Button size="lg" onClick={handleSave} loading={loading}>
            Guardar preferencias
          </Button>
        )}
      </div>
    </div>
  )
}
