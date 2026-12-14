import { Prisma } from '@prisma/client'
import { NextResponse } from 'next/server'

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export async function parseJsonObject(
  request: Request,
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; response: NextResponse }> {
  let parsed: unknown
  try {
    parsed = await request.json()
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 }),
    }
  }
  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Expected a JSON object.' }, { status: 400 }),
    }
  }
  return { ok: true, data: parsed }
}

export function parseFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    const n = Number(trimmed)
    return Number.isFinite(n) ? n : null
  }
  return null
}

export function parsePositiveInt(value: unknown, min = 0, max = 1_000_000_000): number | null {
  const n = parseFiniteNumber(value)
  if (n === null || !Number.isInteger(n) || n < min || n > max) return null
  return n
}

export function prismaErrorResponse(
  error: unknown,
  fallbackMessage: string,
  notFoundMessage = 'Record not found.',
  conflictMessage = 'Record already exists or conflicts with an existing entry.',
): NextResponse | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return null
  if (error.code === 'P2025') {
    return NextResponse.json({ error: notFoundMessage }, { status: 404 })
  }
  if (error.code === 'P2002') {
    return NextResponse.json({ error: conflictMessage }, { status: 409 })
  }
  if (error.code === 'P2003') {
    return NextResponse.json({ error: 'Referenced record does not exist.' }, { status: 400 })
  }
  if (error.code === 'P2000') {
    return NextResponse.json({ error: 'Input value is too long.' }, { status: 400 })
  }
  console.error(fallbackMessage, error.code)
  return NextResponse.json({ error: fallbackMessage }, { status: 500 })
}
