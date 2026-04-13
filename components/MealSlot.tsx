'use client'

import Link from 'next/link'
import type { MealType } from '@/types'
import { recipeMap } from '@/data/recipes'

const MEAL_LABEL: Record<MealType, string> = {
  desayuno: 'Desayuno',
  comida: 'Comida',
  cena: 'Cena',
}

interface Props {
  date: string
  mealType: MealType
  recipeId?: string
  onClear: () => void
}

export default function MealSlot({ date, mealType, recipeId, onClear }: Props) {
  const recipe = recipeId ? recipeMap.get(recipeId) : undefined

  return (
    <div className="flex items-center border-t border-border px-4 py-3 min-h-[48px]">
      <span className="text-xs text-secondary w-[72px] shrink-0">{MEAL_LABEL[mealType]}</span>

      {recipe ? (
        <div className="flex-1 flex items-center justify-between gap-2 ml-1">
          <span className="text-sm text-primary leading-tight line-clamp-1">{recipe.name}</span>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-secondary">{recipe.time} min</span>
            <button
              onClick={onClear}
              className="text-xs text-secondary hover:text-primary transition-colors"
              aria-label="Quitar receta"
            >
              Quitar
            </button>
          </div>
        </div>
      ) : (
        <Link
          href={`/recetas?pick=${date}&meal=${mealType}`}
          className="flex-1 ml-1 text-sm text-secondary hover:text-accent transition-colors"
        >
          Añadir receta
        </Link>
      )}
    </div>
  )
}
