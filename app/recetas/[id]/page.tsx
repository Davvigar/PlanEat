'use client'

import { use } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import Link from 'next/link'
import { recipeMap } from '@/data/recipes'
import { productMap } from '@/data/products'
import { useMenuStore } from '@/store/menuStore'
import type { MealType } from '@/types'

const MEAL_LABEL: Record<MealType, string> = {
  desayuno: 'Desayuno',
  comida: 'Comida',
  cena: 'Cena',
}

interface Props {
  params: Promise<{ id: string }>
}

function RecipeDetailContent({ id }: { id: string }) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { setMeal } = useMenuStore()

  const recipe = recipeMap.get(id)
  const pickDate = searchParams.get('pick')
  const pickMeal = searchParams.get('meal') as MealType | null

  if (!recipe) {
    return (
      <div className="px-4 pt-8">
        <p className="text-sm text-secondary">Receta no encontrada.</p>
        <Link href="/recetas" className="text-accent text-sm mt-2 block">
          Volver a recetas
        </Link>
      </div>
    )
  }

  function handleAdd() {
    if (pickDate && pickMeal && recipe) {
      setMeal(pickDate, pickMeal, recipe.id)
      router.push('/')
    }
  }

  const cost = recipe.ingredients.reduce((sum, ing) => {
    const product = productMap.get(ing.productId)
    return sum + (product?.price ?? 0)
  }, 0)

  return (
    <div>
      <header className="px-4 pt-8 pb-5 border-b border-border">
        <Link
          href={pickDate ? `/recetas?pick=${pickDate}&meal=${pickMeal}` : '/recetas'}
          className="text-xs text-secondary hover:text-primary transition-colors block mb-3"
        >
          Recetas
        </Link>
        <h1 className="text-xl font-semibold text-primary leading-tight">{recipe.name}</h1>
        <div className="flex gap-4 mt-2 flex-wrap">
          <span className="text-xs text-secondary">{MEAL_LABEL[recipe.mealType]}</span>
          <span className="text-xs text-secondary">{recipe.time} min</span>
          <span className="text-xs text-secondary">{recipe.servings} personas</span>
          <span className="text-xs text-secondary">~{cost.toFixed(2)} €</span>
        </div>
        {recipe.tags.length > 0 && (
          <div className="flex gap-2 mt-2 flex-wrap">
            {recipe.tags.map((tag) => (
              <span
                key={tag}
                className="text-xs text-secondary border border-border px-2 py-0.5"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* Ingredients */}
      <section className="px-4 pt-5 pb-5 border-b border-border">
        <h2 className="text-xs font-semibold text-secondary uppercase tracking-wider mb-3">
          Ingredientes
        </h2>
        <ul className="space-y-3">
          {recipe.ingredients.map((ing) => {
            const product = productMap.get(ing.productId)
            if (!product) return null
            return (
              <li
                key={ing.productId}
                className="flex items-center justify-between"
              >
                <div>
                  <span className="text-sm text-primary">{product.name}</span>
                  <span className="text-xs text-secondary ml-1">{product.brand}</span>
                </div>
                <span className="text-xs text-secondary">
                  {ing.quantity} {ing.unit}
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Steps */}
      <section className="px-4 pt-5 pb-6">
        <h2 className="text-xs font-semibold text-secondary uppercase tracking-wider mb-4">
          Preparación
        </h2>
        <ol className="space-y-5">
          {recipe.steps.map((step, i) => (
            <li key={i} className="flex gap-4">
              <span className="text-xs text-secondary font-mono mt-0.5 w-4 shrink-0 pt-px">
                {i + 1}
              </span>
              <p className="text-sm text-primary leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Add to menu sticky button */}
      {pickDate && pickMeal && (
        <div className="fixed bottom-16 left-0 right-0 px-4 pb-3">
          <div className="mx-auto max-w-mobile">
            <button
              onClick={handleAdd}
              className="w-full bg-accent text-white text-sm font-medium py-3.5 px-4 hover:bg-accent/90 transition-colors"
            >
              Añadir al menú
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function RecipeDetailPage({ params }: Props) {
  const { id } = use(params)
  return (
    <Suspense>
      <RecipeDetailContent id={id} />
    </Suspense>
  )
}
