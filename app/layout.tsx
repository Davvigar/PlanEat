import type { Metadata, Viewport } from 'next'
import './globals.css'
import BottomNav from '@/components/BottomNav'

export const metadata: Metadata = {
  title: 'Menú Mercadona',
  description: 'Planifica tu semana con productos Mercadona',
  manifest: '/manifest.json',
}

export const viewport: Viewport = {
  themeColor: '#00703C',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="bg-bg">
        <div className="mx-auto max-w-mobile min-h-screen bg-bg">
          <main className="pb-16">{children}</main>
          <BottomNav />
        </div>
      </body>
    </html>
  )
}
