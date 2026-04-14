import { NextRequest, NextResponse } from 'next/server'
import { searchMercadona } from '@/lib/mercadona'

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')
  if (!q || q.trim().length < 2) {
    return NextResponse.json([])
  }

  const results = await searchMercadona(q.trim())
  return NextResponse.json(results.slice(0, 8))
}
