'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { recipes } from '@/data/recipes'
import RecipeCard from '@/components/RecipeCard'
import type { MealType } from '@/types'
import { Suspense } from 'react'

const MEAL_FILTERS: { value: MealType | 'all'; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'desayuno', label: 'Desayuno' },
  { value: 'comida', label: 'Comida' },
  { value: 'cena', label: 'Cena' },
]

function RecetasContent() {
  const searchParams = useSearchParams()
  const pickDate = searchParams.get('pick')
  const pickMeal = searchParams.get('meal') as MealType | null
  const pickMode = pickDate && pickMeal ? { date: pickDate, meal: pickMeal } : null

  const [filter, setFilter] = useState<MealType | 'all'>(pickMeal ?? 'all')

  const filtered =
    filter === 'all' ? recipes : recipes.filter((r) => r.mealType === filter)

  return (
    <div>
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <h1 className="text-xl font-semibold text-primary">
          {pickMode ? 'Elige una receta' : 'Recetas'}
        </h1>
        {pickMode && (
          <p className="text-sm text-secondary mt-0.5">
            Para el {pickMeal}
          </p>
        )}
      </header>

      {/* Filter tabs */}
      <div className="flex border-b border-border">
        {MEAL_FILTERS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            className={[
              'flex-1 py-3 text-xs font-medium transition-colors',
              filter === value
                ? 'text-accent border-b-2 border-accent -mb-px'
                : 'text-secondary hover:text-primary',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Recipe list */}
      <div className="divide-y divide-border">
        {filtered.map((recipe) => (
          <RecipeCard
            key={recipe.id}
            recipe={recipe}
            pickMode={pickMode ?? undefined}
          />
        ))}
      </div>
    </div>
  )
}

export default function RecetasPage() {
  return (
    <Suspense>
      <RecetasContent />
    </Suspense>
  )
}
