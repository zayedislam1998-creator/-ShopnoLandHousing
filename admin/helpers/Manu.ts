import { MENU_ITEMS } from '@admin/assets/data/menu-items'
import type { MenuItemType } from '@admin/types/menu'

export function getMenuItems(role: string, allowed: readonly string[]): MenuItemType[] {
  if (role === 'ADMIN') return MENU_ITEMS
  const visible = (item: MenuItemType) => {
    const group = item.url?.match(/^\/admin\/operations\/([\w-]+)/)?.[1]
    return group ? group !== 'configuration' && allowed.includes(group) : !item.adminOnly
  }
  return MENU_ITEMS.flatMap(parent => {
    if (!parent.children) return visible(parent) ? [parent] : []
    const children = parent.children.filter(child =>
      (!parent.adminOnly || child.url?.startsWith('/admin/operations/')) && visible(child))
    return children.length ? [{ ...parent, children }] : []
  })
}

export const findAllParent = (menuItems: MenuItemType[], menuItem: MenuItemType): string[] => {
  let parents: string[] = []
  const parent = findMenuItem(menuItems, menuItem.parentKey)
  if (parent) {
    parents.push(parent.key)
    if (parent.parentKey) {
      parents = [...parents, ...findAllParent(menuItems, parent)]
    }
  }
  return parents
}

export function getMenuItemFromURL(items: MenuItemType[], route: string): MenuItemType | undefined {
  for (const item of items) {
    if (item.url === route || (item.activePath && (route === item.activePath || route.startsWith(item.activePath + '/')))) {
      return item
    }
    if (item.children) {
      const child = getMenuItemFromURL(item.children, route)
      if (child) return child
    }
  }
  return undefined
}

export const findMenuItem = (menuItems: MenuItemType[] | undefined, menuItemKey: MenuItemType['key'] | undefined): MenuItemType | null => {
  if (menuItems && menuItemKey) {
    for (const item of menuItems) {
      if (item.key === menuItemKey) {
        return item
      }
      const found = findMenuItem(item.children, menuItemKey)
      if (found) return found
    }
  }
  return null
}
