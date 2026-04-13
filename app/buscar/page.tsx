'use client'

import { useState } from 'react'
import { recipes } from '@/data/recipes'
import { products } from '@/data/products'
import RecipeCard from '@/components/RecipeCard'

export default function BuscarPage() {
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()

  const matchedRecipes =
    q.length < 2
      ? []
      : recipes.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.tags.some((t) => t.toLowerCase().includes(q))
        )

  const matchedProducts =
    q.length < 2
      ? []
      : products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q)
        )

  const hasResults = matchedRecipes.length > 0 || matchedProducts.length > 0

  return (
    <div>
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <h1 className="text-xl font-semibold text-primary">Buscar</h1>
      </header>

      <div className="px-4 py-3 border-b border-border">
        <input
          type="search"
          placeholder="Recetas, ingredientes..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full bg-surface border border-border px-3 py-2.5 text-sm text-primary placeholder:text-secondary outline-none focus:border-primary transition-colors"
          autoFocus
        />
      </div>

      {q.length < 2 && (
        <p className="text-xs text-secondary px-4 pt-8 text-center">
          Escribe al menos 2 caracteres
        </p>
      )}

      {q.length >= 2 && !hasResults && (
        <p className="text-xs text-secondary px-4 pt-8 text-center">
          Sin resultados para &ldquo;{query}&rdquo;
        </p>
      )}

      {matchedRecipes.length > 0 && (
        <section className="border-b border-border">
          <div className="px-4 py-2.5 bg-bg">
            <h2 className="text-xs font-semibold text-secondary uppercase tracking-wider">
              Recetas
            </h2>
          </div>
          <div className="divide-y divide-border bg-surface">
            {matchedRecipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        </section>
      )}

      {matchedProducts.length > 0 && (
        <section>
          <div className="px-4 py-2.5 bg-bg">
            <h2 className="text-xs font-semibold text-secondary uppercase tracking-wider">
              Productos
            </h2>
          </div>
          <ul className="divide-y divide-border bg-surface">
            {matchedProducts.map((product) => (
              <li
                key={product.id}
                className="flex items-center justify-between px-4 py-3.5"
              >
                <div>
                  <p className="text-sm text-primary">{product.name}</p>
                  <p className="text-xs text-secondary mt-0.5">{product.brand}</p>
                </div>
                <span className="text-sm text-secondary ml-4 shrink-0">
                  {product.price.toFixed(2)} €
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
