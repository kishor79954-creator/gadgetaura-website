import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { isAdminEmail } from '@/lib/constants'

// Absolute Admin Protection Regex
const ADMIN_PATHS = /^\/admin(\/.*)?$/

export async function middleware(req: NextRequest) {
  const response = NextResponse.next({
    request: {
      headers: req.headers,
    },
  })

  // Create SSR client
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options: any }[]) {
          cookiesToSet.forEach(({ name, value, options }) => {
            req.cookies.set(name, value)
            response.cookies.set({ name, value, ...options })
          })
        },
      },
    }
  )

  // Refresh user session if expired
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const path = req.nextUrl.pathname

  // 1. ADMIN ROUTE PROTECTION
  if (ADMIN_PATHS.test(path)) {
    if (!user) {
      const redirectUrl = req.nextUrl.clone()
      redirectUrl.pathname = '/auth'
      redirectUrl.searchParams.set('redirectedFrom', path)
      return NextResponse.redirect(redirectUrl)
    }

    if (!isAdminEmail(user.email)) {
      const redirectUrl = req.nextUrl.clone()
      redirectUrl.pathname = '/'
      return NextResponse.redirect(redirectUrl)
    }
  }

  // 2. Visitor Tracking (skip prefetches and tolerate transient DB failures)
  const isPrefetch =
    req.headers.get('purpose') === 'prefetch' ||
    req.headers.has('next-router-prefetch')

  const visitorCookieName = 'gadgetaura_visitor_id'
  if (!isPrefetch && !req.cookies.has(visitorCookieName)) {
    const visitorId = crypto.randomUUID()

    response.cookies.set(visitorCookieName, visitorId, {
      path: '/',
      maxAge: 60 * 60 * 24 * 30, // 30 Days
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    })

    try {
      await supabase.from('visitors').insert({
        id: visitorId,
        path: req.nextUrl.pathname,
        user_agent: req.headers.get('user-agent') || 'Anonymous',
      })
    } catch {
      // Never block storefront navigation if visitor analytics fails
    }
  }

  return response
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
