import { groups, isGroup } from './operations/catalog'

type Query = Record<string, string | string[] | undefined>

export function returnPath(query: Query, originHint?: string) {
  const value = query.redirectTo ?? query.callbackUrl
  if (typeof value !== 'string' || !value || value.length > 1024 || /[\\\s\x00-\x1f]/.test(value)) return ''
  try {
    const origin = new URL(originHint || process.env.NEXTAUTH_URL || 'http://localhost:3000')
    const url = new URL(value, origin)
    if ((!value.startsWith('/') && !value.startsWith(origin.origin + '/')) ||
        value.startsWith('//') || url.origin !== origin.origin || url.username || url.password) return ''
    const path = url.pathname
    if (path === '/account') {
      const tab = url.searchParams.get('tab')
      return tab && ['overview', 'listings', 'favorites', 'inquiries', 'notifications', 'referrals', 'profile', 'files'].includes(tab)
        ? '/account?tab=' + tab : '/account'
    }
    if (/^\/properties(?:\/[\w-]+)?$/.test(path)) return path + url.search
    if (/^\/admin(?:\/[\w-]+)*$/.test(path) && !path.startsWith('/admin/auth')) {
      const params = new URLSearchParams()
      const group = path.match(/^\/admin\/operations\/([\w-]+)$/)?.[1]
      const tab = url.searchParams.get('tab')
      if (group && isGroup(group) && tab && Object.hasOwn(groups[group].tabs, tab)) params.set('tab', tab)
      for (const key of ['id', 'edit', 'page', 'status', 'pending', 'q']) {
        const v = url.searchParams.get(key)
        if (v && (key === 'q' ? v.length <= 120 : /^[\w-]{1,100}$/.test(v))) params.set(key, v)
      }
      return path + (params.size ? '?' + params : '')
    }
  } catch {
    return ''
  }
  return ''
}

export function authLink(page: 'login' | 'register', path: string) {
  return '/account/' + page + (path ? '?redirectTo=' + encodeURIComponent(path) : '')
}

// A return path is a navigation hint only. Protected pages still check permissions.
export function destinationFor(role: string, path: string, allowed: readonly string[] = []) {
  if (role === 'ADMIN' || role === 'AGENT') {
    const group = path.match(/^\/admin\/operations\/([\w-]+)(?:\?|$)/)?.[1]
    if (role === 'AGENT' && group && group !== 'configuration' && allowed.includes(group)) return path
    const staffPage = /^\/admin\/(?:dashboards|messages|property|customers|agents|post|reviews|media|menus|settings|gadgets)(?:[/?]|$)/.test(path)
    return path.startsWith('/admin/') && (role === 'ADMIN' || staffPage) ? path : '/admin/dashboards/analytics'
  }
  if (role === 'CUSTOMER' || role === 'VENDOR') {
    return path.startsWith('/account') || path.startsWith('/properties') ? path : '/account'
  }
  return null
}
