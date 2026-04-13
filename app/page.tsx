import WeekGrid from '@/components/WeekGrid'

export default function HomePage() {
  return (
    <div>
      <header className="px-4 pt-8 pb-4 border-b border-border">
        <h1 className="text-xl font-semibold text-primary">Esta semana</h1>
        <p className="text-sm text-secondary mt-0.5">Productos Mercadona</p>
      </header>
      <WeekGrid />
    </div>
  )
}
