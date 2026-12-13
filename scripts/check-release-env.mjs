const { DATABASE_URL, NEXTAUTH_URL, NEXTAUTH_SECRET, RESEND_API_KEY, PASSWORD_RESET_FROM } = process.env
if (!DATABASE_URL || !['postgresql:', 'postgres:'].includes(new URL(DATABASE_URL).protocol)) {
  throw new Error('Inject the PostgreSQL DATABASE_URL into the release process environment.')
}
if (!NEXTAUTH_URL || new URL(NEXTAUTH_URL).protocol !== 'https:') throw new Error('NEXTAUTH_URL must use HTTPS.')
if (!NEXTAUTH_SECRET || NEXTAUTH_SECRET.length < 32 || NEXTAUTH_SECRET.startsWith('REPLACE_')) {
  throw new Error('Set a stable random NEXTAUTH_SECRET with at least 32 characters.')
}
if (!RESEND_API_KEY || !PASSWORD_RESET_FROM) throw new Error('Configure RESEND_API_KEY and PASSWORD_RESET_FROM for staff recovery.')
