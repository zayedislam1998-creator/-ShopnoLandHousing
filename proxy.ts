import { NextRequest, NextResponse } from 'next/server'
import { REFERRAL_COOKIE_NAME } from '@/lib/referral-cookie'

export function proxy(request: NextRequest) {
  const refParam = request.nextUrl.searchParams.get('ref')?.trim()
  const headers = new Headers(request.headers)
  headers.delete('x-panel-path')
  if (request.nextUrl.pathname.startsWith('/admin/')) {
    headers.set('x-panel-path', request.nextUrl.pathname + request.nextUrl.search)
  }
  const response = NextResponse.next({ request: { headers } })

  if (refParam && /^[A-Za-z0-9_-]{3,32}$/.test(refParam)) {
    response.cookies.set(REFERRAL_COOKIE_NAME, refParam.toUpperCase(), {
      path: '/',
      maxAge: 60 * 60 * 24 * 30, // 30 days attribution window
      sameSite: 'lax',
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
    })
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|assets/|uploads/).*)'],
}
