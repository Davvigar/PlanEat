'use client'

import { useMenuStore } from '@/store/menuStore'
import { useListStore } from '@/store/listStore'
import { productMap, CATEGORY_LABELS } from '@/data/products'
import type { ProductCategory } from '@/types'

export default function ListaPage() {
  const { getShoppingList } = useMenuStore()
  const { checkedItems, toggleItem, clearChecked } = useListStore()

  const items = getShoppingList()

  // Group by category
  const grouped = new Map<ProductCategory, typeof items>()
  for (const item of items) {
    const product = productMap.get(item.productId)
    if (!product) continue
    const cat = product.category as ProductCategory
    if (!grouped.has(cat)) grouped.set(cat, [])
    grouped.get(cat)!.push(item)
  }

  const totalCost = items.reduce((sum, item) => {
    const product = productMap.get(item.productId)
    return sum + (product?.price ?? 0)
  }, 0)

  const checkedCount = items.filter((i) => checkedItems.has(i.productId)).length

  if (items.length === 0) {
    return (
      <div>
        <header className="px-4 pt-8 pb-4 border-b border-border">
          <h1 className="text-xl font-semibold text-primary">Lista de la compra</h1>
        </header>
        <div className="px-4 pt-12 text-center">
          <p className="text-sm text-secondary">
            Planifica tu semana para generar la lista.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <div className="flex items-baseline justify-between">
          <h1 className="text-xl font-semibold text-primary">Lista de la compra</h1>
          <span className="text-sm text-secondary">~{totalCost.toFixed(2)} €</span>
        </div>
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-secondary">
            {checkedCount}/{items.length} recogidos
          </p>
          {checkedCount > 0 && (
            <button
              onClick={clearChecked}
              className="text-xs text-secondary hover:text-primary transition-colors"
            >
              Desmarcar todo
            </button>
          )}
        </div>
      </header>

      {Array.from(grouped.entries()).map(([category, catItems]) => (
        <div key={category} className="border-b border-border">
          <div className="px-4 py-2.5 bg-bg">
            <h2 className="text-xs font-semibold text-secondary uppercase tracking-wider">
              {CATEGORY_LABELS[category]}
            </h2>
          </div>
          <ul className="bg-surface">
            {catItems.map((item) => {
              const product = productMap.get(item.productId)
              if (!product) return null
              const checked = checkedItems.has(item.productId)
              return (
                <li key={item.productId} className="border-t border-border first:border-t-0">
                  <button
                    onClick={() => toggleItem(item.productId)}
                    className="w-full flex items-center justify-between px-4 py-3.5 text-left transition-colors active:bg-border/30"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={[
                          'w-4 h-4 border flex-shrink-0 flex items-center justify-center transition-colors',
                          checked
                            ? 'border-accent bg-accent'
                            : 'border-border',
                        ].join(' ')}
                      >
                        {checked && (
                          <svg
                            width="10"
                            height="8"
                            viewBox="0 0 10 8"
                            fill="none"
                          >
                            <path
                              d="M1 4L3.5 6.5L9 1"
                              stroke="white"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </span>
                      <span
                        className={[
                          'text-sm transition-colors',
                          checked ? 'text-secondary line-through' : 'text-primary',
                        ].join(' ')}
                      >
                        {product.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 ml-2 shrink-0">
                      <span className="text-xs text-secondary">
                        {item.totalQuantity} {item.unit}
                      </span>
                      <span className="text-xs text-secondary w-12 text-right">
                        {product.price.toFixed(2)} €
                      </span>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
