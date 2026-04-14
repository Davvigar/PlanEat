'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const globalTabs = [
  { href: '/grupos', label: 'Grupos' },
  { href: '/perfil', label: 'Perfil' },
]

function getGroupTabs(groupId: string) {
  return [
    { href: `/grupos/${groupId}`, label: 'Inicio' },
    { href: `/grupos/${groupId}/menu`, label: 'Menú' },
    { href: `/grupos/${groupId}/lista`, label: 'Lista' },
    { href: `/grupos/${groupId}/ajustes`, label: 'Ajustes' },
  ]
}

export default function BottomNav({ groupId }: { groupId?: string }) {
  const pathname = usePathname()

  const tabs = groupId ? getGroupTabs(groupId) : globalTabs

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-surface border-t border-border">
      <div className="mx-auto max-w-mobile flex">
        {tabs.map((tab) => {
          // Exact match para evitar que /grupos/[id] active /grupos/[id]/menu etc.
          const active = groupId
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(tab.href + '/')
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={[
                'flex-1 py-3.5 text-center text-xs font-medium tracking-wide transition-colors',
                active ? 'text-accent border-t-2 border-accent -mt-px' : 'text-secondary hover:text-primary',
              ].join(' ')}
            >
              {tab.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
