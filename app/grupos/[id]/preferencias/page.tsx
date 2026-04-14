'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Button from '@/components/ui/Button'
import type { BreakfastStyle, DrinkPreference } from '@/types'

const BREAKFAST_DULCE   = ['Bollería', 'Cereales', 'Granola', 'Yogur', 'Tortitas', 'Galletas']
const BREAKFAST_SALADO  = ['Pan artesano', 'Huevos revueltos', 'Embutido y queso', 'Pan con tomate']
const BREAKFAST_NEUTRAL = ['Tostadas', 'Fruta']

function getBreakfastItems(style: string | null) {
  if (style === 'dulce')  return [...BREAKFAST_DULCE, ...BREAKFAST_NEUTRAL]
  if (style === 'salado') return [...BREAKFAST_SALADO, ...BREAKFAST_NEUTRAL]
  return [...BREAKFAST_DULCE, ...BREAKFAST_SALADO, ...BREAKFAST_NEUTRAL]
}

const MILK_TYPES  = ['Entera', 'Semidesnatada', 'Desnatada', 'Sin lactosa', 'Vegetal (avena)', 'Vegetal (soja)']
const COFFEE_TYPES = ['Solo', 'Con leche', 'Cortado', 'Americano', 'Cappuccino', 'Descafeinado']
const JUICE_TYPES  = ['Naranja', 'Piña', 'Melocotón', 'Manzana', 'Multifrutas', 'Tomate']
const FRUIT_TYPES    = ['Plátano', 'Manzana', 'Naranja', 'Pera', 'Uvas', 'Fresas', 'Melocotón', 'Sandía', 'Melón', 'Kiwi', 'Mandarina', 'Cerezas']
const EMBUTIDO_TYPES = ['Jamón serrano', 'Jamón york', 'Pavo', 'Salchichón', 'Fuet', 'Chorizo', 'Mortadela', 'Queso manchego', 'Queso tierno', 'Queso de cabra', 'Queso brie']

const DRINK_GROUPS = [
  {
    label: 'Sin alcohol',
    items: ['Agua', 'Agua con gas', 'Cerveza sin alcohol', 'Radler'],
  },
  {
    label: 'Cerveza, vino y sidra',
    items: ['Cerveza', 'Sidra', 'Vino blanco', 'Vino tinto', 'Vino rosado', 'Cava/Prosecco', 'Vermut'],
  },
  {
    label: 'Destilados — total viaje (botellas)',
    items: ['Ginebra', 'Vodka', 'Ron', 'Whisky', 'Tequila'],
  },
  {
    label: 'Mezcla — total viaje (litros)',
    items: ['Coca-Cola', 'Fanta de limón', 'Schweppes tónica', 'Schweppes limón', 'Red Bull', 'Zumo de naranja'],
  },
]

const APERITIVO_ITEMS = [
  'Aceitunas', 'Chips y gusanitos', 'Frutos secos', 'Queso en taquitos',
  'Fuet y chorizo', 'Boquerones', 'Anchoas en lata', 'Pan con tomate',
  'Hummus', 'Guacamole', 'Nachos', 'Pan de picos', 'Patatas fritas', 'Cebolletas en vinagre',
]

const SNACK_ITEMS = [
  'Fruta para picar', 'Galletas (snack)', 'Barritas de cereales',
  'Chocolate', 'Frutos secos mixtos', 'Aperitivos de maíz',
  'Palomitas', 'Queso y crackers', 'Dátiles y orejones',
]

export default function PreferenciasPage({ params }: { params: { id: string } }) {
  const { id } = params
  const router = useRouter()
  const supabase = createClient()

  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)

  // Desayuno
  const [breakfastStyle, setBreakfastStyle] = useState<BreakfastStyle | null>(null)
  const [breakfastItems, setBreakfastItems] = useState<string[]>([])
  const [takesCoffee, setTakesCoffee] = useState(false)
  const [coffeeType, setCoffeeType] = useState('')
  const [takesMilk, setTakesMilk] = useState(false)
  const [milkType, setMilkType] = useState('')
  const [takesJuice, setTakesJuice] = useState(false)
  const [juiceType, setJuiceType] = useState('')
  const [fruitTypes, setFruitTypes] = useState<string[]>([])
  const [embutidoTypes, setEmbutidoTypes] = useState<string[]>([])

  // Bebidas
  const [drinks, setDrinks] = useState<DrinkPreference[]>([])

  // Aperitivo y snacks
  const [aperitivo, setAperitivo] = useState(false)
  const [aperoItems, setAperoItems] = useState<string[]>([])
  const [snackItems, setSnackItems] = useState<string[]>([])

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
    if (!profile) { alert('Error: no se encontró tu perfil'); setLoading(false); return }

    const { error: prefError } = await supabase.from('group_preferences').upsert({
      group_id: id,
      profile_id: profile.id,
      breakfast_style: breakfastStyle,
      breakfast_items: breakfastItems,
      takes_coffee: takesCoffee,
      coffee_type: coffeeType || null,
      takes_milk: takesMilk,
      milk_type: milkType || null,
      takes_juice: takesJuice,
      juice_type: juiceType || null,
      fruit_types: fruitTypes,
      embutido_types: embutidoTypes,
      drinks,
      aperitivo,
      aperitivo_items: aperoItems,
      snack_items: snackItems,
      notes: notes || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'group_id,profile_id' })

    if (prefError) { alert(`Error guardando preferencias: ${prefError.message}`); setLoading(false); return }

    const { error: memberError } = await supabase.from('group_members')
      .update({ preferences_done: true })
      .eq('group_id', id)
      .eq('profile_id', profile.id)

    if (memberError) { alert(`Error actualizando estado: ${memberError.message}`); setLoading(false); return }

    router.refresh()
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
            onClick={() => {
              setBreakfastStyle(s)
              // Limpiar items incompatibles con el nuevo estilo
              setBreakfastItems(prev => prev.filter(item => getBreakfastItems(s).includes(item)))
            }}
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
        {getBreakfastItems(breakfastStyle).map(item => (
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

      {breakfastItems.includes('Fruta') && (
        <div>
          <p className="text-xs text-secondary mb-2">¿Qué frutas te gustan?</p>
          <div className="flex flex-wrap gap-2">
            {FRUIT_TYPES.map(f => (
              <button
                key={f}
                onClick={() => toggleItem(fruitTypes, setFruitTypes, f)}
                className={`px-3 py-1.5 border text-xs transition-colors ${fruitTypes.includes(f) ? 'border-accent text-accent bg-accent/5' : 'border-border text-secondary hover:border-primary'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}

      {breakfastItems.includes('Embutido y queso') && (
        <div>
          <p className="text-xs text-secondary mb-2">¿Qué embutidos y quesos te gustan?</p>
          <div className="flex flex-wrap gap-2">
            {EMBUTIDO_TYPES.map(e => (
              <button
                key={e}
                onClick={() => toggleItem(embutidoTypes, setEmbutidoTypes, e)}
                className={`px-3 py-1.5 border text-xs transition-colors ${embutidoTypes.includes(e) ? 'border-accent text-accent bg-accent/5' : 'border-border text-secondary hover:border-primary'}`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="pt-2 border-t border-border flex flex-col gap-3">
        <button
          onClick={() => { setTakesCoffee(!takesCoffee); if (takesCoffee) setCoffeeType('') }}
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
          onClick={() => { setTakesMilk(!takesMilk); if (takesMilk) setMilkType('') }}
          className={`py-2.5 px-4 border text-sm text-left transition-colors ${takesMilk ? 'border-accent text-accent bg-accent/5' : 'border-border text-primary'}`}
        >
          Tomo leche (para cereales, sola...)
        </button>
        {takesMilk && (
          <div className="flex flex-wrap gap-2">
            {MILK_TYPES.map(t => (
              <button
                key={t}
                onClick={() => setMilkType(t)}
                className={`px-3 py-1.5 border text-xs transition-colors ${milkType === t ? 'border-accent text-accent bg-accent/5' : 'border-border text-secondary hover:border-primary'}`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        <button
          onClick={() => { setTakesJuice(!takesJuice); if (takesJuice) setJuiceType('') }}
          className={`py-2.5 px-4 border text-sm text-left transition-colors ${takesJuice ? 'border-accent text-accent bg-accent/5' : 'border-border text-primary'}`}
        >
          Tomo zumo
        </button>
        {takesJuice && (
          <div className="flex flex-wrap gap-2">
            {JUICE_TYPES.map(t => (
              <button
                key={t}
                onClick={() => setJuiceType(t)}
                className={`px-3 py-1.5 border text-xs transition-colors ${juiceType === t ? 'border-accent text-accent bg-accent/5' : 'border-border text-secondary hover:border-primary'}`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,

    // Step 2: Bebidas
    <div key="s2" className="flex flex-col gap-5">
      <div>
        <h2 className="text-base font-semibold text-primary">Bebidas</h2>
        <p className="text-sm text-secondary">¿Qué beberías en comidas y cenas? Unidades por día aproximadas</p>
      </div>
      {DRINK_GROUPS.map(group => (
        <div key={group.label}>
          <p className="text-xs font-semibold text-secondary uppercase tracking-wider mb-2">{group.label}</p>
          <div className="flex flex-col">
            {group.items.map(type => {
              const current = drinks.find(d => d.type === type)?.daily_quantity ?? 0
              return (
                <div key={type} className="flex items-center justify-between border-b border-border py-2.5 last:border-0">
                  <span className="text-sm text-primary">{type}</span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setDrinkQty(type, Math.max(0, current - 1))}
                      className="w-7 h-7 border border-border text-secondary hover:border-primary hover:text-primary transition-colors flex items-center justify-center text-sm"
                    >
                      −
                    </button>
                    <span className={`text-sm w-4 text-center ${current > 0 ? 'text-accent font-medium' : 'text-primary'}`}>{current}</span>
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
        </div>
      ))}
    </div>,

    // Step 3: Aperitivo y snacks
    <div key="s3" className="flex flex-col gap-5">
      <div>
        <h2 className="text-base font-semibold text-primary mb-1">Aperitivo</h2>
        <p className="text-sm text-secondary mb-3">¿Quieres aperitivo antes de comer?</p>
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => setAperitivo(true)}
            className={`flex-1 py-2.5 border text-sm transition-colors ${aperitivo ? 'border-accent text-accent bg-accent/5' : 'border-border text-primary hover:border-primary'}`}
          >
            Sí
          </button>
          <button
            onClick={() => { setAperitivo(false); setAperoItems([]) }}
            className={`flex-1 py-2.5 border text-sm transition-colors ${!aperitivo ? 'border-accent text-accent bg-accent/5' : 'border-border text-primary hover:border-primary'}`}
          >
            No
          </button>
        </div>
        {aperitivo && (
          <div className="flex flex-wrap gap-2">
            {APERITIVO_ITEMS.map(item => (
              <button
                key={item}
                onClick={() => toggleItem(aperoItems, setAperoItems, item)}
                className={[
                  'px-3 py-2 border text-sm transition-colors',
                  aperoItems.includes(item) ? 'border-accent text-accent bg-accent/5' : 'border-border text-primary hover:border-primary',
                ].join(' ')}
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border pt-4">
        <h2 className="text-base font-semibold text-primary mb-1">Snacks</h2>
        <p className="text-sm text-secondary mb-3">¿Qué te gustaría tener a mano para picar?</p>
        <div className="flex flex-wrap gap-2">
          {SNACK_ITEMS.map(item => (
            <button
              key={item}
              onClick={() => toggleItem(snackItems, setSnackItems, item)}
              className={[
                'px-3 py-2 border text-sm transition-colors',
                snackItems.includes(item) ? 'border-accent text-accent bg-accent/5' : 'border-border text-primary hover:border-primary',
              ].join(' ')}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
    </div>,

    // Step 4: Notas
    <div key="s4" className="flex flex-col gap-4">
      <h2 className="text-base font-semibold text-primary">Algo más</h2>
      <p className="text-sm text-secondary">¿Alguna preferencia o restricción que no hayamos preguntado?</p>
      <textarea
        value={notes}
        onChange={e => setNotes(e.target.value)}
        placeholder="ej: Prefiero poco picante, no me gusta la cebolla cruda, soy muy de picar por la tarde..."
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
