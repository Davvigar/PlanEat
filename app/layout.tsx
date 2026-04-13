import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'PlanEat',
  description: 'Planifica menús en grupo con presupuesto y preferencias de todos',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="bg-bg">
        <div className="mx-auto max-w-mobile min-h-screen bg-bg">
          {children}
        </div>
      </body>
    </html>
  )
}
