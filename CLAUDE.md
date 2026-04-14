# PlanEat — Planificador de menús grupales

## Qué es

App web mobile-first para planificar menús y listas de la compra en grupo (viajes, familia, fiestas).
Cada persona tiene perfil con intolerancias y preferencias. La IA genera menús ajustados al grupo y presupuesto. La lista de la compra es colaborativa con precios de Mercadona.

## Stack

- **Frontend:** Next.js 14 App Router + TypeScript + Tailwind CSS
- **Backend/DB/Auth:** Supabase (PostgreSQL + Auth + Realtime)
- **IA:** Google Gemini 2.5 Flash (genera menús en JSON)
- **Precios:** API unofficial Mercadona (tienda.mercadona.es/api/)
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
- Bottom nav en páginas interiores

## Base de datos — Schema completo

Ver: `supabase/schema.sql`

## Columnas importantes añadidas (migrations)

Si se recrea la BD desde cero usar `schema.sql`. Para BDs existentes aplicar:

```sql
-- Nivel de elaboración en grupos
alter table groups add column if not exists cooking_level text not null default 'normal'
  check (cooking_level in ('sencillo','normal','gourmet'));

-- Modo presupuesto
alter table groups add column if not exists budget_mode text not null default 'orientativo'
  check (budget_mode in ('orientativo','estricto'));

-- Slots saltados en menú (comidas/cenas omitidas ese día)
alter table menus add column if not exists skipped_slots jsonb default '[]';

-- Nuevos campos en preferencias
alter table group_preferences
  add column if not exists takes_milk boolean default false,
  add column if not exists milk_type text,
  add column if not exists juice_type text,
  add column if not exists fruit_types text[] default '{}',
  add column if not exists embutido_types text[] default '{}',
  add column if not exists aperitivo boolean default false,
  add column if not exists aperitivo_items text[] default '{}',
  add column if not exists snack_items text[] default '{}';

-- RLS: política para buscar grupo por código antes de unirse
create policy "Buscar grupo por código de invitación" on groups
  for select using (auth.uid() is not null);

-- RLS: miembro puede actualizar su propia fila (preferences_done)
create policy "Miembro actualiza su propia fila" on group_members
  for update using (
    profile_id = (select id from profiles where user_id = auth.uid() limit 1)
  )
  with check (
    profile_id = (select id from profiles where user_id = auth.uid() limit 1)
  );

-- RLS: funciones SECURITY DEFINER para evitar recursión infinita en group_members
create or replace function is_group_member(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from group_members
    where group_id = gid
    and profile_id = (select id from profiles where user_id = auth.uid() limit 1));
$$;

create or replace function is_group_admin(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from group_members
    where group_id = gid
    and profile_id = (select id from profiles where user_id = auth.uid() limit 1)
    and role = 'admin');
$$;

drop policy if exists "Ver miembros del mismo grupo" on group_members;
create policy "Ver miembros del mismo grupo" on group_members
  for select using (is_group_member(group_id));

drop policy if exists "Admin puede actualizar miembros" on group_members;
create policy "Admin puede actualizar miembros" on group_members
  for update using (is_group_admin(group_id));

drop policy if exists "Admin puede eliminar miembros" on group_members;
create policy "Admin puede eliminar miembros" on group_members
  for delete using (is_group_admin(group_id));
```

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

## Tipos principales

```ts
type DietaryRestriction = 'lactosa' | 'gluten' | 'vegano' | 'vegetariano' | 'frutos-secos' | 'huevo' | 'marisco'
type GroupType = 'viaje' | 'familia' | 'fiesta' | 'otro'
type CookingLevel = 'sencillo' | 'normal' | 'gourmet'
type BudgetMode = 'orientativo' | 'estricto'
type MealType = 'desayuno' | 'comida' | 'cena'
type MemberRole = 'admin' | 'member'
type MenuStatus = 'borrador' | 'votando' | 'cerrado'
type BreakfastStyle = 'dulce' | 'salado' | 'ambos'

interface Group {
  cooking_level: CookingLevel
  budget_mode: BudgetMode       // 'orientativo' | 'estricto'
  budget_per_person: number     // EUR, total del viaje
  duration_days: number
  invite_code: string           // 6 chars uppercase
}

interface GroupPreferences {
  breakfast_style: BreakfastStyle
  breakfast_items: string[]
  takes_coffee: boolean; coffee_type?: string
  takes_milk: boolean;   milk_type?: string
  takes_juice: boolean;  juice_type?: string
  fruit_types: string[]
  embutido_types: string[]
  drinks: DrinkPreference[]     // { type, daily_quantity }
  aperitivo: boolean
  aperitivo_items: string[]
  snack_items: string[]
}
```

## Flujos clave

### Crear grupo
1. Nombre + tipo + nivel de elaboración (sencillo/normal/gourmet) + modo presupuesto (orientativo/estricto) + presupuesto/persona + días
2. Se genera invite_code de 6 chars
3. Creator → admin automático

### Unirse
1. Introduce código → encuentra grupo (RLS permite SELECT a cualquier user autenticado)
2. Se añade como member
3. Redirige a /grupos/[id]/preferencias

### Cuestionario de preferencias (5 pasos)
1. Estilo desayuno (dulce/salado/ambos)
2. Items desayuno filtrados por estilo + café + leche + zumo + sub-selector fruta + sub-selector embutidos
3. Bebidas agrupadas: Sin alcohol / Cerveza y vino / Destilados (total viaje, botellas) / Mezcla (total viaje, litros)
4. Aperitivo (sí/no + items) + Snacks
5. Notas libres

### Generación de menú (admin)
1. Recoge profiles + preferencias del grupo
2. Envía prompt a Gemini 2.5 Flash con: restricciones, preferencias, cooking_level, budget, días
3. Prompt indica: NUNCA repetir platos, temperature 0.9 para variedad
4. Gemini devuelve JSON: 3 opciones por comida y cena por día
5. Se guarda en DB, estado → 'borrador'
6. Admin puede saltar slots (comida/cena de un día concreto)

### Votación
- Cada miembro vota 1 opción por slot (comida/cena por día)
- Se muestra conteo de votos en tiempo real; en menú cerrado se muestran los nombres
- Admin cierra votación → gana la más votada → estado → 'cerrado'

### Lista de la compra (POST /api/grupos/[id]/poblar-lista)
Genera automáticamente 5 secciones con precios Mercadona:
1. **Comidas principales** — ingredientes de las opciones ganadoras (precios de Gemini)
2. **Desayunos** — calculados por personas × días (precios Mercadona auto-buscados)
3. **Aperitivo y snacks** — unión de preferencias del grupo
4. **Bebidas comunes** — agua, cerveza, vino, sidra... × días
5. **Combinados** — destilados (botellas) + mezcla (litros), total del viaje

**Modo estricto:** si el total supera `budget_per_person × miembros`, se recorta por prioridad:
aperitivo → combinados → bebidas (dejando solo agua). Además, en aperitivo solo se incluyen
items que quiera al menos la mitad del grupo (mínimo 2 personas).

La lista muestra precio total y `~€X/persona` visible para todos los miembros.

## RLS — Problemas conocidos y soluciones

- **Recursión infinita en group_members**: políticas de UPDATE/DELETE/SELECT que hacen sub-SELECT sobre la misma tabla. Solución: funciones `SECURITY DEFINER` (`is_group_member`, `is_group_admin`).
- **Buscar grupo antes de unirse**: la política "Ver grupos donde soy miembro" bloqueaba el SELECT por invite_code. Solución: política extra que permite SELECT a cualquier usuario autenticado.
- **Miembro no puede marcar preferences_done**: solo existía política de UPDATE para admins. Solución: política adicional que permite a cada miembro actualizar su propia fila.

## Gemini — Configuración crítica

- Modelo: `gemini-2.5-flash` (único disponible con esta API key)
- **SIEMPRE usar `thinkingConfig: { thinkingBudget: 0 }`** — sin esto el modelo piensa durante 30-60s y da timeout
- Endpoint: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`
- Modelos que NO existen con esta key: `gemini-2.0-flash`, `gemini-1.5-flash`, `gemini-1.5-flash-8b`
- `thinkingBudget: 0` va dentro de `generationConfig`, no en el nivel raíz

## Lista de la compra — Adaptaciones por restricciones

- **Celíacos**: pan, bollería, tostadas, tortitas, galletas, cereales, granola → versión sin gluten automática
- **Cerveza/Radler**: si hay celíacos, se separa en cantidad normal + cantidad sin gluten
- **Lactosa**: leche normal vs leche sin lactosa separadas
- Aperitivos/snacks: agrupados por nombre (Map), cantidad muestra `X pers. · Y días`
- Precios: una sola llamada a Gemini con todos los items juntos (no paralelo, no secuencial múltiple)

## Deploy

- Plataforma: Vercel (hobby plan)
- `export const maxDuration = 60` en cada route de API (Next.js App Router)
- `vercel.json` con `functions["app/api/**"].maxDuration = 60`
- Variables de entorno en Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`
- Supabase Auth: desactivar "Confirm email" y "Secure email change" para registro sin verificación

## Estado actual

- [x] Schema SQL completo (supabase/schema.sql)
- [x] Tipos TypeScript (types/index.ts)
- [x] Auth page (sin confirmación de email)
- [x] Perfil page
- [x] Grupos / nuevo / unirse pages (tipo 'amigos' para universitarios)
- [x] Grupo dashboard con estado de preferencias por miembro
- [x] Preferencias page (5 pasos, grupos de bebidas, sub-selectores)
- [x] Menu page (ver opciones + votar + saltar slots + ver quién votó qué)
- [x] Lista page (colaborativa, realtime, subcarpetas, precio/persona)
- [x] Ajustes page (admins, cooking level, budget mode)
- [x] API: POST /api/grupos/[id]/generar-menu (Gemini 2.5 Flash, sin thinking)
- [x] API: POST /api/grupos/[id]/poblar-lista (precios en una sola llamada Gemini)
- [x] API: GET /api/mercadona/buscar
- [x] Deploy en Vercel (hobby plan)

## Pendiente

- [ ] Precios de desayunos/snacks (Gemini a veces no devuelve precios válidos)
