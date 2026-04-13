'use client'

import { useMenuStore } from '@/store/menuStore'
import MealSlot from './MealSlot'
import type { MealType } from '@/types'

const MEAL_TYPES: MealType[] = ['desayuno', 'comida', 'cena']

const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

function isToday(dateStr: string) {
  return new Date().toISOString().split('T')[0] === dateStr
}

function formatWeekLabel(weekStart: string): string {
  const start = new Date(weekStart + 'T12:00:00')
  const end = new Date(weekStart + 'T12:00:00')
  end.setDate(end.getDate() + 6)
  const fmt = (d: Date) =>
    d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
  return `${fmt(start)} — ${fmt(end)}`
}

export default function WeekGrid() {
  const { getActiveWeek, setMeal, navigateWeek, activeWeekStart } = useMenuStore()
  const week = getActiveWeek()

  return (
    <div>
      {/* Week navigation */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <button
          onClick={() => navigateWeek('prev')}
          className="text-sm text-secondary hover:text-primary transition-colors py-1 pr-3"
        >
          Anterior
        </button>
        <span className="text-xs text-secondary">{formatWeekLabel(activeWeekStart)}</span>
        <button
          onClick={() => navigateWeek('next')}
          className="text-sm text-secondary hover:text-primary transition-colors py-1 pl-3"
        >
          Siguiente
        </button>
      </div>

      {/* Days */}
      {week.days.map((day, idx) => (
        <div key={day.date} className="border-b border-border">
          <div
            className={[
              'px-4 pt-3 pb-1 flex items-baseline gap-2',
              isToday(day.date) ? 'bg-accent/[0.04]' : '',
            ].join(' ')}
          >
            <span
              className={[
                'text-sm font-semibold',
                isToday(day.date) ? 'text-accent' : 'text-primary',
              ].join(' ')}
            >
              {DAY_NAMES[idx]}
            </span>
          </div>

          {MEAL_TYPES.map((mealType) => (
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
