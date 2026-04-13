# Mercadona Semanal — Project Context

## What is this

Weekly meal planning PWA, Mercadona-only. Users plan 7 days of meals (breakfast, lunch, dinner), pick recipes built from Mercadona products, and get an auto-generated shopping list.

No backend. No auth. Everything in localStorage.

## Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styles:** Tailwind CSS v3
- **State:** Zustand + localStorage persistence
- **Data:** Static JSON — Mercadona products + curated recipes
- **Deployment target:** Vercel (PWA via next-pwa)

## Design system

- **Mobile-first.** Max-width 430px, centered on desktop.
- **No emojis. Ever.**
- **No rounded corners overload** — 4px radius max on cards.
- **Typography:** Inter (system fallback)
- **Palette:**
  - Background: `#FAFAFA`
  - Surface: `#FFFFFF`
  - Text primary: `#111111`
  - Text secondary: `#6B6B6B`
  - Accent: `#00703C` (Mercadona green — used sparingly, never as fill)
  - Border: `#E5E5E5`
- **No box-shadows** — use borders instead
- **Bottom navigation** — 4 tabs: Semana / Recetas / Lista / Buscar

## App structure

```
/app
  layout.tsx          — Root layout, bottom nav, meta
  page.tsx            — Weekly menu (home)
  /recetas
    page.tsx          — Recipe catalog, filterable by meal type
    /[id]
      page.tsx        — Recipe detail + add to menu
  /lista
    page.tsx          — Shopping list, checkable, grouped by category
  /buscar
    page.tsx          — Full-text search across recipes and products

/components
  BottomNav.tsx
  WeekGrid.tsx        — 7-day grid, tap a slot to pick a recipe
  MealSlot.tsx        — Single slot in the grid (day + meal type)
  RecipeCard.tsx
  RecipeDetail.tsx
  ShoppingList.tsx
  SearchBar.tsx

/store
  menuStore.ts        — Weekly menu state (Zustand)
  listStore.ts        — Shopping list state (Zustand)

/data
  products.ts         — ~80 Mercadona products with price, category, unit
  recipes.ts          — ~25 recipes referencing product IDs

/types
  index.ts            — All shared types
```

## Data types

```ts
type MealType = 'desayuno' | 'comida' | 'cena'

interface Product {
  id: string
  name: string
  brand: string       // always "Hacendado" or product brand at Mercadona
  category: ProductCategory
  price: number       // EUR
  unit: string        // "kg", "ud", "l", "g", "pack"
  imageSlug?: string
}

type ProductCategory =
  | 'frutas-verduras'
  | 'carnes-pescados'
  | 'lacteos-huevos'
  | 'pasta-arroz-legumbres'
  | 'conservas'
  | 'pan-bolleria'
  | 'bebidas'
  | 'aceites-salsas'
  | 'congelados'

interface Ingredient {
  productId: string
  quantity: number
  unit: string
}

interface Recipe {
  id: string
  name: string
  mealType: MealType
  servings: number
  time: number        // minutes
  ingredients: Ingredient[]
  steps: string[]
  tags: string[]      // e.g. ['vegetariano', 'rapido', 'economico']
}

interface DayPlan {
  date: string        // ISO date string
  desayuno?: string   // recipe id
  comida?: string
  cena?: string
}

interface WeekMenu {
  weekStart: string   // ISO monday date
  days: DayPlan[]     // always 7 items
}

interface ShoppingItem {
  productId: string
  totalQuantity: number
  unit: string
  checked: boolean
}
```

## Key decisions

- **No scraping.** Products are a hand-curated static list (~80 items) with real Mercadona names and approximate real prices.
- **Week starts Monday.** The current week loads by default. Users can navigate forward/backward.
- **Shopping list is derived.** It recomputes from the active week's recipes whenever the menu changes — no separate manual entry.
- **Servings are fixed at 2** for now (simplest MVP).

## Commands

```bash
# dev
npm run dev

# build
npm run build

# type check
npx tsc --noEmit
```

## What not to do

- No emojis in UI, ever
- No Tailwind `rounded-xl` or bigger
- No gradient backgrounds
- No card shadows — use 1px borders
- No AI-looking copy ("Descubre recetas increíbles!")
- Keep components under 150 lines — split if bigger
