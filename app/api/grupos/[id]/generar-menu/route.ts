import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { generateMenu } from '@/lib/gemini'

export const maxDuration = 60

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

  // Cargar datos del grupo
  const { data: group } = await supabase.from('groups').select('*').eq('id', id).single()
  if (!group) return NextResponse.json({ error: 'Group not found' }, { status: 404 })

  // Cargar perfiles + preferencias de los miembros
  const { data: members } = await supabase
    .from('group_members').select('profile_id, profiles(*)').eq('group_id', id)

  const { data: prefs } = await supabase
    .from('group_preferences').select('*').eq('group_id', id)

  const profiles = members?.map((m: any) => m.profiles).filter(Boolean) ?? []
  const preferences = prefs ?? []
  const memberCount = Math.max(1, members?.length ?? profiles.length)

  try {
    const days = await generateMenu({
      days: group.duration_days,
      budgetPerPerson: group.budget_per_person,
      memberCount,
      profiles,
      preferences,
      cookingLevel: group.cooking_level ?? 'normal',
      groupType: group.type,
    })

    // Crear o actualizar el menu
    const { data: existingMenu } = await supabase.from('menus').select('id').eq('group_id', id).single()

    let menuId: string
    if (existingMenu) {
      menuId = existingMenu.id
      await supabase.from('menu_options').delete().eq('menu_id', menuId)
      await supabase.from('menus').update({ status: 'borrador', generated_at: new Date().toISOString() }).eq('id', menuId)
    } else {
      const { data: newMenu } = await supabase.from('menus').insert({
        group_id: id,
        status: 'borrador',
        generated_at: new Date().toISOString(),
      }).select().single()
      menuId = newMenu.id
    }

    // Insertar opciones
    const toInsert = days.flatMap(d =>
      (['comida', 'cena'] as const).flatMap(mealType => {
        const mealOptions = mealType === 'comida' ? d.comida : d.cena
        return mealOptions.map((opt, i) => ({
          menu_id: menuId,
          day: d.day,
          meal_type: mealType,
          option_index: (i + 1) as 1 | 2 | 3,
          name: opt.name,
          description: opt.description,
          ingredients: opt.ingredients,
          total_cost: opt.total_cost,
        }))
      })
    )

    await supabase.from('menu_options').insert(toInsert)

    return NextResponse.json({ ok: true, menuId })
  } catch (e: any) {
    console.error('Error generating menu:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
