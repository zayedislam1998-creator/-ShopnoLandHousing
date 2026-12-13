import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'

export default defineConfig([
  ...nextVitals,
  globalIgnores(['public/**', '.next/**']),
  { rules: { 'react/no-unescaped-entities': 'off', '@next/next/no-img-element': 'off' } },
])
