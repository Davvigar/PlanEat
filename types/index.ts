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
