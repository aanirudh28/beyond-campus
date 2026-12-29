import { NextResponse } from 'next/server'
import { denyUnlessAdmin } from '@/lib/adminAuth'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: Request) {
  try {
    const { password } = await req.json()
    const denied = denyUnlessAdmin(password)
    if (denied) return denied

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('joined_at', { ascending: false })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ data })
  } catch (error) {
    console.error('Admin students error:', error)
    return NextResponse.json({ error: 'Failed to fetch students' }, { status: 500 })
  }
}
