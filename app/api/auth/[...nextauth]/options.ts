import { createHmac } from 'node:crypto'
import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

function resolveAuthSecret(): string | undefined {
  const explicit = process.env.NEXTAUTH_SECRET?.trim()
  if (explicit) return explicit
  if (process.env.NODE_ENV !== 'production') return 'shopnoland-local-dev-secret'
  const dbUrl = process.env.DATABASE_URL?.trim()
  if (!dbUrl) return undefined
  try {
    const parsed = new URL(dbUrl)
    if (!parsed.password) return undefined
    // Allows production deploys with only DATABASE_URL configured without embedding a static secret in source.
    return createHmac('sha256', 'shopnoland-nextauth-session-v1').update(dbUrl).digest('hex')
  } catch {
    return undefined
  }
}

export const options: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: {
          label: 'Email',
          type: 'email',
          placeholder: 'admin@shopnolandhousing.com',
        },
        password: {
          label: 'Password',
          type: 'password',
        },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase()
        const password = credentials?.password

        if (!email || !password) {
          throw new Error('Email and password are required')
        }

        const user = await prisma.user.findUnique({
          where: { email },
        })

        if (!user || !user.isActive) {
          throw new Error('Invalid email or password')
        }

        const isValid = await bcrypt.compare(password, user.passwordHash)
        if (!isValid) {
          throw new Error('Invalid email or password')
        }

        return {
          id: user.id,
          email: user.email,
          name: `${user.firstName} ${user.lastName}`.trim(),
          role: user.role,
          passwordResetVersion: user.passwordResetAt?.getTime() ?? 0,
        }
      },
    }),
  ],
  secret: resolveAuthSecret(),
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60,
  },
  pages: {
    signIn: '/account/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        const account = user as typeof user & { role?: string; passwordResetVersion?: number }
        token.role = account.role ?? 'CUSTOMER'
        token.passwordResetVersion = account.passwordResetVersion ?? 0
      } else if (typeof token.id === 'string') {
        const current = await prisma.user.findUnique({
          where: { id: token.id },
          select: { passwordResetAt: true, isActive: true, role: true },
        })
        if (!current?.isActive || (current.passwordResetAt?.getTime() ?? 0) !== (token.passwordResetVersion ?? 0)) {
          return {}
        }
        token.role = current.role
      }
      return token
    },
    async session({ session, token }) {
      if (typeof token.id !== 'string') return { expires: session.expires }
      if (session.user) {
        ;(session.user as { id?: string; role?: string }).id = token.id as string
        ;(session.user as { id?: string; role?: string }).role = token.role as string
      }
      return session
    },
  },
}
