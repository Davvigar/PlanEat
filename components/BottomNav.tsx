'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const tabs = [
  { href: '/', label: 'Semana' },
  { href: '/recetas', label: 'Recetas' },
  { href: '/lista', label: 'Lista' },
  { href: '/buscar', label: 'Buscar' },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-surface border-t border-border">
      <div className="mx-auto max-w-mobile flex">
        {tabs.map((tab) => {
          const active =
            pathname === tab.href ||
            (tab.href !== '/' && pathname.startsWith(tab.href))
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={[
                'flex-1 py-3.5 text-center text-xs font-medium tracking-wide transition-colors',
                active
                  ? 'text-accent border-t-2 border-accent -mt-px'
                  : 'text-secondary hover:text-primary',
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
