import Link from 'next/link'
import type { Recipe } from '@/types'

const MEAL_LABEL: Record<string, string> = {
  desayuno: 'Desayuno',
  comida: 'Comida',
  cena: 'Cena',
}

interface Props {
  recipe: Recipe
  pickMode?: { date: string; meal: string }
}

export default function RecipeCard({ recipe, pickMode }: Props) {
  const href = pickMode
    ? `/recetas/${recipe.id}?pick=${pickMode.date}&meal=${pickMode.meal}`
    : `/recetas/${recipe.id}`

  return (
    <Link
      href={href}
      className="block px-4 py-4 hover:bg-border/30 transition-colors active:bg-border/50"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-primary leading-snug">{recipe.name}</p>
          <p className="text-xs text-secondary mt-1">
            {recipe.time} min · {recipe.ingredients.length} ingredientes
          </p>
        </div>
        <span className="text-xs text-secondary whitespace-nowrap border border-border px-2 py-0.5 shrink-0">
          {MEAL_LABEL[recipe.mealType]}
        </span>
      </div>
      {recipe.tags.length > 0 && (
        <div className="flex gap-2 mt-2 flex-wrap">
          {recipe.tags.map((tag) => (
            <span key={tag} className="text-xs text-secondary">
              {tag}
            </span>
          ))}
        </div>
      )}
    </Link>
  )
}
