import { NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { getUsage } from '@/lib/server/ai-rate-limit'

export async function GET() {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(await getUsage(userId), { headers: { 'Cache-Control': 'private, no-store' } })
}
