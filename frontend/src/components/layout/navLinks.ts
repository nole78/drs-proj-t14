import type { IconName } from '../ui/Icon'
import { UserRole } from '../../dtos/user'

export type NavLinkItem = {
  to: string
  label: string
  icon: IconName
  // Shown only to logged-in users with one of these roles; 'any' means any logged-in user
  roles?: UserRole[] | 'any'
}

// The app's links, shared by the navbar (AppLayout pages) and the map's side drawer,
// so the two menus can't drift apart
export const NAV_LINKS: NavLinkItem[] = [
  { to: '/', label: 'Početna', icon: 'home' },
  { to: '/locations', label: 'Mapa lokacija', icon: 'map' },
  { to: '/favorites', label: 'Omiljene', icon: 'heart', roles: 'any' },
  { to: '/locations/new', label: 'Nova lokacija', icon: 'plus', roles: [UserRole.AUTHOR] },
]

export function visibleLinks(isAuthenticated: boolean, hasRole: (roles: UserRole[]) => boolean): NavLinkItem[] {
  return NAV_LINKS.filter((link) => {
    if (!link.roles) return true
    if (link.roles === 'any') return isAuthenticated
    return hasRole(link.roles)
  })
}

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.FISHERMAN]: 'Ribolovac',
  [UserRole.AUTHOR]: 'Autor',
  [UserRole.ADMIN]: 'Administrator',
}
