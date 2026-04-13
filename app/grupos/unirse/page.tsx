'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function UnirseGrupoPage() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = code.trim().toUpperCase()
    if (trimmed.length !== 6) { setError('El código tiene 6 caracteres'); return }

    setLoading(true)
    setError('')
    const supabase = createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth'); return }

    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (!profile) { setError('No se encontró tu perfil'); setLoading(false); return }

    const { data: group } = await supabase
      .from('groups')
      .select('id, name')
      .eq('invite_code', trimmed)
      .single()

    if (!group) {
      setError('Código incorrecto. Comprueba que está bien escrito.')
      setLoading(false)
      return
    }

    // Comprobar si ya es miembro
    const { data: existing } = await supabase
      .from('group_members')
      .select('id')
      .eq('group_id', group.id)
      .eq('profile_id', profile.id)
      .single()

    if (existing) {
      router.push(`/grupos/${group.id}`)
      return
    }

    const { error: joinError } = await supabase.from('group_members').insert({
      group_id: group.id,
      profile_id: profile.id,
      role: 'member',
    })

    if (joinError) {
      setError('Error al unirte al grupo')
      setLoading(false)
      return
    }

    router.push(`/grupos/${group.id}/preferencias`)
  }

  return (
    <div>
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <button onClick={() => router.back()} className="text-xs text-secondary hover:text-primary transition-colors block mb-3">
          Atrás
        </button>
        <h1 className="text-xl font-semibold text-primary">Unirse a un grupo</h1>
        <p className="text-sm text-secondary mt-0.5">Introduce el código que te han compartido</p>
      </header>

      <form onSubmit={handleJoin} className="px-4 py-5 flex flex-col gap-4">
        <Input
          label="Código del grupo"
          placeholder="ej: AB3K7M"
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          maxLength={6}
          className="text-center text-xl tracking-widest font-mono uppercase"
          required
        />
        {error && <p className="text-xs text-red-500">{error}</p>}
        <Button type="submit" size="lg" loading={loading}>
          Unirme
        </Button>
      </form>
    </div>
  )
}
