import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { DayPlan, MealType, WeekMenu, ShoppingItem } from '@/types'
import { recipeMap } from '@/data/recipes'

function getMondayOf(date: Date): string {
  const d = new Date(date)
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return d.toISOString().split('T')[0]
}

function buildWeek(weekStart: string): DayPlan[] {
  const days: DayPlan[] = []
  const start = new Date(weekStart + 'T12:00:00')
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
          const weekStart = getMondayOf(new Date(date + 'T12:00:00'))
          const weeks = state.weeks.map(w => ({ ...w, days: [...w.days] }))
          let week = weeks.find(w => w.weekStart === weekStart)

          if (!week) {
            week = { weekStart, days: buildWeek(weekStart) }
            weeks.push(week)
          }

          const weekIdx = weeks.findIndex(w => w.weekStart === weekStart)
          weeks[weekIdx] = {
            ...weeks[weekIdx],
            days: weeks[weekIdx].days.map(day =>
              day.date === date ? { ...day, [mealType]: recipeId } : day
            ),
          }

          return { weeks }
        })
      },

      navigateWeek: (direction) => {
        set((state) => {
          const current = new Date(state.activeWeekStart + 'T12:00:00')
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
