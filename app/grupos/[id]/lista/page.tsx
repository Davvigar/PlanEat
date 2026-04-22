'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Button from '@/components/ui/Button'
import { formatPrice } from '@/lib/utils'
import type { ShoppingItem, ShoppingSubcategory, MercadonaProduct } from '@/types'

export default function ListaPage({ params }: { params: { id: string } }) {
  const { id } = params
  const router = useRouter()
  const supabase = createClient()

  const [listId, setListId] = useState<string | null>(null)
  const [subcats, setSubcats] = useState<ShoppingSubcategory[]>([])
  const [items, setItems] = useState<ShoppingItem[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [profileId, setProfileId] = useState<string | null>(null)
  const [memberCount, setMemberCount] = useState(1)
  const [loading, setLoading] = useState(true)

  // Add item state
  const [addingToSubcat, setAddingToSubcat] = useState<string | null>(null)
  const [newItemName, setNewItemName] = useState('')
  const [newItemQty, setNewItemQty] = useState('')

  // New subcat
  const [newSubcatName, setNewSubcatName] = useState('')
  const [showNewSubcat, setShowNewSubcat] = useState(false)

  // Mercadona search
  const [searchingItem, setSearchingItem] = useState<string | null>(null) // item id
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<MercadonaProduct[]>([])
  const [searching, setSearching] = useState(false)
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => { loadData() }, [id])

  // Realtime
  useEffect(() => {
    if (!listId) return
    const channel = supabase.channel(`lista-${listId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shopping_items', filter: `list_id=eq.${listId}` },
        () => loadItems(listId))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shopping_subcategories', filter: `list_id=eq.${listId}` },
        () => loadSubcats(listId))
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [listId])

  // Mercadona search debounce
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults([])
      return
    }
    if (searchTimeout.current) clearTimeout(searchTimeout.current)
    searchTimeout.current = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await fetch(`/api/mercadona/buscar?q=${encodeURIComponent(searchQuery)}`)
        if (res.ok) setSearchResults(await res.json())
      } catch {}
      setSearching(false)
    }, 400)
  }, [searchQuery])

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth'); return }
    const { data: profile } = await supabase.from('profiles').select('id').eq('user_id', user.id).single()
    if (!profile) return
    setProfileId(profile.id)

    const { data: membership } = await supabase.from('group_members').select('role').eq('group_id', id).eq('profile_id', profile.id).single()
    setIsAdmin(membership?.role === 'admin')

    const { count } = await supabase.from('group_members').select('id', { count: 'exact', head: true }).eq('group_id', id)
    setMemberCount(Math.max(1, count ?? 1))

    const { data: list } = await supabase.from('shopping_lists').select('id').eq('group_id', id).single()
    if (list) {
      setListId(list.id)
      await Promise.all([loadSubcats(list.id), loadItems(list.id)])
    }
    setLoading(false)
  }

  async function loadSubcats(lid: string) {
    const { data } = await supabase.from('shopping_subcategories').select('*').eq('list_id', lid).order('position')
    setSubcats(data ?? [])
  }

  async function loadItems(lid: string) {
    const { data } = await supabase.from('shopping_items').select('*').eq('list_id', lid).eq('deleted', false).order('created_at')
    setItems(data ?? [])
  }

  async function createList() {
    if (!profileId) return
    const { data } = await supabase.from('shopping_lists').insert({ group_id: id }).select().single()
    if (data) {
      setListId(data.id)
      const { data: subcat } = await supabase.from('shopping_subcategories').insert({
        list_id: data.id, name: 'Mercadona', created_by: profileId, position: 0,
      }).select().single()
      setSubcats([subcat])
    }
  }

  async function toggleItem(item: ShoppingItem) {
    const checked = !item.checked
    await supabase.from('shopping_items').update({
      checked,
      checked_by: checked ? profileId : null,
      checked_at: checked ? new Date().toISOString() : null,
    }).eq('id', item.id)
    setItems(prev => prev.map(i => i.id === item.id ? { ...i, checked } : i))
  }

  async function deleteItem(item: ShoppingItem) {
    await supabase.from('shopping_items').update({ deleted: true, deleted_by: profileId }).eq('id', item.id)
    setItems(prev => prev.filter(i => i.id !== item.id))
  }

  async function addItem(subcatId: string | null) {
    if (!newItemName.trim() || !listId || !profileId) return
    const { data } = await supabase.from('shopping_items').insert({
      list_id: listId,
      subcategory_id: subcatId,
      name: newItemName.trim(),
      quantity: newItemQty.trim() || null,
      added_by: profileId,
    }).select().single()
    if (data) setItems(prev => [...prev, data])
    setNewItemName('')
    setNewItemQty('')
    setAddingToSubcat(null)
  }

  async function addSubcat() {
    if (!newSubcatName.trim() || !listId || !profileId) return
    const { data } = await supabase.from('shopping_subcategories').insert({
      list_id: listId,
      name: newSubcatName.trim(),
      created_by: profileId,
      position: subcats.length,
    }).select().single()
    if (data) setSubcats(prev => [...prev, data])
    setNewSubcatName('')
    setShowNewSubcat(false)
  }

  async function assignMercadonaProduct(itemId: string, product: MercadonaProduct) {
    await supabase.from('shopping_items').update({
      price: product.unit_price,
      mercadona_product_id: product.id,
      name: product.display_name,
    }).eq('id', itemId)
    setItems(prev => prev.map(i =>
      i.id === itemId
        ? { ...i, price: product.unit_price, mercadona_product_id: product.id, name: product.display_name }
        : i
    ))
    setSearchingItem(null)
    setSearchQuery('')
    setSearchResults([])
  }

  const combinadosIds = new Set(subcats.filter(s => s.name === 'Combinados').map(s => s.id))
  const totalPrice = items
    .filter(i => !i.subcategory_id || !combinadosIds.has(i.subcategory_id))
    .reduce((sum, i) => sum + (i.price ?? 0), 0)
  const checkedCount = items.filter(i => i.checked).length

  if (loading) return <div className="px-4 pt-8 text-sm text-secondary">Cargando...</div>

  return (
    <div className="pb-8">
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <button onClick={() => router.push(`/grupos/${id}`)} className="text-xs text-secondary hover:text-primary block mb-3">
          Atrás
        </button>
        <div className="flex items-baseline justify-between">
          <h1 className="text-xl font-semibold text-primary">Lista de la compra</h1>
          {totalPrice > 0 && (
            <div className="text-right">
              <p className="text-sm font-medium text-primary">~{formatPrice(totalPrice)}</p>
              {memberCount > 1 && (
                <p className="text-xs text-secondary">~{formatPrice(totalPrice / memberCount)}/persona</p>
              )}
            </div>
          )}
        </div>
        {items.length > 0 && (
          <p className="text-xs text-secondary mt-0.5">{checkedCount}/{items.length} recogidos · {memberCount} persona{memberCount !== 1 ? 's' : ''}</p>
        )}
      </header>

      {!listId && isAdmin && (
        <div className="px-4 py-6 text-center">
          <p className="text-sm text-secondary mb-4">Crea la lista de la compra para este grupo.</p>
          <Button onClick={createList}>Crear lista</Button>
        </div>
      )}

      {!listId && !isAdmin && (
        <div className="px-4 py-6 text-center">
          <p className="text-sm text-secondary">El admin todavía no ha creado la lista.</p>
        </div>
      )}

      {/* Modal búsqueda Mercadona */}
      {searchingItem && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end" onClick={() => { setSearchingItem(null); setSearchQuery(''); setSearchResults([]) }}>
          <div className="bg-surface w-full max-w-mobile mx-auto border-t border-border" onClick={e => e.stopPropagation()}>
            <div className="px-4 pt-4 pb-2">
              <p className="text-xs font-semibold text-secondary uppercase tracking-wider mb-3">Buscar en Mercadona</p>
              <input
                type="text"
                autoFocus
                placeholder="ej: leche entera..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-bg border border-border px-3 py-2.5 text-sm text-primary placeholder:text-secondary outline-none focus:border-primary transition-colors"
              />
            </div>
            <div className="overflow-y-auto max-h-64">
              {searching && (
                <div className="px-4 py-3 text-xs text-secondary">Buscando...</div>
              )}
              {!searching && searchQuery.length >= 2 && searchResults.length === 0 && (
                <div className="px-4 py-3 text-xs text-secondary">Sin resultados</div>
              )}
              {searchResults.map(product => (
                <button
                  key={product.id}
                  onClick={() => assignMercadonaProduct(searchingItem, product)}
                  className="w-full flex items-center justify-between px-4 py-3 border-t border-border hover:bg-border/20 transition-colors text-left"
                >
                  <div className="flex-1 min-w-0 mr-3">
                    <p className="text-sm text-primary truncate">{product.display_name}</p>
                    {product.unit_size && <p className="text-xs text-secondary mt-0.5">{product.unit_size}</p>}
                  </div>
                  <span className="text-sm font-medium text-primary shrink-0">{formatPrice(product.unit_price)}</span>
                </button>
              ))}
            </div>
            <div className="px-4 py-3 border-t border-border">
              <button
                onClick={() => { setSearchingItem(null); setSearchQuery(''); setSearchResults([]) }}
                className="text-sm text-secondary hover:text-primary transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {listId && (
        <div>
          {/* Items sin subcarpeta */}
          {items.filter(i => !i.subcategory_id).length > 0 && (
            <div className="border-b border-border">
              <div className="px-4 py-2.5 bg-bg">
                <h2 className="text-xs font-semibold text-secondary uppercase tracking-wider">General</h2>
              </div>
              <ItemList
                items={items.filter(i => !i.subcategory_id)}
                isAdmin={isAdmin}
                onToggle={toggleItem}
                onDelete={deleteItem}
                onSearchMercadona={setSearchingItem}
              />
            </div>
          )}

          {/* Subcarpetas */}
          {subcats.map(sub => (
            <div key={sub.id} className="border-b border-border">
              <div className="px-4 py-2.5 bg-bg flex items-center justify-between">
                <h2 className="text-xs font-semibold text-secondary uppercase tracking-wider">{sub.name}</h2>
                <button
                  onClick={() => setAddingToSubcat(addingToSubcat === sub.id ? null : sub.id)}
                  className="text-xs text-secondary hover:text-primary transition-colors"
                >
                  + Añadir
                </button>
              </div>

              {addingToSubcat === sub.id && (
                <div className="px-4 py-3 border-b border-border flex gap-2">
                  <input
                    type="text"
                    placeholder="Producto..."
                    value={newItemName}
                    onChange={e => setNewItemName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addItem(sub.id)}
                    className="flex-1 bg-surface border border-border px-3 py-2 text-sm text-primary placeholder:text-secondary outline-none focus:border-primary transition-colors"
                    autoFocus
                  />
                  <input
                    type="text"
                    placeholder="Cantidad"
                    value={newItemQty}
                    onChange={e => setNewItemQty(e.target.value)}
                    className="w-20 bg-surface border border-border px-2 py-2 text-sm text-primary placeholder:text-secondary outline-none focus:border-primary transition-colors"
                  />
                  <Button size="sm" onClick={() => addItem(sub.id)}>Ok</Button>
                </div>
              )}

              <ItemList
                items={items.filter(i => i.subcategory_id === sub.id)}
                isAdmin={isAdmin}
                hidePrice={sub.name === 'Combinados'}
                onToggle={toggleItem}
                onDelete={deleteItem}
                onSearchMercadona={setSearchingItem}
              />
            </div>
          ))}

          {/* Añadir subcarpeta (solo admins) */}
          {isAdmin && (
            <div className="px-4 py-4">
              {showNewSubcat ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Nombre de la sección..."
                    value={newSubcatName}
                    onChange={e => setNewSubcatName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addSubcat()}
                    className="flex-1 bg-surface border border-border px-3 py-2 text-sm text-primary placeholder:text-secondary outline-none focus:border-primary transition-colors"
                    autoFocus
                  />
                  <Button size="sm" onClick={addSubcat}>Añadir</Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowNewSubcat(false)}>Cancelar</Button>
                </div>
              ) : (
                <button
                  onClick={() => setShowNewSubcat(true)}
                  className="text-sm text-secondary hover:text-primary transition-colors"
                >
                  + Nueva sección
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ItemList({
  items, isAdmin, hidePrice = false, onToggle, onDelete, onSearchMercadona,
}: {
  items: ShoppingItem[]
  isAdmin: boolean
  hidePrice?: boolean
  onToggle: (i: ShoppingItem) => void
  onDelete: (i: ShoppingItem) => void
  onSearchMercadona: (id: string) => void
}) {
  if (items.length === 0) return null
  return (
    <ul>
      {items.map(item => (
        <li key={item.id} className="flex items-center justify-between px-4 py-3 border-t border-border first:border-t-0">
          <button
            onClick={() => onToggle(item)}
            className="flex items-center gap-3 flex-1 text-left"
          >
            <span className={[
              'w-4 h-4 border flex-shrink-0 flex items-center justify-center transition-colors',
              item.checked ? 'border-accent bg-accent' : 'border-border',
            ].join(' ')}>
              {item.checked && (
                <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                  <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </span>
            <div>
              <span className={`text-sm ${item.checked ? 'text-secondary line-through' : 'text-primary'}`}>
                {item.name}
              </span>
              {item.quantity && <span className="text-xs text-secondary ml-1.5">{item.quantity}</span>}
            </div>
          </button>
          <div className="flex items-center gap-2 ml-2">
            {!hidePrice && (item.price ? (
              <button
                onClick={() => onSearchMercadona(item.id)}
                className="text-xs text-secondary hover:text-primary transition-colors"
              >
                {formatPrice(item.price)}
              </button>
            ) : (
              <button
                onClick={() => onSearchMercadona(item.id)}
                className="text-xs text-secondary hover:text-accent transition-colors"
              >
                precio
              </button>
            ))}
            {isAdmin && (
              <button
                onClick={() => onDelete(item)}
                className="text-xs text-secondary hover:text-red-500 transition-colors px-1"
              >
                ×
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
