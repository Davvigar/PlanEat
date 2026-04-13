# PlanEat — Planificador de menús grupales

## Qué es

App web mobile-first para planificar menús y listas de la compra en grupo (viajes, familia, fiestas).
Cada persona tiene perfil con intolerancias y preferencias. La IA genera menús ajustados al grupo y presupuesto. La lista de la compra es colaborativa con precios de Mercadona.

## Stack

- **Frontend:** Next.js 14 App Router + TypeScript + Tailwind CSS
- **Backend/DB/Auth:** Supabase (PostgreSQL + Auth + Realtime)
- **IA:** Google Gemini Flash (gratis, genera menús en JSON)
- **Precios:** API unofficial Mercadona (tienda.mercadona.es/api/categories/)
- **Deploy:** Vercel (gratis)

## Variables de entorno (.env.local)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GEMINI_API_KEY=
```

## Diseño

- Mobile-first, max-width 430px centrado en desktop
- Sin emojis
- Paleta: bg #FAFAFA · surface #FFFFFF · primary #111 · secondary #6B6B6B · accent #00703C · border #E5E5E5
- Sin sombras, borders de 1px
- Tipografía: Inter / system-ui
- Bottom nav en páginas interiores (4 tabs: Grupos / Perfil / ...)

## Base de datos — Schema completo

Ver: `supabase/schema.sql`

## Estructura de rutas

```
/                          → redirect a /grupos si auth, si no a /auth
/auth                      → login / registro
/perfil                    → setup perfil + intolerancias + preferencias globales
/grupos                    → lista de grupos del usuario
/grupos/nuevo              → crear grupo
/grupos/unirse             → unirse con código
/grupos/[id]               → dashboard del grupo
/grupos/[id]/preferencias  → cuestionario de preferencias para ese grupo
/grupos/[id]/menu          → opciones de menú + votación
/grupos/[id]/lista         → lista de la compra colaborativa
/grupos/[id]/ajustes       → settings del grupo (solo admins)
```

## Estructura de archivos

```
/app
  layout.tsx
  page.tsx                    → redirect
  /auth/page.tsx
  /perfil/page.tsx
  /grupos
    page.tsx
    /nuevo/page.tsx
    /unirse/page.tsx
    /[id]
      layout.tsx              → carga grupo, bottom nav interior
      page.tsx                → dashboard
      /preferencias/page.tsx
      /menu/page.tsx
      /lista/page.tsx
      /ajustes/page.tsx

/components
  /ui                         → primitivos: Button, Input, Badge, Card, Checkbox
  BottomNav.tsx
  GroupCard.tsx
  PreferenceForm.tsx
  MenuOption.tsx
  ShoppingList.tsx

/lib
  supabase.ts                 → cliente Supabase (browser)
  supabase-server.ts          → cliente Supabase (server)
  mercadona.ts                → wrapper API Mercadona
  gemini.ts                   → wrapper Gemini + prompt de generación de menú
  utils.ts

/types
  index.ts                    → todos los tipos

/supabase
  schema.sql                  → schema completo ejecutar en Supabase SQL editor
```

## Tipos principales

```ts
type DietaryRestriction = 'lactosa' | 'gluten' | 'vegano' | 'vegetariano' | 'frutos-secos' | 'huevo' | 'marisco'
type GroupType = 'viaje' | 'familia' | 'fiesta' | 'otro'
type MealType = 'desayuno' | 'comida' | 'cena'
type MemberRole = 'admin' | 'member'
type MenuStatus = 'borrador' | 'votando' | 'cerrado'

interface Profile {
  id: string
  user_id: string
  name: string
  avatar_url?: string
  restrictions: DietaryRestriction[]
  dislikes: string[]           // ingredientes que no le gustan
}

interface Group {
  id: string
  name: string
  type: GroupType
  budget_per_person: number    // EUR
  duration_days: number
  invite_code: string          // 6 chars uppercase
  created_by: string
}

interface GroupMember {
  group_id: string
  profile_id: string
  role: MemberRole
  preferences_done: boolean
}

interface GroupPreferences {
  id: string
  group_id: string
  profile_id: string
  // Desayuno
  breakfast_style: 'dulce' | 'salado' | 'ambos'
  breakfast_items: string[]    // ['bolleria', 'tostadas', 'fruta', ...]
  takes_coffee: boolean
  coffee_type?: string
  takes_juice: boolean
  // Bebidas (almuerzo/cena)
  drinks: DrinkPreference[]
}

interface DrinkPreference {
  type: string                 // 'cerveza', 'vino-blanco', 'vino-tinto', 'agua', 'refresco', ...
  daily_quantity: number
}

interface MenuOption {
  id: string
  menu_id: string
  day: number
  meal_type: MealType
  option_index: 1 | 2 | 3
  name: string
  description: string
  ingredients: { product_id?: string; name: string; quantity: string; estimated_price: number }[]
  total_cost: number
  votes: number
}

interface ShoppingItem {
  id: string
  list_id: string
  subcategory_id?: string
  name: string
  quantity?: string
  price?: number
  mercadona_product_id?: string
  added_by: string
  checked: boolean
  deleted: boolean
}
```

## Flujos clave

### Crear grupo
1. Nombre + tipo + presupuesto/persona + días
2. Se genera invite_code de 6 chars
3. Creator → admin automático

### Unirse
1. Introduce código → encuentra grupo
2. Se añade como member
3. Redirige a /grupos/[id]/preferencias si no ha rellenado

### Cuestionario de preferencias
- Desayuno: dulce/salado → opciones específicas → café → zumo
- Bebidas: tarjetas de cada tipo, el usuario selecciona cuántas/día
- Se aplican automáticamente las restricciones del perfil (si hay leche → sin lactosa)

### Generación de menú (admin)
1. Recoge todos los profiles + preferencias del grupo
2. Consulta productos Mercadona para tener precios reales
3. Envía prompt a Gemini Flash con: restricciones, preferencias, budget, días
4. Gemini devuelve JSON: 3 opciones por cada comida por día
5. Se guarda en DB, estado → 'votando'

### Votación
- Cada miembro vota 1 opción por comida por día
- Admin cierra votación → gana la más votada
- Estado → 'cerrado'

### Lista de la compra
- Se genera de los ingredientes del menú ganador
- Subcarpeta "Mercadona" por defecto con los items + precios
- Cualquiera puede: añadir items, tacharlos (checked)
- Solo admins: eliminar items definitivamente, crear subcarpetas

## API Mercadona (unofficial)

```
Base: https://tienda.mercadona.es/api
GET /categories/                          → árbol de categorías
GET /categories/{id}/                     → productos de una categoría
GET /search/?query={q}&lang=es&wh=vlc1   → búsqueda
```
Respuesta producto: { id, display_name, price_instructions: { unit_price } }

## Prompt de Gemini (generación de menú)

```
Eres un experto en nutrición y cocina española.
Genera un menú para {days} días para un grupo de {n} personas.

RESTRICCIONES DEL GRUPO:
{restrictions_list}

PREFERENCIAS:
{preferences_summary}

PRESUPUESTO: {budget}€ por persona en total ({budget/days}€/día/persona)

Para cada día genera exactamente 3 opciones para comida y 3 para cena.
Usa productos que se puedan comprar en Mercadona.

Responde SOLO con JSON válido:
{
  "days": [
    {
      "day": 1,
      "comida": [
        { "name": "...", "description": "...", "ingredients": [{"name":"...","quantity":"...","estimated_price":0.0}], "total_cost": 0.0 },
        ...
      ],
      "cena": [...]
    }
  ]
}
```

## Estado actual

- [x] CLAUDE.md escrito
- [x] Schema SQL escrito (supabase/schema.sql)
- [x] Tipos TypeScript (types/index.ts)
- [x] Lib: supabase, supabase-server, mercadona, gemini, utils
- [x] UI primitivos: Button, Input, Badge
- [x] BottomNav
- [x] Auth page (login + registro)
- [x] Perfil page (intolerancias + dislikes)
- [x] Grupos page (lista de grupos)
- [x] Grupos/nuevo page (crear grupo)
- [x] Grupos/unirse page (unirse con código)
- [x] Grupo dashboard (/grupos/[id])
- [x] Preferencias page (cuestionario 4 pasos)
- [x] Menu page (ver opciones + votar + abrir/cerrar votación)
- [x] Lista page (colaborativa, realtime, subcarpetas, permisos admin)
- [x] API route: POST /api/grupos/[id]/generar-menu (Gemini)

## Pendiente

- [ ] Página ajustes del grupo (gestión de admins, editar nombre/budget)
- [ ] Integrar precios Mercadona en lista de la compra (buscar producto → asignar precio)
- [ ] Poblar lista automáticamente desde menú cerrado
- [ ] Middleware de auth (redirigir a /auth si no hay sesión)
- [ ] Deploy en Vercel
