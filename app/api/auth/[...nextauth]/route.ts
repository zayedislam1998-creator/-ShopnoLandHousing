import NextAuth from 'next-auth'
import type { NextRequest } from 'next/server'
import { getAuthOptions } from './options'

type RouteContext = { params: Promise<{ nextauth: string[] }> }

async function handler(req: NextRequest, context: RouteContext) {
  return NextAuth(req, context, await getAuthOptions())
}

export { handler as GET, handler as POST }
