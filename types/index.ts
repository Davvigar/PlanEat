export type DietaryRestriction =
  | 'lactosa'
  | 'gluten'
  | 'vegano'
  | 'vegetariano'
  | 'frutos-secos'
  | 'huevo'
  | 'marisco'

export type GroupType = 'viaje' | 'amigos' | 'familia' | 'fiesta' | 'otro'
export type CookingLevel = 'sencillo' | 'normal' | 'gourmet'
export type BudgetMode = 'orientativo' | 'estricto'
export type MealType = 'desayuno' | 'comida' | 'cena'
export type MemberRole = 'admin' | 'member'
export type MenuStatus = 'borrador' | 'votando' | 'cerrado'
export type BreakfastStyle = 'dulce' | 'salado' | 'ambos'

export interface Profile {
  id: string
  user_id: string
  name: string
  avatar_url?: string
  restrictions: DietaryRestriction[]
  dislikes: string[]
  created_at: string
  updated_at: string
}

export interface Group {
  id: string
  name: string
  type: GroupType
  cooking_level: CookingLevel
  budget_mode: BudgetMode
  budget_per_person: number
  duration_days: number
  invite_code: string
  created_by: string
  created_at: string
}

export interface GroupMember {
  id: string
  group_id: string
  profile_id: string
  role: MemberRole
  preferences_done: boolean
  joined_at: string
  profile?: Profile
}

export interface DrinkPreference {
  type: string
  daily_quantity: number
}

export interface GroupPreferences {
  id: string
  group_id: string
  profile_id: string
  breakfast_style?: BreakfastStyle
  breakfast_items: string[]
  takes_coffee: boolean
  coffee_type?: string
  takes_milk: boolean
  milk_type?: string
  takes_juice: boolean
  juice_type?: string
  fruit_types: string[]
  embutido_types: string[]
  drinks: DrinkPreference[]
  aperitivo: boolean
  aperitivo_items: string[]
  snack_items: string[]
  notes?: string
}

export interface MenuIngredient {
  product_id?: string
  name: string
  quantity: string
  estimated_price: number
}

export interface MenuOption {
  id: string
  menu_id: string
  day: number
  meal_type: MealType
  option_index: 1 | 2 | 3
  name: string
  description?: string
  ingredients: MenuIngredient[]
  total_cost: number
  votes?: number
}

export interface Menu {
  id: string
  group_id: string
  status: MenuStatus
  generated_at?: string
  closed_at?: string
}

export interface ShoppingList {
  id: string
  group_id: string
  created_at: string
}

export interface ShoppingSubcategory {
  id: string
  list_id: string
  name: string
  created_by: string
  position: number
  created_at: string
}

export interface ShoppingItem {
  id: string
  list_id: string
  subcategory_id?: string
  name: string
  quantity?: string
  unit?: string
  price?: number
  mercadona_product_id?: string
  added_by: string
  checked: boolean
  checked_by?: string
  checked_at?: string
  deleted: boolean
  created_at: string
}

// Mercadona API
export interface MercadonaProduct {
  id: string
  display_name: string
  unit_price: number
  unit_size: string
  thumbnail: string
  category: string
}

// Gemini output
export interface GeneratedMenuDay {
  day: number
  comida: GeneratedOption[]
  cena: GeneratedOption[]
}

export interface GeneratedOption {
  name: string
  description: string
  ingredients: { name: string; quantity: string; estimated_price: number }[]
  total_cost: number
}
