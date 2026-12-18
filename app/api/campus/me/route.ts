import { NextResponse } from 'next/server'
import { campusUser } from '@/lib/campus/server'

export async function GET() {
  const { user, allowed } = await campusUser()
  return NextResponse.json({
    signedIn: !!user,
    email: user?.email ?? null,
    allowed,
    hunter: !!process.env.HUNTER_API_KEY,
  })
}
