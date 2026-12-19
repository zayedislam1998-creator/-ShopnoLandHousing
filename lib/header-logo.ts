export const logoFields = [
  { key: 'desktop', label: 'Desktop logo height', min: 48, max: 112 },
  { key: 'mobile', label: 'Mobile logo height', min: 32, max: 68 },
  { key: 'padding', label: 'Space around logo', min: 0, max: 10 },
  { key: 'overhang', label: 'Extend below desktop header', min: 0, max: 24 },
] as const

export type HeaderLogo = Record<typeof logoFields[number]['key'], number>
export const defaultHeaderLogo: HeaderLogo = { desktop: 86, mobile: 54, padding: 2, overhang: 8 }
export const headerLogoKey = { pageSlug: 'global', gadgetKey: 'header-logo' }

export function normalizeHeaderLogo(input: unknown): HeaderLogo {
  const result = { ...defaultHeaderLogo }
  if (!input || typeof input !== 'object') return result
  for (const { key, min, max } of logoFields) {
    const value = (input as Record<string, unknown>)[key]
    if (typeof value === 'number' && Number.isFinite(value)) {
      result[key] = Math.max(min, Math.min(max, Math.round(value)))
    }
  }
  return result
}
