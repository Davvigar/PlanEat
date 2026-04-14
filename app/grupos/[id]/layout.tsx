import BottomNav from '@/components/BottomNav'

export default async function GroupLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return (
    <div className="pb-20">
      {children}
      <BottomNav groupId={id} />
    </div>
  )
}
