import { LayoutDashboardIcon, RadarIcon, Settings2Icon, SirenIcon, type LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  exact?: boolean
}

export const CONSOLE_ROOT = '/console'

export const NAV_ITEMS: NavItem[] = [
  { href: '/console', label: 'Overview', icon: LayoutDashboardIcon, exact: true },
  { href: '/console/monitors', label: 'Monitors', icon: RadarIcon },
  { href: '/console/incidents', label: 'Incidents', icon: SirenIcon },
  { href: '/console/settings', label: 'Settings', icon: Settings2Icon },
]

export function isNavActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}

export function titleForPath(pathname: string): { title: string; crumb: string } {
  if (pathname === CONSOLE_ROOT) return { title: 'Overview', crumb: 'overview' }
  if (pathname.startsWith('/console/monitors/')) return { title: 'Monitor detail', crumb: 'monitors / detail' }
  if (pathname.startsWith('/console/monitors')) return { title: 'Monitors', crumb: 'monitors' }
  if (pathname.startsWith('/console/incidents')) return { title: 'Incidents', crumb: 'incidents' }
  if (pathname.startsWith('/console/settings')) return { title: 'Settings', crumb: 'settings' }
  return { title: 'Console', crumb: 'console' }
}
