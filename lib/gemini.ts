import type { Profile, GroupPreferences, GeneratedMenuDay } from '@/types'

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent'

interface GenerateMenuParams {
  days: number
  budgetPerPerson: number
  memberCount: number
  profiles: Profile[]
  preferences: GroupPreferences[]
}

export async function generateMenu(params: GenerateMenuParams): Promise<GeneratedMenuDay[]> {
  const { days, budgetPerPerson, memberCount, profiles, preferences } = params

  // Agrupar restricciones únicas del grupo
  const allRestrictions = Array.from(new Set(profiles.flatMap(p => p.restrictions)))
  const allDislikes = Array.from(new Set(profiles.flatMap(p => p.dislikes)))

  // Resumir preferencias de desayuno
  const breakfastSummary = preferences.map(p => {
    const profile = profiles.find(pr => pr.id === p.profile_id)
    return `${profile?.name}: ${p.breakfast_style}, items: ${p.breakfast_items.join(', ')}, café: ${p.takes_coffee ? (p.coffee_type ?? 'sí') : 'no'}`
  }).join('\n')

  // Resumir bebidas
  const drinkSummary = preferences.flatMap(p => {
    const profile = profiles.find(pr => pr.id === p.profile_id)
    return p.drinks.map(d => `${profile?.name}: ${d.daily_quantity} ${d.type}/día`)
  }).join(', ')

  const totalBudget = budgetPerPerson * memberCount

  const prompt = `Eres un experto en nutrición y cocina española.
Genera un menú para ${days} día${days > 1 ? 's' : ''} para un grupo de ${memberCount} personas.

RESTRICCIONES ALIMENTARIAS DEL GRUPO:
${allRestrictions.length ? allRestrictions.join(', ') : 'Ninguna'}

INGREDIENTES QUE NO GUSTAN:
${allDislikes.length ? allDislikes.join(', ') : 'Ninguno'}

PREFERENCIAS DE DESAYUNO:
${breakfastSummary || 'Sin especificar'}

BEBIDAS:
${drinkSummary || 'Sin especificar'}

PRESUPUESTO TOTAL: ${totalBudget}€ para ${days} días (${(totalBudget / days).toFixed(2)}€/día para todo el grupo)

INSTRUCCIONES:
- Usa productos disponibles en Mercadona
- Respeta TODAS las restricciones alimentarias (ej: si hay intolerante a lactosa, usa alternativas sin lactosa)
- No incluyas ingredientes de la lista de dislikes
- Los precios deben ser realistas para Mercadona España
- Para cada día genera exactamente 3 opciones de comida y 3 de cena
- El desayuno lo gestiona la app por separado, no lo incluyas

Responde ÚNICAMENTE con JSON válido, sin texto adicional:
{
  "days": [
    {
      "day": 1,
      "comida": [
        {
          "name": "Nombre del plato",
          "description": "Descripción breve",
          "ingredients": [
            {"name": "Tomate rama", "quantity": "500g", "estimated_price": 1.50}
          ],
          "total_cost": 12.50
        }
      ],
      "cena": [...]
    }
  ]
}`

  const res = await fetch(`${GEMINI_URL}?key=${process.env.GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
      },
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Gemini error: ${res.status} — ${err}`)
  }

  const data = await res.json()
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('Gemini no devolvió contenido')

  const parsed = JSON.parse(text)
  return parsed.days as GeneratedMenuDay[]
}
