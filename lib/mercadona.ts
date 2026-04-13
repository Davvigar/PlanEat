import type { MercadonaProduct } from '@/types'

const BASE = 'https://tienda.mercadona.es/api'

export async function searchMercadona(query: string): Promise<MercadonaProduct[]> {
  try {
    const res = await fetch(
      `${BASE}/search/?query=${encodeURIComponent(query)}&lang=es&wh=vlc1`,
      { next: { revalidate: 3600 } }
    )
    if (!res.ok) return []
    const data = await res.json()
    const results = data.results ?? []
    return results.map((item: any) => ({
      id: String(item.id),
      display_name: item.display_name,
      unit_price: item.price_instructions?.unit_price ?? 0,
      unit_size: item.price_instructions?.unit_size ?? '',
      thumbnail: item.thumbnail ?? '',
      category: item.categories?.[0]?.name ?? '',
    }))
  } catch {
    return []
  }
}

export async function getMercadonaProduct(id: string): Promise<MercadonaProduct | null> {
  try {
    const res = await fetch(`${BASE}/products/${id}/`, {
      next: { revalidate: 3600 },
    })
    if (!res.ok) return null
    const item = await res.json()
    return {
      id: String(item.id),
      display_name: item.display_name,
      unit_price: item.price_instructions?.unit_price ?? 0,
      unit_size: item.price_instructions?.unit_size ?? '',
      thumbnail: item.thumbnail ?? '',
      category: item.categories?.[0]?.name ?? '',
    }
  } catch {
    return null
  }
}
