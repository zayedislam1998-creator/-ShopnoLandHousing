const { DATABASE_URL } = process.env
if (!DATABASE_URL || !['postgresql:', 'postgres:'].includes(new URL(DATABASE_URL).protocol)) {
  throw new Error('Inject the PostgreSQL DATABASE_URL into the release process environment.')
}
