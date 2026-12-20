import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // getClaims() verifies the session locally with the project's public ES256
  // key (cached), so most page loads no longer call Supabase Auth at all. It
  // still refreshes an expired session and writes the new cookies.
  const { data: claimsData } = await supabase.auth.getClaims()
  const user = claimsData?.claims?.sub ? claimsData.claims : null

  const { pathname } = request.nextUrl
  if (!user && (pathname.startsWith('/dashboard') || pathname.startsWith('/tracker') || pathname.startsWith('/practice') || pathname.startsWith('/sessions') || pathname.startsWith('/mentor'))) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = ''
    url.searchParams.set('next', pathname)
    return NextResponse.redirect(url)
  }

  // Already signed in: auth pages should bounce to the destination, not show
  // the form again. Skip when showing an error (e.g. a failed OAuth attempt).
  if (user && (pathname === '/login' || pathname === '/signup') && !request.nextUrl.searchParams.get('error')) {
    const next = request.nextUrl.searchParams.get('next')
    const url = request.nextUrl.clone()
    url.pathname = next && next.startsWith('/') ? next : '/tracker'
    url.search = ''
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/dashboard/:path*', '/tracker/:path*', '/practice/:path*', '/sessions/:path*', '/mentor/:path*', '/login', '/signup'],
}
