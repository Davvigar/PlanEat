import type { Profile, GroupPreferences, GeneratedMenuDay, CookingLevel, GroupType } from '@/types'

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'

interface GenerateMenuParams {
  days: number
  budgetPerPerson: number
  memberCount: number
  profiles: Profile[]
  preferences: GroupPreferences[]
  cookingLevel: CookingLevel
  groupType?: GroupType
}

const LEVEL_DESCRIPTIONS: Record<CookingLevel, string> = {
  sencillo: 'platos sencillos y rápidos de preparar (menos de 30 min), técnicas básicas, ingredientes comunes',
  normal: 'cocina casera elaborada (30-60 min), con alguna técnica media como sofritos, guisos o marinados',
  gourmet: 'platos de alta cocina española (60-120 min), técnicas avanzadas, productos premium de Mercadona (carnes maduradas, pescados frescos, quesos especiales, vinos para cocinar), presentación cuidada',
}

export async function generateMenu(params: GenerateMenuParams): Promise<GeneratedMenuDay[]> {
  const { days, budgetPerPerson, memberCount, profiles, preferences, cookingLevel, groupType } = params

  const allRestrictions = Array.from(new Set(profiles.flatMap(p => p.restrictions ?? [])))
  const allDislikes = Array.from(new Set(profiles.flatMap(p => p.dislikes ?? [])))

  const breakfastSummary = preferences.map(p => {
    const profile = profiles.find(pr => pr.id === p.profile_id)
    const items = (p.breakfast_items ?? []).join(', ')
    return `${profile?.name}: ${p.breakfast_style ?? 'sin especificar'}, items: ${items || 'sin especificar'}, café: ${p.takes_coffee ? (p.coffee_type ?? 'sí') : 'no'}`
  }).join('\n')

  const drinkSummary = preferences.flatMap(p => {
    const profile = profiles.find(pr => pr.id === p.profile_id)
    return (p.drinks ?? []).map(d => `${profile?.name}: ${d.daily_quantity} ${d.type}/día`)
  }).join(', ')

  const totalBudget = budgetPerPerson * memberCount

  const isAmigos = groupType === 'amigos'
  const groupTypeNote = isAmigos
    ? `TIPO DE GRUPO: Viaje de amigos (universitarios/jóvenes). Los platos deben ser ABUNDANTES y con un estilo casual y moderno: pasta al forno, hamburguesas caseras, tacos, burritos, curries, wok, pizza casera, nachos con guacamole, wraps, arroces melosos. El nivel de elaboración indicado se aplica igualmente (si es gourmet, hazlos elaborados pero en clave casual/moderna, no de restaurante clásico). Raciones generosas. Evita platos de cocina tradicional española formal como pulpo a la gallega, croquetas de ibérico, foie, vieiras, carrilleras o similares.`
    : ''

  const glutenNote = allRestrictions.includes('gluten')
    ? `CELÍACOS EN EL GRUPO: Hay personas con intolerancia al gluten. TODOS los platos deben ser 100% sin gluten o tener versión sin gluten indicada. Sustituye: pasta normal → pasta sin gluten, pan → pan sin gluten, harina de trigo → maicena o harina de arroz, soja normal → tamari sin gluten. Indica explícitamente "sin gluten" en los nombres de los platos cuando corresponda.`
    : ''

  const prompt = `Eres un chef español experto en planificación de menús grupales.
Genera un menú para ${days} día${days > 1 ? 's' : ''} para un grupo de ${memberCount} personas.

NIVEL DE ELABORACIÓN: ${cookingLevel.toUpperCase()} — ${LEVEL_DESCRIPTIONS[cookingLevel]}
${groupTypeNote ? '\n' + groupTypeNote : ''}
${glutenNote ? '\n' + glutenNote : ''}
RESTRICCIONES ALIMENTARIAS DEL GRUPO:
${allRestrictions.length ? allRestrictions.join(', ') : 'Ninguna'}

INGREDIENTES QUE NO GUSTAN:
${allDislikes.length ? allDislikes.join(', ') : 'Ninguno'}

PREFERENCIAS DE DESAYUNO:
${breakfastSummary || 'Sin especificar'}

BEBIDAS:
${drinkSummary || 'Sin especificar'}

PRESUPUESTO TOTAL: ${totalBudget}€ para ${days} días (${(totalBudget / days).toFixed(2)}€/día para todo el grupo)

REGLAS ESTRICTAS:
1. NUNCA repitas el mismo plato en días distintos. Todos los platos deben ser ÚNICOS en todo el menú.
2. Varía las proteínas: no pongas el mismo tipo de carne/pescado dos días seguidos.
3. Usa ingredientes y técnicas acordes al nivel "${cookingLevel}".
4. Los platos deben ser sabrosos y apetecibles.
5. Usa productos disponibles en Mercadona. Los precios deben ser realistas.
6. Para cada día genera exactamente 3 opciones de comida y 3 de cena.
7. El desayuno lo gestiona la app por separado, no lo incluyas.
${cookingLevel === 'gourmet' && !isAmigos ? '8. Los platos deben tener el nivel de un buen restaurante: salsas elaboradas, guarniciones cuidadas, cortes nobles.' : ''}

Responde ÚNICAMENTE con JSON válido, sin texto adicional.
IMPORTANTE: "comida" y "cena" deben ser arrays con EXACTAMENTE 3 objetos cada uno.

{
  "days": [
    {
      "day": 1,
      "comida": [
        {
          "name": "Opción 1 comida",
          "description": "Descripción apetecible en una frase",
          "ingredients": [
            {"name": "Ingrediente", "quantity": "500g", "estimated_price": 1.50}
          ],
          "total_cost": 12.50
        },
        {
          "name": "Opción 2 comida",
          "description": "Descripción apetecible en una frase",
          "ingredients": [
            {"name": "Ingrediente", "quantity": "400g", "estimated_price": 2.00}
          ],
          "total_cost": 10.00
        },
        {
          "name": "Opción 3 comida",
          "description": "Descripción apetecible en una frase",
          "ingredients": [
            {"name": "Ingrediente", "quantity": "600g", "estimated_price": 3.00}
          ],
          "total_cost": 14.00
        }
      ],
      "cena": [
        {"name": "Opción 1 cena", "description": "...", "ingredients": [...], "total_cost": 8.00},
        {"name": "Opción 2 cena", "description": "...", "ingredients": [...], "total_cost": 9.00},
        {"name": "Opción 3 cena", "description": "...", "ingredients": [...], "total_cost": 7.00}
      ]
    }
  ]
}`

  const body = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.9,
      maxOutputTokens: 32768,
      thinkingConfig: { thinkingBudget: 0 },
    },
  })

  let res: Response | null = null
  for (let attempt = 1; attempt <= 3; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 45000)
    try {
      res = await fetch(`${GEMINI_URL}?key=${process.env.GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: controller.signal,
      })
    } finally {
      clearTimeout(timer)
    }
    if (res.status !== 503 && res.status !== 429 && res.status !== 504) break
    await new Promise(r => setTimeout(r, attempt * 2000))
  }

  if (!res || !res.ok) {
    throw new Error(`Gemini no disponible (${res?.status})`)
  }

  const data = await res.json()
  // Gemini 2.5 Flash puede devolver partes de pensamiento antes de la respuesta
  const parts: any[] = data.candidates?.[0]?.content?.parts ?? []
  const responsePart = parts.find((p: any) => !p.thought) ?? parts[parts.length - 1]
  const text = responsePart?.text ?? ''
  if (!text) throw new Error('Gemini no devolvió texto')

  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('Gemini no devolvió JSON válido')

  const parsed = JSON.parse(jsonMatch[0])
  return parsed.days as GeneratedMenuDay[]
}

