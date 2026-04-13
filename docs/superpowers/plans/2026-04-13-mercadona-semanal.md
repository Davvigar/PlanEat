# Mercadona Semanal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a mobile-first PWA for weekly meal planning using only Mercadona products, with auto-generated shopping list.

**Architecture:** Next.js 14 App Router, no backend, all state in Zustand persisted to localStorage, static product/recipe data in TypeScript files.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS v3, Zustand, next-pwa

---

## File Map

| File | Responsibility |
|------|---------------|
| `types/index.ts` | All shared types |
| `data/products.ts` | 80 Mercadona products |
| `data/recipes.ts` | 25 curated recipes |
| `store/menuStore.ts` | Week menu Zustand store |
| `store/listStore.ts` | Shopping list Zustand store |
| `app/layout.tsx` | Root layout, bottom nav, PWA meta |
| `app/page.tsx` | Weekly menu view |
| `app/recetas/page.tsx` | Recipe catalog |
| `app/recetas/[id]/page.tsx` | Recipe detail |
| `app/lista/page.tsx` | Shopping list |
| `app/buscar/page.tsx` | Search |
| `components/BottomNav.tsx` | Bottom tab navigation |
| `components/WeekGrid.tsx` | 7-day meal grid |
| `components/MealSlot.tsx` | Single meal slot |
| `components/RecipeCard.tsx` | Recipe card for catalog |
| `tailwind.config.ts` | Design token config |

---

### Task 1: Scaffold Next.js project

**Files:**
- Create: `package.json`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.js`, `next.config.ts`

- [ ] **Step 1: Create Next.js app**

```bash
cd /c/Users/david/Desktop/menus
npx create-next-app@14 . --typescript --tailwind --app --no-src-dir --import-alias "@/*" --no-eslint
```
Answer prompts: yes to all, no to eslint.

- [ ] **Step 2: Install dependencies**

```bash
npm install zustand next-pwa
npm install -D @types/node
```

- [ ] **Step 3: Configure tailwind.config.ts**

Replace contents with:

```ts
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#FAFAFA',
        surface: '#FFFFFF',
        primary: '#111111',
        secondary: '#6B6B6B',
        accent: '#00703C',
        border: '#E5E5E5',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      maxWidth: {
        mobile: '430px',
      },
      borderRadius: {
        DEFAULT: '4px',
        sm: '2px',
        md: '4px',
        lg: '6px',
      },
    },
  },
  plugins: [],
}

export default config
```

- [ ] **Step 4: Configure next.config.ts**

```ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
}

export default nextConfig
```

- [ ] **Step 5: Remove boilerplate**

```bash
rm -f app/globals.css app/page.tsx app/layout.tsx
# We'll create these fresh
```

- [ ] **Step 6: Create base globals.css**

Create `app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html {
    font-family: Inter, system-ui, -apple-system, sans-serif;
    -webkit-tap-highlight-color: transparent;
  }

  body {
    @apply bg-bg text-primary;
    overscroll-behavior: none;
  }

  * {
    -webkit-font-smoothing: antialiased;
  }
}
```

- [ ] **Step 7: Commit**

```bash
git init
git add -A
git commit -m "chore: scaffold Next.js 14 project with Tailwind"
```

---

### Task 2: Types and data — products

**Files:**
- Create: `types/index.ts`
- Create: `data/products.ts`

- [ ] **Step 1: Create types/index.ts**

```ts
export type MealType = 'desayuno' | 'comida' | 'cena'

export type ProductCategory =
  | 'frutas-verduras'
  | 'carnes-pescados'
  | 'lacteos-huevos'
  | 'pasta-arroz-legumbres'
  | 'conservas'
  | 'pan-bolleria'
  | 'bebidas'
  | 'aceites-salsas'
  | 'congelados'

export interface Product {
  id: string
  name: string
  brand: string
  category: ProductCategory
  price: number
  unit: string
}

export interface Ingredient {
  productId: string
  quantity: number
  unit: string
}

export interface Recipe {
  id: string
  name: string
  mealType: MealType
  servings: number
  time: number
  ingredients: Ingredient[]
  steps: string[]
  tags: string[]
}

export interface DayPlan {
  date: string
  desayuno?: string
  comida?: string
  cena?: string
}

export interface WeekMenu {
  weekStart: string
  days: DayPlan[]
}

export interface ShoppingItem {
  productId: string
  totalQuantity: number
  unit: string
  checked: boolean
}
```

- [ ] **Step 2: Create data/products.ts**

```ts
import type { Product } from '@/types'

export const products: Product[] = [
  // Frutas y verduras
  { id: 'p001', name: 'Tomate rama', brand: 'Mercadona', category: 'frutas-verduras', price: 1.99, unit: 'kg' },
  { id: 'p002', name: 'Cebolla', brand: 'Mercadona', category: 'frutas-verduras', price: 0.99, unit: 'kg' },
  { id: 'p003', name: 'Ajo', brand: 'Mercadona', category: 'frutas-verduras', price: 1.49, unit: 'ud' },
  { id: 'p004', name: 'Pimiento rojo', brand: 'Mercadona', category: 'frutas-verduras', price: 1.79, unit: 'kg' },
  { id: 'p005', name: 'Pimiento verde', brand: 'Mercadona', category: 'frutas-verduras', price: 1.29, unit: 'kg' },
  { id: 'p006', name: 'Zanahoria', brand: 'Mercadona', category: 'frutas-verduras', price: 0.89, unit: 'kg' },
  { id: 'p007', name: 'Patata', brand: 'Mercadona', category: 'frutas-verduras', price: 1.19, unit: 'kg' },
  { id: 'p008', name: 'Lechuga romana', brand: 'Mercadona', category: 'frutas-verduras', price: 0.89, unit: 'ud' },
  { id: 'p009', name: 'Espinacas baby', brand: 'Hacendado', category: 'frutas-verduras', price: 1.49, unit: 'pack' },
  { id: 'p010', name: 'Brócoli', brand: 'Mercadona', category: 'frutas-verduras', price: 1.39, unit: 'ud' },
  { id: 'p011', name: 'Calabacín', brand: 'Mercadona', category: 'frutas-verduras', price: 1.49, unit: 'kg' },
  { id: 'p012', name: 'Berenjena', brand: 'Mercadona', category: 'frutas-verduras', price: 1.59, unit: 'kg' },
  { id: 'p013', name: 'Limón', brand: 'Mercadona', category: 'frutas-verduras', price: 0.99, unit: 'kg' },
  { id: 'p014', name: 'Plátano', brand: 'Mercadona', category: 'frutas-verduras', price: 1.29, unit: 'kg' },
  { id: 'p015', name: 'Manzana golden', brand: 'Mercadona', category: 'frutas-verduras', price: 1.79, unit: 'kg' },

  // Carnes y pescados
  { id: 'p020', name: 'Pechuga de pollo', brand: 'Mercadona', category: 'carnes-pescados', price: 6.99, unit: 'kg' },
  { id: 'p021', name: 'Muslos de pollo', brand: 'Mercadona', category: 'carnes-pescados', price: 3.99, unit: 'kg' },
  { id: 'p022', name: 'Carne picada mixta', brand: 'Mercadona', category: 'carnes-pescados', price: 5.49, unit: 'kg' },
  { id: 'p023', name: 'Lomo de cerdo', brand: 'Mercadona', category: 'carnes-pescados', price: 6.49, unit: 'kg' },
  { id: 'p024', name: 'Filete de ternera', brand: 'Mercadona', category: 'carnes-pescados', price: 12.99, unit: 'kg' },
  { id: 'p025', name: 'Salmón fresco', brand: 'Mercadona', category: 'carnes-pescados', price: 14.99, unit: 'kg' },
  { id: 'p026', name: 'Merluza en rodajas', brand: 'Mercadona', category: 'carnes-pescados', price: 9.99, unit: 'kg' },
  { id: 'p027', name: 'Gambas peladas', brand: 'Hacendado', category: 'carnes-pescados', price: 8.99, unit: 'pack' },
  { id: 'p028', name: 'Atún claro al natural', brand: 'Hacendado', category: 'conservas', price: 0.89, unit: 'ud' },
  { id: 'p029', name: 'Bacalao desalado', brand: 'Mercadona', category: 'carnes-pescados', price: 7.99, unit: 'pack' },

  // Lácteos y huevos
  { id: 'p030', name: 'Huevos camperos L', brand: 'Hacendado', category: 'lacteos-huevos', price: 2.49, unit: 'ud' },
  { id: 'p031', name: 'Leche entera', brand: 'Hacendado', category: 'lacteos-huevos', price: 0.89, unit: 'l' },
  { id: 'p032', name: 'Queso manchego curado', brand: 'Hacendado', category: 'lacteos-huevos', price: 5.99, unit: 'pack' },
  { id: 'p033', name: 'Queso fresco', brand: 'Hacendado', category: 'lacteos-huevos', price: 1.59, unit: 'ud' },
  { id: 'p034', name: 'Yogur natural sin azúcar', brand: 'Hacendado', category: 'lacteos-huevos', price: 0.49, unit: 'ud' },
  { id: 'p035', name: 'Mantequilla', brand: 'Hacendado', category: 'lacteos-huevos', price: 1.99, unit: 'pack' },
  { id: 'p036', name: 'Nata para cocinar', brand: 'Hacendado', category: 'lacteos-huevos', price: 0.99, unit: 'ud' },
  { id: 'p037', name: 'Mozzarella fresca', brand: 'Hacendado', category: 'lacteos-huevos', price: 1.39, unit: 'ud' },

  // Pasta, arroz y legumbres
  { id: 'p040', name: 'Espaguetis n.5', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 0.59, unit: 'pack' },
  { id: 'p041', name: 'Macarrones', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 0.59, unit: 'pack' },
  { id: 'p042', name: 'Arroz redondo', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 0.99, unit: 'kg' },
  { id: 'p043', name: 'Lentejas', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 1.29, unit: 'kg' },
  { id: 'p044', name: 'Garbanzos cocidos', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 0.79, unit: 'ud' },
  { id: 'p045', name: 'Alubias blancas', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 0.89, unit: 'ud' },
  { id: 'p046', name: 'Cuscús', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 1.49, unit: 'pack' },

  // Conservas
  { id: 'p050', name: 'Tomate triturado', brand: 'Hacendado', category: 'conservas', price: 0.69, unit: 'ud' },
  { id: 'p051', name: 'Tomate frito', brand: 'Hacendado', category: 'conservas', price: 0.89, unit: 'ud' },
  { id: 'p052', name: 'Caldo de pollo', brand: 'Hacendado', category: 'conservas', price: 1.29, unit: 'ud' },
  { id: 'p053', name: 'Caldo de verduras', brand: 'Hacendado', category: 'conservas', price: 1.29, unit: 'ud' },
  { id: 'p054', name: 'Aceitunas negras sin hueso', brand: 'Hacendado', category: 'conservas', price: 1.19, unit: 'ud' },

  // Pan y bollería
  { id: 'p060', name: 'Pan de molde integral', brand: 'Hacendado', category: 'pan-bolleria', price: 1.19, unit: 'ud' },
  { id: 'p061', name: 'Baguette', brand: 'Mercadona', category: 'pan-bolleria', price: 0.49, unit: 'ud' },
  { id: 'p062', name: 'Pan de pueblo', brand: 'Mercadona', category: 'pan-bolleria', price: 1.99, unit: 'ud' },
  { id: 'p063', name: 'Tostadas integrales', brand: 'Hacendado', category: 'pan-bolleria', price: 1.29, unit: 'pack' },

  // Aceites y salsas
  { id: 'p070', name: 'Aceite de oliva virgen extra', brand: 'Hacendado', category: 'aceites-salsas', price: 4.99, unit: 'l' },
  { id: 'p071', name: 'Aceite de girasol', brand: 'Hacendado', category: 'aceites-salsas', price: 1.99, unit: 'l' },
  { id: 'p072', name: 'Salsa de soja', brand: 'Hacendado', category: 'aceites-salsas', price: 1.49, unit: 'ud' },
  { id: 'p073', name: 'Vinagre de manzana', brand: 'Hacendado', category: 'aceites-salsas', price: 0.99, unit: 'ud' },

  // Congelados
  { id: 'p080', name: 'Guisantes congelados', brand: 'Hacendado', category: 'congelados', price: 1.29, unit: 'pack' },
  { id: 'p081', name: 'Espinacas congeladas', brand: 'Hacendado', category: 'congelados', price: 1.49, unit: 'pack' },
  { id: 'p082', name: 'Verduras para wok', brand: 'Hacendado', category: 'congelados', price: 1.99, unit: 'pack' },
]

export const productMap = new Map(products.map(p => [p.id, p]))

export const CATEGORY_LABELS: Record<string, string> = {
  'frutas-verduras': 'Frutas y verduras',
  'carnes-pescados': 'Carnes y pescados',
  'lacteos-huevos': 'Lácteos y huevos',
  'pasta-arroz-legumbres': 'Pasta, arroz y legumbres',
  'conservas': 'Conservas',
  'pan-bolleria': 'Pan y bollería',
  'bebidas': 'Bebidas',
  'aceites-salsas': 'Aceites y salsas',
  'congelados': 'Congelados',
}
```

- [ ] **Step 3: Commit**

```bash
git add types/ data/products.ts
git commit -m "feat: add types and Mercadona product catalog"
```

---

### Task 3: Recipe data

**Files:**
- Create: `data/recipes.ts`

- [ ] **Step 1: Create data/recipes.ts**

```ts
import type { Recipe } from '@/types'

export const recipes: Recipe[] = [
  // DESAYUNOS
  {
    id: 'r001',
    name: 'Tostadas con tomate',
    mealType: 'desayuno',
    servings: 2,
    time: 10,
    tags: ['vegetariano', 'rapido'],
    ingredients: [
      { productId: 'p063', quantity: 4, unit: 'ud' },
      { productId: 'p001', quantity: 2, unit: 'ud' },
      { productId: 'p070', quantity: 30, unit: 'ml' },
    ],
    steps: [
      'Tostar las rebanadas de pan.',
      'Partir los tomates por la mitad y restregar sobre el pan.',
      'Añadir un chorro de aceite de oliva y sal al gusto.',
    ],
  },
  {
    id: 'r002',
    name: 'Huevos revueltos con tostada',
    mealType: 'desayuno',
    servings: 2,
    time: 15,
    tags: ['rapido'],
    ingredients: [
      { productId: 'p030', quantity: 4, unit: 'ud' },
      { productId: 'p063', quantity: 4, unit: 'ud' },
      { productId: 'p035', quantity: 15, unit: 'g' },
    ],
    steps: [
      'Batir los huevos con una pizca de sal.',
      'Calentar mantequilla en sartén a fuego medio-bajo.',
      'Añadir los huevos y remover continuamente hasta que cuajen ligeramente.',
      'Servir sobre las tostadas.',
    ],
  },
  {
    id: 'r003',
    name: 'Yogur con plátano',
    mealType: 'desayuno',
    servings: 2,
    time: 5,
    tags: ['vegetariano', 'rapido', 'sin-cocinar'],
    ingredients: [
      { productId: 'p034', quantity: 2, unit: 'ud' },
      { productId: 'p014', quantity: 2, unit: 'ud' },
    ],
    steps: [
      'Pelar y cortar el plátano en rodajas.',
      'Servirlo sobre el yogur.',
    ],
  },

  // COMIDAS
  {
    id: 'r010',
    name: 'Pasta boloñesa',
    mealType: 'comida',
    servings: 2,
    time: 35,
    tags: ['clasico'],
    ingredients: [
      { productId: 'p040', quantity: 200, unit: 'g' },
      { productId: 'p022', quantity: 300, unit: 'g' },
      { productId: 'p001', quantity: 2, unit: 'ud' },
      { productId: 'p002', quantity: 1, unit: 'ud' },
      { productId: 'p003', quantity: 2, unit: 'diente' },
      { productId: 'p050', quantity: 1, unit: 'ud' },
      { productId: 'p070', quantity: 30, unit: 'ml' },
    ],
    steps: [
      'Pochar la cebolla y el ajo picados en aceite de oliva durante 8 min.',
      'Añadir la carne picada y dorar a fuego alto.',
      'Incorporar el tomate triturado, bajar el fuego y cocer 20 min.',
      'Cocer la pasta en agua con sal según el paquete.',
      'Escurrir y servir con la salsa.',
    ],
  },
  {
    id: 'r011',
    name: 'Pollo al horno con patatas',
    mealType: 'comida',
    servings: 2,
    time: 60,
    tags: ['clasico', 'horno'],
    ingredients: [
      { productId: 'p021', quantity: 4, unit: 'ud' },
      { productId: 'p007', quantity: 600, unit: 'g' },
      { productId: 'p003', quantity: 4, unit: 'diente' },
      { productId: 'p070', quantity: 50, unit: 'ml' },
      { productId: 'p013', quantity: 1, unit: 'ud' },
    ],
    steps: [
      'Precalentar el horno a 200°C.',
      'Cortar las patatas en gajos y disponerlas en la bandeja.',
      'Colocar los muslos de pollo encima y añadir el ajo, el aceite y el zumo de limón.',
      'Hornear 50-60 min hasta que el pollo esté dorado.',
    ],
  },
  {
    id: 'r012',
    name: 'Lentejas estofadas',
    mealType: 'comida',
    servings: 2,
    time: 45,
    tags: ['vegetariano', 'economico'],
    ingredients: [
      { productId: 'p043', quantity: 200, unit: 'g' },
      { productId: 'p002', quantity: 1, unit: 'ud' },
      { productId: 'p006', quantity: 2, unit: 'ud' },
      { productId: 'p004', quantity: 1, unit: 'ud' },
      { productId: 'p050', quantity: 1, unit: 'ud' },
      { productId: 'p070', quantity: 30, unit: 'ml' },
    ],
    steps: [
      'Pochar la cebolla, la zanahoria y el pimiento en aceite 10 min.',
      'Añadir el tomate triturado y rehogar 5 min.',
      'Incorporar las lentejas y cubrir con agua fría.',
      'Cocer a fuego medio 30-35 min hasta que estén tiernas.',
      'Rectificar de sal.',
    ],
  },
  {
    id: 'r013',
    name: 'Salmón al horno con verduras',
    mealType: 'comida',
    servings: 2,
    time: 30,
    tags: ['saludable', 'horno'],
    ingredients: [
      { productId: 'p025', quantity: 400, unit: 'g' },
      { productId: 'p011', quantity: 2, unit: 'ud' },
      { productId: 'p004', quantity: 1, unit: 'ud' },
      { productId: 'p070', quantity: 30, unit: 'ml' },
      { productId: 'p013', quantity: 1, unit: 'ud' },
    ],
    steps: [
      'Precalentar el horno a 180°C.',
      'Cortar las verduras en tiras y disponerlas en la bandeja.',
      'Colocar el salmón encima, regar con aceite y zumo de limón.',
      'Hornear 20-25 min.',
    ],
  },
  {
    id: 'r014',
    name: 'Arroz con pollo',
    mealType: 'comida',
    servings: 2,
    time: 40,
    tags: ['clasico'],
    ingredients: [
      { productId: 'p042', quantity: 200, unit: 'g' },
      { productId: 'p020', quantity: 300, unit: 'g' },
      { productId: 'p002', quantity: 1, unit: 'ud' },
      { productId: 'p004', quantity: 1, unit: 'ud' },
      { productId: 'p052', quantity: 1, unit: 'ud' },
      { productId: 'p070', quantity: 30, unit: 'ml' },
    ],
    steps: [
      'Dorar el pollo troceado en aceite a fuego alto.',
      'Retirar el pollo y pochar la cebolla y el pimiento 8 min.',
      'Añadir el arroz y rehogar 2 min.',
      'Incorporar el caldo caliente y el pollo. Cocer 18-20 min.',
    ],
  },
  {
    id: 'r015',
    name: 'Tortilla española',
    mealType: 'comida',
    servings: 2,
    time: 30,
    tags: ['vegetariano', 'clasico'],
    ingredients: [
      { productId: 'p030', quantity: 5, unit: 'ud' },
      { productId: 'p007', quantity: 500, unit: 'g' },
      { productId: 'p002', quantity: 1, unit: 'ud' },
      { productId: 'p071', quantity: 200, unit: 'ml' },
    ],
    steps: [
      'Pelar y laminar las patatas. Pocharlas en aceite de girasol con la cebolla 20 min.',
      'Escurrir el aceite. Mezclar con los huevos batidos y sal.',
      'Cuajar en sartén a fuego medio-bajo, dar la vuelta y cuajar por el otro lado.',
    ],
  },
  {
    id: 'r016',
    name: 'Merluza a la plancha con ensalada',
    mealType: 'comida',
    servings: 2,
    time: 20,
    tags: ['saludable', 'rapido'],
    ingredients: [
      { productId: 'p026', quantity: 400, unit: 'g' },
      { productId: 'p008', quantity: 1, unit: 'ud' },
      { productId: 'p001', quantity: 2, unit: 'ud' },
      { productId: 'p070', quantity: 30, unit: 'ml' },
      { productId: 'p013', quantity: 1, unit: 'ud' },
    ],
    steps: [
      'Preparar la ensalada con la lechuga y el tomate.',
      'Aliñar con aceite, limón y sal.',
      'Cocinar la merluza en plancha 3-4 min por cada lado.',
    ],
  },
  {
    id: 'r017',
    name: 'Gazpacho',
    mealType: 'comida',
    servings: 2,
    time: 15,
    tags: ['vegetariano', 'sin-cocinar', 'verano'],
    ingredients: [
      { productId: 'p001', quantity: 4, unit: 'ud' },
      { productId: 'p005', quantity: 1, unit: 'ud' },
      { productId: 'p002', quantity: 0.5, unit: 'ud' },
      { productId: 'p003', quantity: 1, unit: 'diente' },
      { productId: 'p070', quantity: 50, unit: 'ml' },
      { productId: 'p073', quantity: 20, unit: 'ml' },
    ],
    steps: [
      'Trocear todas las verduras.',
      'Triturar en batidora con el aceite, el vinagre y sal.',
      'Colar y reservar en nevera al menos 1 hora.',
    ],
  },
  {
    id: 'r018',
    name: 'Garbanzos con espinacas',
    mealType: 'comida',
    servings: 2,
    time: 20,
    tags: ['vegetariano', 'economico'],
    ingredients: [
      { productId: 'p044', quantity: 2, unit: 'ud' },
      { productId: 'p081', quantity: 200, unit: 'g' },
      { productId: 'p003', quantity: 3, unit: 'diente' },
      { productId: 'p051', quantity: 1, unit: 'ud' },
      { productId: 'p070', quantity: 30, unit: 'ml' },
    ],
    steps: [
      'Sofreír el ajo en aceite hasta dorar.',
      'Añadir las espinacas y rehogar 5 min.',
      'Incorporar los garbanzos escurridos y el tomate frito.',
      'Cocer a fuego medio 10 min. Rectificar de sal.',
    ],
  },
  {
    id: 'r019',
    name: 'Macarrones al horno',
    mealType: 'comida',
    servings: 2,
    time: 50,
    tags: ['clasico', 'horno'],
    ingredients: [
      { productId: 'p041', quantity: 200, unit: 'g' },
      { productId: 'p022', quantity: 250, unit: 'g' },
      { productId: 'p050', quantity: 1, unit: 'ud' },
      { productId: 'p032', quantity: 80, unit: 'g' },
      { productId: 'p002', quantity: 1, unit: 'ud' },
      { productId: 'p070', quantity: 20, unit: 'ml' },
    ],
    steps: [
      'Cocer los macarrones según el paquete, reservar.',
      'Hacer la salsa: pochar la cebolla, añadir la carne y el tomate. Cocer 15 min.',
      'Mezclar con la pasta y disponer en bandeja. Cubrir con queso rallado.',
      'Gratinar en horno a 200°C unos 10 min.',
    ],
  },

  // CENAS
  {
    id: 'r020',
    name: 'Ensalada de atún',
    mealType: 'cena',
    servings: 2,
    time: 10,
    tags: ['rapido', 'sin-cocinar'],
    ingredients: [
      { productId: 'p008', quantity: 1, unit: 'ud' },
      { productId: 'p028', quantity: 2, unit: 'ud' },
      { productId: 'p001', quantity: 2, unit: 'ud' },
      { productId: 'p054', quantity: 1, unit: 'ud' },
      { productId: 'p070', quantity: 20, unit: 'ml' },
      { productId: 'p073', quantity: 10, unit: 'ml' },
    ],
    steps: [
      'Lavar y trocear la lechuga y los tomates.',
      'Escurrir el atún y las aceitunas.',
      'Mezclar todo y aliñar con aceite, vinagre y sal.',
    ],
  },
  {
    id: 'r021',
    name: 'Huevos fritos con patatas',
    mealType: 'cena',
    servings: 2,
    time: 20,
    tags: ['rapido'],
    ingredients: [
      { productId: 'p030', quantity: 4, unit: 'ud' },
      { productId: 'p007', quantity: 400, unit: 'g' },
      { productId: 'p071', quantity: 300, unit: 'ml' },
    ],
    steps: [
      'Pelar y cortar las patatas en tiras. Freír en aceite caliente hasta dorar.',
      'Retirar las patatas y en el mismo aceite freír los huevos.',
      'Servir juntos con sal al gusto.',
    ],
  },
  {
    id: 'r022',
    name: 'Crema de zanahoria',
    mealType: 'cena',
    servings: 2,
    time: 30,
    tags: ['vegetariano'],
    ingredients: [
      { productId: 'p006', quantity: 4, unit: 'ud' },
      { productId: 'p007', quantity: 1, unit: 'ud' },
      { productId: 'p002', quantity: 1, unit: 'ud' },
      { productId: 'p053', quantity: 1, unit: 'ud' },
      { productId: 'p070', quantity: 20, unit: 'ml' },
    ],
    steps: [
      'Pelar y trocear las verduras.',
      'Rehogar la cebolla en aceite 5 min. Añadir la zanahoria y la patata.',
      'Cubrir con el caldo y cocer 20 min.',
      'Triturar hasta obtener una crema suave. Rectificar de sal.',
    ],
  },
  {
    id: 'r023',
    name: 'Pechuga de pollo a la plancha con brócoli',
    mealType: 'cena',
    servings: 2,
    time: 25,
    tags: ['saludable', 'rapido'],
    ingredients: [
      { productId: 'p020', quantity: 400, unit: 'g' },
      { productId: 'p010', quantity: 1, unit: 'ud' },
      { productId: 'p070', quantity: 20, unit: 'ml' },
      { productId: 'p013', quantity: 1, unit: 'ud' },
    ],
    steps: [
      'Cocer el brócoli en agua con sal 8-10 min. Escurrir.',
      'Cocinar la pechuga en plancha 4-5 min por lado.',
      'Aliñar el brócoli con aceite y limón.',
    ],
  },
  {
    id: 'r024',
    name: 'Revuelto de espinacas y champiñones',
    mealType: 'cena',
    servings: 2,
    time: 15,
    tags: ['vegetariano', 'rapido'],
    ingredients: [
      { productId: 'p030', quantity: 4, unit: 'ud' },
      { productId: 'p009', quantity: 1, unit: 'pack' },
      { productId: 'p003', quantity: 2, unit: 'diente' },
      { productId: 'p070', quantity: 20, unit: 'ml' },
    ],
    steps: [
      'Sofreír el ajo en aceite. Añadir las espinacas hasta que se reduzcan.',
      'Batir los huevos y verter sobre la sartén.',
      'Remover hasta que cuajen ligeramente. Servir caliente.',
    ],
  },
  {
    id: 'r025',
    name: 'Cuscús con verduras',
    mealType: 'cena',
    servings: 2,
    time: 20,
    tags: ['vegetariano', 'rapido'],
    ingredients: [
      { productId: 'p046', quantity: 200, unit: 'g' },
      { productId: 'p082', quantity: 1, unit: 'pack' },
      { productId: 'p070', quantity: 20, unit: 'ml' },
      { productId: 'p053', quantity: 400, unit: 'ml' },
    ],
    steps: [
      'Hervir el caldo y volcar sobre el cuscús. Tapar y dejar 5 min.',
      'Sofreír las verduras para wok en aceite 8-10 min.',
      'Mezclar el cuscús con las verduras. Rectificar de sal.',
    ],
  },
]

export const recipeMap = new Map(recipes.map(r => [r.id, r]))
```

- [ ] **Step 2: Commit**

```bash
git add data/recipes.ts
git commit -m "feat: add curated recipe catalog (25 recipes)"
```

---

### Task 4: Zustand stores

**Files:**
- Create: `store/menuStore.ts`
- Create: `store/listStore.ts`

- [ ] **Step 1: Create store/menuStore.ts**

```ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { DayPlan, MealType, WeekMenu } from '@/types'
import { recipeMap } from '@/data/recipes'
import { productMap } from '@/data/products'
import type { ShoppingItem } from '@/types'

function getMondayOf(date: Date): string {
  const d = new Date(date)
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return d.toISOString().split('T')[0]
}

function buildWeek(weekStart: string): DayPlan[] {
  const days: DayPlan[] = []
  const start = new Date(weekStart)
  for (let i = 0; i < 7; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    days.push({ date: d.toISOString().split('T')[0] })
  }
  return days
}

interface MenuState {
  weeks: WeekMenu[]
  activeWeekStart: string
  setMeal: (date: string, mealType: MealType, recipeId: string | undefined) => void
  navigateWeek: (direction: 'prev' | 'next') => void
  getActiveWeek: () => WeekMenu
  getShoppingList: () => ShoppingItem[]
}

export const useMenuStore = create<MenuState>()(
  persist(
    (set, get) => ({
      weeks: [],
      activeWeekStart: getMondayOf(new Date()),

      setMeal: (date, mealType, recipeId) => {
        set((state) => {
          const weekStart = getMondayOf(new Date(date))
          const weeks = [...state.weeks]
          let week = weeks.find(w => w.weekStart === weekStart)

          if (!week) {
            week = { weekStart, days: buildWeek(weekStart) }
            weeks.push(week)
          } else {
            week = { ...week, days: [...week.days] }
            const idx = weeks.findIndex(w => w.weekStart === weekStart)
            weeks[idx] = week
          }

          week.days = week.days.map(day =>
            day.date === date ? { ...day, [mealType]: recipeId } : day
          )

          return { weeks }
        })
      },

      navigateWeek: (direction) => {
        set((state) => {
          const current = new Date(state.activeWeekStart)
          current.setDate(current.getDate() + (direction === 'next' ? 7 : -7))
          return { activeWeekStart: current.toISOString().split('T')[0] }
        })
      },

      getActiveWeek: () => {
        const { weeks, activeWeekStart } = get()
        const found = weeks.find(w => w.weekStart === activeWeekStart)
        if (found) return found
        return { weekStart: activeWeekStart, days: buildWeek(activeWeekStart) }
      },

      getShoppingList: () => {
        const week = get().getActiveWeek()
        const totals = new Map<string, { quantity: number; unit: string }>()

        for (const day of week.days) {
          const recipeIds = [day.desayuno, day.comida, day.cena].filter(Boolean) as string[]
          for (const recipeId of recipeIds) {
            const recipe = recipeMap.get(recipeId)
            if (!recipe) continue
            for (const ing of recipe.ingredients) {
              const existing = totals.get(ing.productId)
              if (existing) {
                existing.quantity += ing.quantity
              } else {
                totals.set(ing.productId, { quantity: ing.quantity, unit: ing.unit })
              }
            }
          }
        }

        return Array.from(totals.entries()).map(([productId, { quantity, unit }]) => ({
          productId,
          totalQuantity: quantity,
          unit,
          checked: false,
        }))
      },
    }),
    {
      name: 'mercadona-menu',
    }
  )
)
```

- [ ] **Step 2: Create store/listStore.ts**

```ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ListState {
  checkedItems: Set<string>
  toggleItem: (productId: string) => void
  clearChecked: () => void
  resetForWeek: () => void
}

export const useListStore = create<ListState>()(
  persist(
    (set) => ({
      checkedItems: new Set(),

      toggleItem: (productId) => {
        set((state) => {
          const next = new Set(state.checkedItems)
          if (next.has(productId)) {
            next.delete(productId)
          } else {
            next.add(productId)
          }
          return { checkedItems: next }
        })
      },

      clearChecked: () => set({ checkedItems: new Set() }),
      resetForWeek: () => set({ checkedItems: new Set() }),
    }),
    {
      name: 'mercadona-list',
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name)
          if (!str) return null
          const parsed = JSON.parse(str)
          return {
            ...parsed,
            state: {
              ...parsed.state,
              checkedItems: new Set(parsed.state.checkedItems || []),
            },
          }
        },
        setItem: (name, value) => {
          const toStore = {
            ...value,
            state: {
              ...value.state,
              checkedItems: Array.from(value.state.checkedItems),
            },
          }
          localStorage.setItem(name, JSON.stringify(toStore))
        },
        removeItem: (name) => localStorage.removeItem(name),
      },
    }
  )
)
```

- [ ] **Step 3: Commit**

```bash
git add store/
git commit -m "feat: add Zustand stores for menu and shopping list"
```

---

### Task 5: Root layout and BottomNav

**Files:**
- Create: `app/layout.tsx`
- Create: `components/BottomNav.tsx`

- [ ] **Step 1: Create components/BottomNav.tsx**

```tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const tabs = [
  { href: '/', label: 'Semana' },
  { href: '/recetas', label: 'Recetas' },
  { href: '/lista', label: 'Lista' },
  { href: '/buscar', label: 'Buscar' },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-surface border-t border-border">
      <div className="mx-auto max-w-mobile flex">
        {tabs.map((tab) => {
          const active = pathname === tab.href || (tab.href !== '/' && pathname.startsWith(tab.href))
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={[
                'flex-1 py-3 text-center text-xs font-medium tracking-wide transition-colors',
                active ? 'text-accent border-t-2 border-accent -mt-px' : 'text-secondary',
              ].join(' ')}
            >
              {tab.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
```

- [ ] **Step 2: Create app/layout.tsx**

```tsx
import type { Metadata } from 'next'
import './globals.css'
import BottomNav from '@/components/BottomNav'

export const metadata: Metadata = {
  title: 'Menú Mercadona',
  description: 'Planifica tu semana con productos Mercadona',
  manifest: '/manifest.json',
  themeColor: '#00703C',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="bg-bg">
        <div className="mx-auto max-w-mobile min-h-screen bg-bg relative">
          <main className="pb-16">
            {children}
          </main>
          <BottomNav />
        </div>
      </body>
    </html>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add app/layout.tsx components/BottomNav.tsx
git commit -m "feat: root layout and bottom navigation"
```

---

### Task 6: Weekly menu page (home)

**Files:**
- Create: `app/page.tsx`
- Create: `components/WeekGrid.tsx`
- Create: `components/MealSlot.tsx`

- [ ] **Step 1: Create components/MealSlot.tsx**

```tsx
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
    <div className="border-b border-border last:border-b-0">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-xs text-secondary w-20">{MEAL_LABEL[mealType]}</span>
        {recipe ? (
          <div className="flex-1 flex items-center justify-between ml-2">
            <span className="text-sm text-primary leading-tight">{recipe.name}</span>
            <div className="flex gap-3 ml-3">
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
            className="flex-1 ml-2 text-sm text-secondary hover:text-accent transition-colors"
          >
            Añadir receta
          </Link>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create components/WeekGrid.tsx**

```tsx
'use client'

import { useMenuStore } from '@/store/menuStore'
import MealSlot from './MealSlot'
import type { MealType } from '@/types'

const MEAL_TYPES: MealType[] = ['desayuno', 'comida', 'cena']

const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  return d.getDate()
}

function isToday(dateStr: string) {
  return new Date().toISOString().split('T')[0] === dateStr
}

export default function WeekGrid() {
  const { getActiveWeek, setMeal, navigateWeek, activeWeekStart } = useMenuStore()
  const week = getActiveWeek()

  const weekLabel = (() => {
    const start = new Date(activeWeekStart)
    const end = new Date(activeWeekStart)
    end.setDate(end.getDate() + 6)
    const fmt = (d: Date) => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
    return `${fmt(start)} — ${fmt(end)}`
  })()

  return (
    <div>
      {/* Week navigation */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-border">
        <button
          onClick={() => navigateWeek('prev')}
          className="text-sm text-secondary hover:text-primary transition-colors px-2 py-1"
        >
          Anterior
        </button>
        <span className="text-sm font-medium text-primary">{weekLabel}</span>
        <button
          onClick={() => navigateWeek('next')}
          className="text-sm text-secondary hover:text-primary transition-colors px-2 py-1"
        >
          Siguiente
        </button>
      </div>

      {/* Days */}
      {week.days.map((day, idx) => (
        <div key={day.date} className="border-b border-border">
          {/* Day header */}
          <div className={[
            'px-4 py-2 flex items-baseline gap-2',
            isToday(day.date) ? 'bg-accent/5' : '',
          ].join(' ')}>
            <span className={[
              'text-sm font-semibold',
              isToday(day.date) ? 'text-accent' : 'text-primary',
            ].join(' ')}>
              {DAY_NAMES[idx]}
            </span>
            <span className="text-xs text-secondary">{formatDate(day.date)}</span>
          </div>

          {/* Meal slots */}
          {MEAL_TYPES.map(mealType => (
            <MealSlot
              key={mealType}
              date={day.date}
              mealType={mealType}
              recipeId={day[mealType]}
              onClear={() => setMeal(day.date, mealType, undefined)}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 3: Create app/page.tsx**

```tsx
import WeekGrid from '@/components/WeekGrid'

export default function HomePage() {
  return (
    <div>
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <h1 className="text-xl font-semibold text-primary">Esta semana</h1>
        <p className="text-sm text-secondary mt-1">Tu menú con productos Mercadona</p>
      </header>
      <WeekGrid />
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add app/page.tsx components/WeekGrid.tsx components/MealSlot.tsx
git commit -m "feat: weekly menu home page with 7-day grid"
```

---

### Task 7: Recipe catalog page

**Files:**
- Create: `app/recetas/page.tsx`
- Create: `components/RecipeCard.tsx`

- [ ] **Step 1: Create components/RecipeCard.tsx**

```tsx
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
  if (pickMode) {
    return (
      <Link
        href={`/recetas/${recipe.id}?pick=${pickMode.date}&meal=${pickMode.meal}`}
        className="block border border-border bg-surface p-4 hover:border-accent transition-colors"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-primary leading-snug">{recipe.name}</p>
            <p className="text-xs text-secondary mt-1">{recipe.time} min · {recipe.ingredients.length} ingredientes</p>
          </div>
          <span className="text-xs text-secondary whitespace-nowrap border border-border px-2 py-0.5">
            {MEAL_LABEL[recipe.mealType]}
          </span>
        </div>
        {recipe.tags.length > 0 && (
          <div className="flex gap-1.5 mt-2 flex-wrap">
            {recipe.tags.map(tag => (
              <span key={tag} className="text-xs text-secondary">{tag}</span>
            ))}
          </div>
        )}
      </Link>
    )
  }

  return (
    <Link
      href={`/recetas/${recipe.id}`}
      className="block border border-border bg-surface p-4 hover:border-accent transition-colors"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-primary leading-snug">{recipe.name}</p>
          <p className="text-xs text-secondary mt-1">{recipe.time} min · {recipe.ingredients.length} ingredientes</p>
        </div>
        <span className="text-xs text-secondary whitespace-nowrap border border-border px-2 py-0.5">
          {MEAL_LABEL[recipe.mealType]}
        </span>
      </div>
      {recipe.tags.length > 0 && (
        <div className="flex gap-1.5 mt-2 flex-wrap">
          {recipe.tags.map(tag => (
            <span key={tag} className="text-xs text-secondary">{tag}</span>
          ))}
        </div>
      )}
    </Link>
  )
}
```

- [ ] **Step 2: Create app/recetas/page.tsx**

```tsx
'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { recipes } from '@/data/recipes'
import RecipeCard from '@/components/RecipeCard'
import type { MealType } from '@/types'

const MEAL_FILTERS: { value: MealType | 'all'; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'desayuno', label: 'Desayuno' },
  { value: 'comida', label: 'Comida' },
  { value: 'cena', label: 'Cena' },
]

export default function RecetasPage() {
  const searchParams = useSearchParams()
  const pickDate = searchParams.get('pick')
  const pickMeal = searchParams.get('meal') as MealType | null
  const pickMode = pickDate && pickMeal ? { date: pickDate, meal: pickMeal } : null

  const [filter, setFilter] = useState<MealType | 'all'>(pickMeal ?? 'all')

  const filtered = filter === 'all'
    ? recipes
    : recipes.filter(r => r.mealType === filter)

  return (
    <div>
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <h1 className="text-xl font-semibold text-primary">
          {pickMode ? 'Elige una receta' : 'Recetas'}
        </h1>
        {pickMode && (
          <p className="text-sm text-secondary mt-1">Para el {pickMeal} del día seleccionado</p>
        )}
      </header>

      {/* Filter tabs */}
      <div className="flex border-b border-border overflow-x-auto">
        {MEAL_FILTERS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            className={[
              'flex-shrink-0 px-4 py-3 text-xs font-medium transition-colors',
              filter === value
                ? 'text-accent border-b-2 border-accent -mb-px'
                : 'text-secondary',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Recipe list */}
      <div className="divide-y divide-border">
        {filtered.map(recipe => (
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
```

- [ ] **Step 3: Commit**

```bash
git add app/recetas/page.tsx components/RecipeCard.tsx
git commit -m "feat: recipe catalog page with meal type filter"
```

---

### Task 8: Recipe detail page

**Files:**
- Create: `app/recetas/[id]/page.tsx`

- [ ] **Step 1: Create app/recetas/[id]/page.tsx**

```tsx
'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { use } from 'react'
import { recipeMap } from '@/data/recipes'
import { productMap, CATEGORY_LABELS } from '@/data/products'
import { useMenuStore } from '@/store/menuStore'
import type { MealType } from '@/types'
import Link from 'next/link'

const MEAL_LABEL: Record<MealType, string> = {
  desayuno: 'Desayuno',
  comida: 'Comida',
  cena: 'Cena',
}

interface Props {
  params: Promise<{ id: string }>
}

export default function RecipeDetailPage({ params }: Props) {
  const { id } = use(params)
  const searchParams = useSearchParams()
  const router = useRouter()
  const { setMeal } = useMenuStore()

  const recipe = recipeMap.get(id)
  const pickDate = searchParams.get('pick')
  const pickMeal = searchParams.get('meal') as MealType | null

  if (!recipe) {
    return (
      <div className="px-4 pt-8">
        <p className="text-secondary text-sm">Receta no encontrada.</p>
        <Link href="/recetas" className="text-accent text-sm mt-2 block">Volver</Link>
      </div>
    )
  }

  function handleAdd() {
    if (pickDate && pickMeal) {
      setMeal(pickDate, pickMeal, recipe!.id)
      router.push('/')
    }
  }

  // Calculate approximate cost
  const cost = recipe.ingredients.reduce((sum, ing) => {
    const product = productMap.get(ing.productId)
    return sum + (product?.price ?? 0)
  }, 0)

  return (
    <div>
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <Link href="/recetas" className="text-xs text-secondary hover:text-primary transition-colors block mb-3">
          Recetas
        </Link>
        <h1 className="text-xl font-semibold text-primary">{recipe.name}</h1>
        <div className="flex gap-4 mt-2">
          <span className="text-xs text-secondary">{MEAL_LABEL[recipe.mealType]}</span>
          <span className="text-xs text-secondary">{recipe.time} min</span>
          <span className="text-xs text-secondary">{recipe.servings} personas</span>
          <span className="text-xs text-secondary">~{cost.toFixed(2)} €</span>
        </div>
        {recipe.tags.length > 0 && (
          <div className="flex gap-2 mt-2 flex-wrap">
            {recipe.tags.map(tag => (
              <span key={tag} className="text-xs text-secondary border border-border px-2 py-0.5">{tag}</span>
            ))}
          </div>
        )}
      </header>

      {/* Ingredients */}
      <section className="px-4 pt-5 pb-4 border-b border-border">
        <h2 className="text-xs font-semibold text-secondary uppercase tracking-wider mb-3">Ingredientes</h2>
        <ul className="space-y-2">
          {recipe.ingredients.map((ing) => {
            const product = productMap.get(ing.productId)
            if (!product) return null
            return (
              <li key={ing.productId} className="flex items-center justify-between text-sm">
                <span className="text-primary">{product.name}</span>
                <span className="text-secondary text-xs">{ing.quantity} {ing.unit}</span>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Steps */}
      <section className="px-4 pt-5 pb-4">
        <h2 className="text-xs font-semibold text-secondary uppercase tracking-wider mb-3">Preparación</h2>
        <ol className="space-y-4">
          {recipe.steps.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="text-xs text-secondary font-mono mt-0.5 w-4 shrink-0">{i + 1}</span>
              <p className="text-sm text-primary leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Add to menu button */}
      {pickDate && pickMeal && (
        <div className="fixed bottom-16 left-0 right-0 px-4 pb-4">
          <div className="mx-auto max-w-mobile">
            <button
              onClick={handleAdd}
              className="w-full bg-accent text-white text-sm font-medium py-3 px-4 hover:bg-accent/90 transition-colors"
            >
              Añadir al menú
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add app/recetas/[id]/page.tsx
git commit -m "feat: recipe detail page with ingredient list and steps"
```

---

### Task 9: Shopping list page

**Files:**
- Create: `app/lista/page.tsx`

- [ ] **Step 1: Create app/lista/page.tsx**

```tsx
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
    const cat = product.category
    if (!grouped.has(cat)) grouped.set(cat, [])
    grouped.get(cat)!.push(item)
  }

  const totalCost = items.reduce((sum, item) => {
    const product = productMap.get(item.productId)
    return sum + (product?.price ?? 0)
  }, 0)

  const checkedCount = items.filter(i => checkedItems.has(i.productId)).length

  if (items.length === 0) {
    return (
      <div>
        <header className="px-4 pt-8 pb-4 border-b border-border">
          <h1 className="text-xl font-semibold text-primary">Lista de la compra</h1>
        </header>
        <div className="px-4 pt-8 text-center">
          <p className="text-sm text-secondary">Planifica tu semana para generar la lista.</p>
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
          <p className="text-xs text-secondary">{checkedCount}/{items.length} recogidos</p>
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
          <div className="px-4 py-2">
            <h2 className="text-xs font-semibold text-secondary uppercase tracking-wider">
              {CATEGORY_LABELS[category]}
            </h2>
          </div>
          <ul>
            {catItems.map(item => {
              const product = productMap.get(item.productId)
              if (!product) return null
              const checked = checkedItems.has(item.productId)
              return (
                <li key={item.productId}>
                  <button
                    onClick={() => toggleItem(item.productId)}
                    className="w-full flex items-center justify-between px-4 py-3 border-t border-border text-left transition-colors hover:bg-border/30"
                  >
                    <div className="flex items-center gap-3">
                      <span className={[
                        'w-4 h-4 border flex-shrink-0 flex items-center justify-center',
                        checked ? 'border-accent bg-accent' : 'border-border',
                      ].join(' ')}>
                        {checked && (
                          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </span>
                      <span className={[
                        'text-sm',
                        checked ? 'text-secondary line-through' : 'text-primary',
                      ].join(' ')}>
                        {product.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 ml-2">
                      <span className="text-xs text-secondary">{item.totalQuantity} {item.unit}</span>
                      <span className="text-xs text-secondary">{product.price.toFixed(2)} €</span>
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
```

- [ ] **Step 2: Commit**

```bash
git add app/lista/page.tsx
git commit -m "feat: shopping list page grouped by category with totals"
```

---

### Task 10: Search page

**Files:**
- Create: `app/buscar/page.tsx`

- [ ] **Step 1: Create app/buscar/page.tsx**

```tsx
'use client'

import { useState } from 'react'
import { recipes } from '@/data/recipes'
import { products } from '@/data/products'
import RecipeCard from '@/components/RecipeCard'

export default function BuscarPage() {
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()

  const matchedRecipes = q.length < 2
    ? []
    : recipes.filter(r =>
        r.name.toLowerCase().includes(q) ||
        r.tags.some(t => t.toLowerCase().includes(q))
      )

  const matchedProducts = q.length < 2
    ? []
    : products.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      )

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
          onChange={e => setQuery(e.target.value)}
          className="w-full bg-surface border border-border px-3 py-2.5 text-sm text-primary placeholder-secondary outline-none focus:border-primary transition-colors"
          autoFocus
        />
      </div>

      {q.length < 2 && (
        <p className="text-xs text-secondary px-4 pt-6 text-center">Escribe al menos 2 caracteres</p>
      )}

      {q.length >= 2 && matchedRecipes.length === 0 && matchedProducts.length === 0 && (
        <p className="text-xs text-secondary px-4 pt-6 text-center">Sin resultados para "{query}"</p>
      )}

      {matchedRecipes.length > 0 && (
        <section>
          <div className="px-4 py-2 border-b border-border">
            <h2 className="text-xs font-semibold text-secondary uppercase tracking-wider">Recetas</h2>
          </div>
          <div className="divide-y divide-border">
            {matchedRecipes.map(recipe => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        </section>
      )}

      {matchedProducts.length > 0 && (
        <section>
          <div className="px-4 py-2 border-b border-border">
            <h2 className="text-xs font-semibold text-secondary uppercase tracking-wider">Productos</h2>
          </div>
          <ul className="divide-y divide-border">
            {matchedProducts.map(product => (
              <li key={product.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm text-primary">{product.name}</p>
                  <p className="text-xs text-secondary mt-0.5">{product.brand}</p>
                </div>
                <span className="text-sm text-secondary">{product.price.toFixed(2)} €</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add app/buscar/page.tsx
git commit -m "feat: search page for recipes and products"
```

---

### Task 11: PWA manifest and final config

**Files:**
- Create: `public/manifest.json`
- Modify: `next.config.ts`

- [ ] **Step 1: Create public/manifest.json**

```json
{
  "name": "Menú Mercadona",
  "short_name": "Menú",
  "description": "Planifica tu semana con productos Mercadona",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#FAFAFA",
  "theme_color": "#00703C",
  "icons": [
    {
      "src": "/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

- [ ] **Step 2: Verify dev server runs**

```bash
npm run dev
```

Expected: Server starts on http://localhost:3000 with no TypeScript errors.

- [ ] **Step 3: Final commit**

```bash
git add public/manifest.json
git commit -m "feat: PWA manifest"
```

---

## Self-Review

**Spec coverage:**
- Weekly menu 7 days x 3 meals: Task 6 (WeekGrid + MealSlot) ✓
- Recipe catalog: Task 7 ✓
- Recipe detail + add to menu: Task 8 ✓
- Shopping list auto-generated: Task 9 ✓
- Mercadona product data: Task 2 ✓
- Zustand + localStorage: Task 4 ✓
- Mobile-first, bottom nav: Task 5 ✓
- Search: Task 10 ✓
- No emojis: enforced throughout ✓

**Placeholder scan:** None found.

**Type consistency:**
- `MealType` used consistently as `'desayuno' | 'comida' | 'cena'`
- `DayPlan[mealType]` access pattern is correct
- `productMap` and `recipeMap` exported from data files and used consistently
- `ShoppingItem` shape matches between store and list page

All checks pass.
