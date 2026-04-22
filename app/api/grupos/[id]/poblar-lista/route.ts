import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'

export const maxDuration = 60

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'

// Estima precios de supermercado usando Gemini
async function enrichWithPrices<T extends { name: string; quantity: string }>(
  items: T[]
): Promise<(T & { price?: number })[]> {
  if (items.length === 0) return items

  const list = items.map((i, idx) => `${idx + 1}. ${i.name} (${i.quantity})`).join('\n')
  const prompt = `Eres un experto en precios de supermercado español (Mercadona).
Estima el precio en euros de cada uno de estos productos. Ten en cuenta las cantidades indicadas.
Responde ÚNICAMENTE con JSON válido, sin texto adicional:
{"prices": [{"idx": 1, "price": 1.50}, {"idx": 2, "price": 0.80}, ...]}

Productos:
${list}`

  try {
    const res = await fetch(`${GEMINI_URL}?key=${process.env.GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 2048, thinkingConfig: { thinkingBudget: 0 } },
      }),
    })
    if (!res.ok) {
      console.error('[enrichWithPrices] Gemini error:', res.status, await res.text())
      return items.map(i => ({ ...i, price: undefined }))
    }

    const data = await res.json()
    // Gemini 2.5 Flash puede devolver partes de "pensamiento" antes de la respuesta real
    const parts: any[] = data.candidates?.[0]?.content?.parts ?? []
    const responsePart = parts.find((p: any) => !p.thought) ?? parts[parts.length - 1]
    const text = responsePart?.text ?? ''
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) return items.map(i => ({ ...i, price: undefined }))

    const parsed = JSON.parse(match[0])
    const priceMap: Record<number, number> = {}
    for (const entry of (parsed.prices ?? [])) {
      priceMap[entry.idx] = entry.price
    }

    return items.map((item, idx) => ({
      ...item,
      price: priceMap[idx + 1] && priceMap[idx + 1] > 0 ? priceMap[idx + 1] : undefined,
    }))
  } catch {
    return items.map(i => ({ ...i, price: undefined }))
  }
}

// Items de desayuno que contienen gluten
const GLUTEN_BREAKFAST_ITEMS = new Set(['Bollería', 'Tostadas', 'Pan artesano', 'Tortitas', 'Galletas', 'Cereales', 'Granola'])

// Calcula cantidad de cada item de desayuno según personas y días
// nameOverride permite usar versión sin gluten
function breakfastItemQty(item: string, personCount: number, days: number, nameOverride?: string): { name: string; quantity: string } {
  const pd = personCount * days
  switch (item) {
    case 'Bollería':        return { name: nameOverride ?? 'Bollería variada', quantity: `~${pd * 2} uds` }
    case 'Tostadas':        return { name: nameOverride ?? 'Pan de molde', quantity: `${Math.ceil(pd / 7)} paquete${Math.ceil(pd/7) > 1 ? 's' : ''}` }
    case 'Pan artesano':    return { name: nameOverride ?? 'Pan artesano/baguette', quantity: `${Math.ceil(pd / 3)} barra${Math.ceil(pd/3) > 1 ? 's' : ''}` }
    case 'Cereales':        return { name: nameOverride ?? 'Cereales', quantity: `${Math.ceil(pd / 8)} caja${Math.ceil(pd/8) > 1 ? 's' : ''}` }
    case 'Granola':         return { name: nameOverride ?? 'Granola', quantity: `${Math.ceil(pd / 8)} bote${Math.ceil(pd/8) > 1 ? 's' : ''}` }
    case 'Fruta':           return { name: nameOverride ?? 'Fruta variada', quantity: `~${pd * 2} piezas` }
    case 'Yogur':           return { name: nameOverride ?? 'Yogures', quantity: `${pd} uds` }
    case 'Tortitas':        return { name: nameOverride ?? 'Tortitas', quantity: `${Math.ceil(pd * 2 / 8)} paquete${Math.ceil(pd*2/8) > 1 ? 's' : ''}` }
    case 'Galletas':        return { name: nameOverride ?? 'Galletas (desayuno)', quantity: `${Math.ceil(pd / 5)} paquete${Math.ceil(pd/5) > 1 ? 's' : ''}` }
    case 'Huevos revueltos':return { name: nameOverride ?? 'Huevos', quantity: `${pd * 2} uds` }
    case 'Embutido y queso':return { name: nameOverride ?? 'Embutido + queso (desayuno)', quantity: `~${Math.ceil(pd * 50)}g` }
    case 'Pan con tomate':  return { name: nameOverride ?? 'Tomates para desayuno', quantity: `${Math.ceil(pd / 2)} uds` }
    default:                return { name: nameOverride ?? item, quantity: `${personCount}p × ${days}d` }
  }
}

// Convierte unidades de bebida a cantidad de compra
function drinkQtyLabel(type: string, totalUnits: number): string {
  if (type === 'Agua' || type === 'Agua con gas') {
    const liters = Math.ceil(totalUnits * 0.33)
    return `~${liters}L`
  }
  if (['Vino blanco', 'Vino tinto', 'Vino rosado', 'Cava/Prosecco'].includes(type)) {
    const bottles = Math.ceil(totalUnits / 5)
    return `${bottles} botella${bottles > 1 ? 's' : ''} (75cl)`
  }
  if (type === 'Sidra' || type === 'Vermut') {
    const bottles = Math.ceil(totalUnits / 4)
    return `${bottles} botella${bottles > 1 ? 's' : ''}`
  }
  if (['Ginebra', 'Vodka', 'Ron', 'Whisky', 'Tequila'].includes(type)) {
    return `${totalUnits} botella${totalUnits > 1 ? 's' : ''}`
  }
  if (['Coca-Cola', 'Fanta de limón', 'Schweppes tónica', 'Schweppes limón', 'Red Bull', 'Zumo de naranja'].includes(type)) {
    return `${totalUnits}L`
  }
  return `~${totalUnits} uds`
}

async function getOrCreateSubcat(
  supabase: any,
  listId: string,
  name: string,
  profileId: string,
  position: number
): Promise<string | null> {
  const { data: existing } = await supabase
    .from('shopping_subcategories')
    .select('id')
    .eq('list_id', listId)
    .eq('name', name)
    .maybeSingle()

  if (existing) return existing.id

  const { data: created } = await supabase
    .from('shopping_subcategories')
    .insert({ list_id: listId, name, created_by: profileId, position })
    .select()
    .single()

  return created?.id ?? null
}

// Destilados y mezcla van como total del viaje
const SPIRITS = ['Ginebra', 'Vodka', 'Ron', 'Whisky', 'Tequila']
const MIXERS = ['Coca-Cola', 'Fanta de limón', 'Schweppes tónica', 'Schweppes limón', 'Red Bull', 'Zumo de naranja']
const COMBINADOS_TYPES = [...SPIRITS, ...MIXERS]

// Bebidas comunes: todo lo que no sea destilado ni mezcla
const COMMON_DRINK_TYPES = ['Agua', 'Agua con gas', 'Cerveza', 'Cerveza sin alcohol', 'Radler',
  'Sidra', 'Vino blanco', 'Vino tinto', 'Vino rosado', 'Cava/Prosecco', 'Vermut']

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
  const { id } = await params
  const supabase = await createClient()

  // Auth
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('id').eq('user_id', user.id).single()
  if (!profile) return NextResponse.json({ error: 'No profile' }, { status: 401 })

  // Solo admins
  const { data: membership } = await supabase
    .from('group_members').select('role').eq('group_id', id).eq('profile_id', profile.id).single()
  if (membership?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  // Menú debe estar cerrado
  const { data: menu } = await supabase.from('menus').select('id, status, skipped_slots').eq('group_id', id).single()
  if (!menu) return NextResponse.json({ error: 'No menu' }, { status: 404 })
  if (menu.status !== 'cerrado') return NextResponse.json({ error: 'Menu not closed' }, { status: 400 })

  const skippedSlots: { day: number; meal_type: string }[] = menu.skipped_slots ?? []

  // Preferencias del grupo
  const { data: prefs } = await supabase.from('group_preferences').select('*').eq('group_id', id)
  const preferences = prefs ?? []

  // Miembros del grupo
  const { data: members } = await supabase.from('group_members').select('id').eq('group_id', id)
  const memberCount = members?.length ?? preferences.length ?? 1

  // Restricciones por perfil (para adaptar leche/gluten)
  const prefProfileIds = preferences.map((p: any) => p.profile_id).filter(Boolean)
  const { data: profilesData } = prefProfileIds.length > 0
    ? await supabase.from('profiles').select('id, restrictions').in('id', prefProfileIds)
    : { data: [] }
  const profileRestrictions: Record<string, string[]> = {}
  ;(profilesData ?? []).forEach((p: any) => { profileRestrictions[p.id] = p.restrictions ?? [] })

  const isLactoseFree = (profileId: string) => profileRestrictions[profileId]?.includes('lactosa') ?? false
  const isCeliac     = (profileId: string) => profileRestrictions[profileId]?.includes('gluten') ?? false

  // Datos del grupo
  const { data: group } = await supabase.from('groups').select('duration_days, budget_per_person, budget_mode').eq('id', id).single()
  const days = group?.duration_days ?? 1
  const isStrict = group?.budget_mode === 'estricto'
  const totalBudget = (group?.budget_per_person ?? 0) * memberCount

  // ── MENÚ: obtener ingredientes de las opciones ganadoras ──────────────────
  const { data: options } = await supabase.from('menu_options').select('*').eq('menu_id', menu.id)
  const { data: votes } = await supabase.from('menu_votes').select('menu_option_id, day, meal_type')

  const groups: Record<string, any[]> = {}
  options?.forEach((opt: any) => {
    // Ignorar slots saltados
    if (skippedSlots.some(s => s.day === opt.day && s.meal_type === opt.meal_type)) return
    const key = `${opt.day}-${opt.meal_type}`
    if (!groups[key]) groups[key] = []
    groups[key].push(opt)
  })

  const voteCount: Record<string, number> = {}
  votes?.forEach((v: any) => { voteCount[v.menu_option_id] = (voteCount[v.menu_option_id] ?? 0) + 1 })

  const winningOptions: any[] = []
  Object.values(groups).forEach((groupOpts) => {
    const sorted = [...groupOpts].sort((a, b) => (voteCount[b.id] ?? 0) - (voteCount[a.id] ?? 0))
    winningOptions.push(sorted[0])
  })

  // Combina cantidades cuando tienen el mismo número y unidad ("500g" + "300g" → "800g")
  function combineQty(q1: string, q2: string): string {
    if (!q1) return q2
    if (!q2) return q1
    const re = /^~?(\d+(?:[.,]\d+)?)\s*([a-zA-Záéíóú]*)\s*$/i
    const m1 = q1.trim().match(re)
    const m2 = q2.trim().match(re)
    if (m1 && m2 && m1[2].toLowerCase() === m2[2].toLowerCase()) {
      const n = parseFloat(m1[1].replace(',', '.')) + parseFloat(m2[1].replace(',', '.'))
      const rounded = Math.round(n * 10) / 10
      return `${rounded}${m1[2]}`
    }
    return `${q1} + ${q2}`
  }

  const ingredientMap: Record<string, { name: string; quantity: string; price: number }> = {}
  winningOptions.forEach(opt => {
    const ings = Array.isArray(opt.ingredients) ? opt.ingredients : []
    ings.forEach((ing: any) => {
      const key = ing.name.toLowerCase().trim()
      if (ingredientMap[key]) {
        ingredientMap[key].price += ing.estimated_price ?? 0
        ingredientMap[key].quantity = combineQty(ingredientMap[key].quantity, ing.quantity ?? '')
      } else {
        ingredientMap[key] = { name: ing.name, quantity: ing.quantity ?? '', price: ing.estimated_price ?? 0 }
      }
    })
  })
  const menuIngredients = Object.values(ingredientMap)

  // ── DESAYUNOS ─────────────────────────────────────────────────────────────
  // breakfastItemCounts: { total, normalCount, celiacCount }
  const breakfastItemCounts: Record<string, { total: number; normal: number; celiac: number }> = {}
  let coffeeDrinkers = 0
  // Leche para café/directo: separar lactosa-free vs normal
  let milkNormal = 0
  let milkLactoseFree = 0
  let juiceDrinkers = 0

  for (const pref of preferences) {
    const pid = pref.profile_id
    const celiac = isCeliac(pid)
    const lactoseFreeUser = isLactoseFree(pid)

    for (const item of (pref.breakfast_items ?? [])) {
      if (!breakfastItemCounts[item]) breakfastItemCounts[item] = { total: 0, normal: 0, celiac: 0 }
      breakfastItemCounts[item].total++
      if (celiac) breakfastItemCounts[item].celiac++
      else breakfastItemCounts[item].normal++
    }
    if (pref.takes_coffee) {
      coffeeDrinkers++
      const ct = pref.coffee_type ?? ''
      if (ct === 'Con leche' || ct === 'Cortado' || ct === 'Cappuccino') {
        if (lactoseFreeUser) milkLactoseFree++
        else milkNormal++
      }
    }
    if (pref.takes_milk) {
      if (lactoseFreeUser) milkLactoseFree++
      else milkNormal++
    }
    if (pref.takes_juice) juiceDrinkers++
  }

  const breakfastShoppingItems: { name: string; quantity: string }[] = []

  for (const [item, counts] of Object.entries(breakfastItemCounts)) {
    if (GLUTEN_BREAKFAST_ITEMS.has(item)) {
      // Personas sin celiaquía
      if (counts.normal > 0) {
        breakfastShoppingItems.push(breakfastItemQty(item, counts.normal, days))
      }
      // Personas celíacas → versión sin gluten
      if (counts.celiac > 0) {
        const gfNames: Record<string, string> = {
          'Bollería': 'Bollería sin gluten',
          'Tostadas': 'Pan sin gluten (tostadas)',
          'Pan artesano': 'Pan sin gluten artesano',
          'Tortitas': 'Tortitas sin gluten',
          'Galletas': 'Galletas sin gluten',
          'Cereales': 'Cereales sin gluten',
          'Granola': 'Granola sin gluten',
        }
        breakfastShoppingItems.push(breakfastItemQty(item, counts.celiac, days, gfNames[item]))
      }
    } else {
      breakfastShoppingItems.push(breakfastItemQty(item, counts.total, days))
    }
  }

  if (coffeeDrinkers > 0) {
    const packs = Math.ceil(coffeeDrinkers * days / 30)
    breakfastShoppingItems.push({
      name: 'Café (cápsulas / molido)',
      quantity: `${packs} pack${packs > 1 ? 's' : ''} (~${coffeeDrinkers * days} cafés)`,
    })
  }
  if (milkNormal > 0) {
    const liters = Math.ceil(milkNormal * days * 0.25)
    breakfastShoppingItems.push({ name: 'Leche', quantity: `~${liters}L` })
  }
  if (milkLactoseFree > 0) {
    const liters = Math.ceil(milkLactoseFree * days * 0.25)
    breakfastShoppingItems.push({ name: 'Leche sin lactosa', quantity: `~${liters}L` })
  }
  if (coffeeDrinkers > 0) {
    breakfastShoppingItems.push({ name: 'Azúcar / edulcorante', quantity: '1 bote' })
  }
  const hasToast = breakfastItemCounts['Tostadas'] || breakfastItemCounts['Pan artesano'] || breakfastItemCounts['Bollería']
  if (hasToast) {
    breakfastShoppingItems.push({ name: 'Mantequilla', quantity: '1 tarrina' })
    breakfastShoppingItems.push({ name: 'Mermelada variada', quantity: '1-2 botes' })
  }
  if (juiceDrinkers > 0) {
    const liters = Math.ceil(juiceDrinkers * days * 0.25)
    breakfastShoppingItems.push({ name: 'Zumo (naranja/melocotón)', quantity: `~${liters}L` })
  }

  // ── BEBIDAS: separar en comunes y combinados ───────────────────────────────
  // Bebidas que contienen gluten → split cantidad celíacos vs resto
  const GLUTEN_DRINK_SET = new Set(['Cerveza', 'Radler'])

  const drinkTotalsNormal: Record<string, number> = {}
  const drinkTotalsCeliac: Record<string, number> = {}

  for (const pref of preferences) {
    const pid = pref.profile_id
    const celiac = isCeliac(pid)
    for (const drink of (pref.drinks ?? [])) {
      if (celiac && GLUTEN_DRINK_SET.has(drink.type)) {
        drinkTotalsCeliac[drink.type] = (drinkTotalsCeliac[drink.type] ?? 0) + drink.daily_quantity
      } else {
        drinkTotalsNormal[drink.type] = (drinkTotalsNormal[drink.type] ?? 0) + drink.daily_quantity
      }
    }
  }

  const commonDrinkItems: { name: string; quantity: string }[] = []
  const combinadosItems: { name: string; quantity: string }[] = []

  const allDrinkTypes = Array.from(new Set([...Object.keys(drinkTotalsNormal), ...Object.keys(drinkTotalsCeliac)]))
  for (const type of allDrinkTypes) {
    const normalQty = drinkTotalsNormal[type] ?? 0
    const celiacQty = drinkTotalsCeliac[type] ?? 0
    const isTripTotal = COMBINADOS_TYPES.includes(type)
    const isCombi = COMBINADOS_TYPES.includes(type)

    if (GLUTEN_DRINK_SET.has(type)) {
      // Personas sin celiaquía: versión normal
      if (normalQty > 0) {
        const qty = isTripTotal ? Math.ceil(normalQty) : Math.ceil(normalQty * days)
        const item = { name: type, quantity: drinkQtyLabel(type, qty) }
        isCombi ? combinadosItems.push(item) : commonDrinkItems.push(item)
      }
      // Personas celíacas: versión sin gluten
      if (celiacQty > 0) {
        const qty = isTripTotal ? Math.ceil(celiacQty) : Math.ceil(celiacQty * days)
        const item = { name: `${type} sin gluten`, quantity: drinkQtyLabel(type, qty) }
        isCombi ? combinadosItems.push(item) : commonDrinkItems.push(item)
      }
    } else {
      const total = normalQty + celiacQty
      if (total <= 0) continue
      const qty = isTripTotal ? Math.ceil(total) : Math.ceil(total * days)
      const item = { name: type, quantity: drinkQtyLabel(type, qty) }
      isCombi ? combinadosItems.push(item) : commonDrinkItems.push(item)
    }
  }

  // ── APERITIVO Y SNACKS ────────────────────────────────────────────────────
  // Contar cuántas personas quieren cada item
  const aperoCount = new Map<string, number>()
  const snackCount = new Map<string, number>()
  for (const pref of preferences) {
    if (pref.aperitivo) {
      for (const item of (pref.aperitivo_items ?? [])) {
        aperoCount.set(item, (aperoCount.get(item) ?? 0) + 1)
      }
    }
    for (const item of (pref.snack_items ?? [])) {
      snackCount.set(item, (snackCount.get(item) ?? 0) + 1)
    }
  }
  // En modo estricto: solo items que quiera al menos la mitad del grupo (mínimo 2)
  const minVotes = isStrict ? Math.max(2, Math.ceil(memberCount / 2)) : 1
  const aperoItems = Array.from(aperoCount.entries())
    .filter(([, n]) => n >= minVotes)
    .map(([name, n]) => ({ name, quantity: `${n} pers. · ${days} días` }))
  const snackItems = Array.from(snackCount.entries())
    .filter(([, n]) => n >= minVotes)
    .map(([name, n]) => ({ name, quantity: `${n} pers. · ${days} días` }))

  // ── CREAR / OBTENER LISTA ─────────────────────────────────────────────────
  let listId: string
  const { data: existingList } = await supabase
    .from('shopping_lists').select('id').eq('group_id', id).maybeSingle()

  if (existingList) {
    listId = existingList.id
  } else {
    const { data: newList } = await supabase
      .from('shopping_lists').insert({ group_id: id }).select().single()
    if (!newList) return NextResponse.json({ error: 'Could not create list' }, { status: 500 })
    listId = newList.id
  }

  // ── HELPER: limpiar y repoblar subcarpeta ─────────────────────────────────
  const populateSubcat = async (name: string, position: number, items: { name: string; quantity: string; price?: number }[]) => {
    if (items.length === 0) return
    const subcatId = await getOrCreateSubcat(supabase, listId, name, profile.id, position)
    if (!subcatId) return
    await supabase.from('shopping_items').update({ deleted: true }).eq('list_id', listId).eq('subcategory_id', subcatId)
    await supabase.from('shopping_items').insert(
      items.map(item => ({
        list_id: listId,
        subcategory_id: subcatId,
        name: item.name,
        quantity: item.quantity || null,
        price: item.price && item.price > 0 ? item.price : null,
        added_by: profile.id,
        checked: false,
        deleted: false,
      }))
    )
  }

  // Enriquecer con precios: una sola llamada con todos los items
  const aperoAndSnacks = [...aperoItems, ...snackItems]
  const allNonMainItems = [
    ...breakfastShoppingItems,
    ...aperoAndSnacks,
    ...commonDrinkItems,
    ...combinadosItems,
  ]
  const allWithPrices = await enrichWithPrices(allNonMainItems)

  let offset = 0
  const breakfastWithPrices = allWithPrices.slice(offset, offset + breakfastShoppingItems.length)
  offset += breakfastShoppingItems.length
  const aperoWithPrices = allWithPrices.slice(offset, offset + aperoAndSnacks.length)
  offset += aperoAndSnacks.length
  const commonDrinksWithPrices = allWithPrices.slice(offset, offset + commonDrinkItems.length)
  offset += commonDrinkItems.length
  const combinadosWithPrices = allWithPrices.slice(offset)

  // ── MODO ESTRICTO: recortar por prioridad si se supera el presupuesto ────
  let finalBreakfast = breakfastWithPrices
  let finalCommon    = commonDrinksWithPrices
  let finalCombinados = combinadosWithPrices
  let finalApero     = aperoWithPrices

  if (isStrict && totalBudget > 0) {
    const priceSum = (items: { price?: number }[]) =>
      items.reduce((s, i) => s + (i.price ?? 0), 0)

    const menuCost     = priceSum(menuIngredients)
    const breakfastCost = priceSum(finalBreakfast)
    const commonCost   = priceSum(finalCommon)
    const combinCost   = priceSum(finalCombinados)
    const aperoCost    = priceSum(finalApero)
    const total        = menuCost + breakfastCost + commonCost + combinCost + aperoCost

    if (total > totalBudget) {
      // 1. Quitar aperitivo/snacks
      finalApero = []
      if (menuCost + breakfastCost + commonCost + combinCost > totalBudget) {
        // 2. Quitar combinados
        finalCombinados = []
        if (menuCost + breakfastCost + commonCost > totalBudget) {
          // 3. Quitar bebidas excepto agua
          finalCommon = finalCommon.filter(i =>
            i.name === 'Agua' || i.name === 'Agua con gas'
          )
        }
      }
    }
  }

  // Poblar secciones en orden
  await populateSubcat('Comidas principales', 0, menuIngredients)
  await populateSubcat('Desayunos', 1, finalBreakfast)
  if (finalApero.length > 0) await populateSubcat('Aperitivo y snacks', 2, finalApero)
  if (finalCommon.length > 0) await populateSubcat('Bebidas comunes', 3, finalCommon)
  if (finalCombinados.length > 0) await populateSubcat('Combinados', 4, finalCombinados)

  const totalItems = menuIngredients.length + finalBreakfast.length + finalApero.length + finalCommon.length + finalCombinados.length
  return NextResponse.json({ ok: true, count: totalItems })
  } catch (e: any) {
    console.error('[poblar-lista] error:', e)
    return NextResponse.json({ error: e?.message ?? String(e) }, { status: 500 })
  }
}
