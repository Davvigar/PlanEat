'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { getGroupTypeLabel } from '@/lib/utils'
import type { GroupType, CookingLevel, BudgetMode } from '@/types'

const GROUP_TYPES: { value: GroupType; label: string }[] = [
  { value: 'viaje', label: 'Viaje' },
  { value: 'familia', label: 'Familia' },
  { value: 'fiesta', label: 'Fiesta' },
  { value: 'otro', label: 'Otro' },
]

type Member = {
  id: string
  profile_id: string
  role: string
  profiles: { name: string }
}

export default function AjustesPage({ params }: { params: { id: string } }) {
  const { id } = params
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profileId, setProfileId] = useState<string | null>(null)
  const [inviteCode, setInviteCode] = useState('')
  const [copied, setCopied] = useState(false)
  const [members, setMembers] = useState<Member[]>([])

  // Formulario
  const [name, setName] = useState('')
  const [type, setType] = useState<GroupType>('viaje')
  const [cookingLevel, setCookingLevel] = useState<CookingLevel>('normal')
  const [budgetMode, setBudgetMode] = useState<BudgetMode>('orientativo')
  const [budget, setBudget] = useState('')
  const [days, setDays] = useState('')

  useEffect(() => { loadData() }, [id])

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth'); return }

    const { data: profile } = await supabase.from('profiles').select('id').eq('user_id', user.id).single()
    if (!profile) return
    setProfileId(profile.id)

    const { data: membership } = await supabase
      .from('group_members').select('role').eq('group_id', id).eq('profile_id', profile.id).single()
    if (membership?.role !== 'admin') { router.push(`/grupos/${id}`); return }

    const { data: group } = await supabase.from('groups').select('*').eq('id', id).single()
    if (!group) { router.push('/grupos'); return }

    setName(group.name)
    setType(group.type)
    setCookingLevel(group.cooking_level ?? 'normal')
    setBudgetMode(group.budget_mode ?? 'orientativo')
    setBudget(String(group.budget_per_person))
    setDays(String(group.duration_days))
    setInviteCode(group.invite_code)

    const { data: mems } = await supabase
      .from('group_members')
      .select('id, profile_id, role, profiles(name)')
      .eq('group_id', id)
    setMembers((mems as unknown as Member[]) ?? [])
    setLoading(false)
  }

  async function handleSave() {
    if (!name.trim()) return
    setSaving(true)
    await supabase.from('groups').update({
      name: name.trim(),
      type,
      cooking_level: cookingLevel,
      budget_mode: budgetMode,
      budget_per_person: parseFloat(budget) || 0,
      duration_days: parseInt(days) || 1,
    }).eq('id', id)
    setSaving(false)
    router.push(`/grupos/${id}`)
  }

  async function toggleRole(member: Member) {
    if (member.profile_id === profileId) return // No puede quitarse a sí mismo
    const newRole = member.role === 'admin' ? 'member' : 'admin'
    await supabase.from('group_members').update({ role: newRole }).eq('id', member.id)
    setMembers(prev => prev.map(m => m.id === member.id ? { ...m, role: newRole } : m))
  }

  async function removeMember(member: Member) {
    if (member.profile_id === profileId) return
    if (!confirm(`¿Eliminar a ${member.profiles?.name} del grupo?`)) return
    await supabase.from('group_members').delete().eq('id', member.id)
    setMembers(prev => prev.filter(m => m.id !== member.id))
  }

  function copyCode() {
    navigator.clipboard.writeText(inviteCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) return <div className="px-4 pt-8 text-sm text-secondary">Cargando...</div>

  return (
    <div className="pb-10">
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <button
          onClick={() => router.push(`/grupos/${id}`)}
          className="text-xs text-secondary hover:text-primary block mb-3"
        >
          Atrás
        </button>
        <h1 className="text-xl font-semibold text-primary">Ajustes del grupo</h1>
      </header>

      {/* Código de invitación */}
      <div className="px-4 py-5 border-b border-border">
        <p className="text-xs font-semibold text-secondary uppercase tracking-wider mb-3">Código de invitación</p>
        <div className="flex items-center gap-3">
          <span className="font-mono text-2xl font-bold text-primary tracking-widest">{inviteCode}</span>
          <button
            onClick={copyCode}
            className="text-xs border border-border px-3 py-1.5 text-secondary hover:border-primary hover:text-primary transition-colors"
          >
            {copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>
        <p className="text-xs text-secondary mt-2">Comparte este código para que otros se unan al grupo</p>
      </div>

      {/* Editar info */}
      <div className="px-4 py-5 border-b border-border flex flex-col gap-4">
        <p className="text-xs font-semibold text-secondary uppercase tracking-wider">Información</p>

        <Input
          label="Nombre del grupo"
          value={name}
          onChange={e => setName(e.target.value)}
        />

        <div>
          <p className="text-xs text-secondary mb-2">Tipo</p>
          <div className="flex gap-2 flex-wrap">
            {GROUP_TYPES.map(t => (
              <button
                key={t.value}
                onClick={() => setType(t.value)}
                className={[
                  'px-3 py-1.5 border text-sm transition-colors',
                  type === t.value
                    ? 'border-accent text-accent bg-accent/5'
                    : 'border-border text-primary hover:border-primary',
                ].join(' ')}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs text-secondary mb-2">Nivel de elaboración</p>
          <div className="flex gap-2 flex-wrap">
            {(['sencillo', 'normal', 'gourmet'] as const).map(lvl => (
              <button
                key={lvl}
                onClick={() => setCookingLevel(lvl)}
                className={[
                  'px-3 py-1.5 border text-sm transition-colors capitalize',
                  cookingLevel === lvl
                    ? 'border-accent text-accent bg-accent/5'
                    : 'border-border text-primary hover:border-primary',
                ].join(' ')}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs text-secondary mb-2">Presupuesto</p>
          <div className="flex gap-2">
            {([
              { value: 'orientativo', label: 'Orientativo', desc: 'Referencia flexible' },
              { value: 'estricto', label: 'Estricto', desc: 'No se supera' },
            ] as { value: BudgetMode; label: string; desc: string }[]).map(bm => (
              <button
                key={bm.value}
                onClick={() => setBudgetMode(bm.value)}
                className={[
                  'flex-1 py-2.5 px-3 border text-left transition-colors',
                  budgetMode === bm.value ? 'border-accent bg-accent/5' : 'border-border hover:border-primary',
                ].join(' ')}
              >
                <p className={`text-sm font-medium ${budgetMode === bm.value ? 'text-accent' : 'text-primary'}`}>{bm.label}</p>
                <p className="text-xs text-secondary mt-0.5">{bm.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <Input
            label="Presupuesto/persona (€)"
            type="number"
            min="0"
            step="0.5"
            value={budget}
            onChange={e => setBudget(e.target.value)}
          />
          <Input
            label="Días"
            type="number"
            min="1"
            max="30"
            value={days}
            onChange={e => setDays(e.target.value)}
          />
        </div>

        <Button onClick={handleSave} loading={saving} size="lg">
          Guardar cambios
        </Button>
      </div>

      {/* Miembros */}
      <div className="px-4 py-5">
        <p className="text-xs font-semibold text-secondary uppercase tracking-wider mb-3">
          Miembros ({members.length})
        </p>
        <div className="flex flex-col divide-y divide-border">
          {members.map(member => {
            const isMe = member.profile_id === profileId
            return (
              <div key={member.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm text-primary">
                    {member.profiles?.name}
                    {isMe && <span className="text-xs text-secondary ml-1.5">(tú)</span>}
                  </p>
                  <p className="text-xs text-secondary mt-0.5">
                    {member.role === 'admin' ? 'Admin' : 'Miembro'}
                  </p>
                </div>
                {!isMe && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleRole(member)}
                      className="text-xs border border-border px-2.5 py-1 text-secondary hover:border-primary hover:text-primary transition-colors"
                    >
                      {member.role === 'admin' ? 'Quitar admin' : 'Hacer admin'}
                    </button>
                    <button
                      onClick={() => removeMember(member)}
                      className="text-xs border border-border px-2.5 py-1 text-secondary hover:border-red-500 hover:text-red-500 transition-colors"
                    >
                      Expulsar
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
