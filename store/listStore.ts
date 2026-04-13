import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ListState {
  checkedItems: Set<string>
  toggleItem: (productId: string) => void
  clearChecked: () => void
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
    }),
    {
      name: 'mercadona-list',
      storage: {
        getItem: (name) => {
          if (typeof window === 'undefined') return null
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
          if (typeof window === 'undefined') return
          const toStore = {
            ...value,
            state: {
              ...value.state,
              checkedItems: Array.from(value.state.checkedItems),
            },
          }
          localStorage.setItem(name, JSON.stringify(toStore))
        },
        removeItem: (name) => {
          if (typeof window === 'undefined') return
          localStorage.removeItem(name)
        },
      },
    }
  )
)
