'use client'

import { create } from 'zustand'
import type { IncidentStatus, Monitor, MonitorStatus, MonitorType } from '@/lib/mock-data'

export type StatusFilter = 'ALL' | MonitorStatus
export type TypeFilter = 'ALL' | MonitorType
export type IncidentFilter = 'ALL' | IncidentStatus

interface MonitorDialogState {
  open: boolean
  monitor: Monitor | null
}

interface UiState {
  sidebarCollapsed: boolean
  mobileNavOpen: boolean
  query: string
  statusFilter: StatusFilter
  typeFilter: TypeFilter
  incidentFilter: IncidentFilter
  monitorDialog: MonitorDialogState

  toggleSidebar: () => void
  setMobileNavOpen: (open: boolean) => void
  setQuery: (query: string) => void
  setStatusFilter: (status: StatusFilter) => void
  setTypeFilter: (type: TypeFilter) => void
  setIncidentFilter: (status: IncidentFilter) => void
  resetFilters: () => void
  openCreateMonitor: () => void
  openEditMonitor: (monitor: Monitor) => void
  closeMonitorDialog: () => void
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  mobileNavOpen: false,
  query: '',
  statusFilter: 'ALL',
  typeFilter: 'ALL',
  incidentFilter: 'ALL',
  monitorDialog: { open: false, monitor: null },

  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
  setQuery: (query) => set({ query }),
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setTypeFilter: (typeFilter) => set({ typeFilter }),
  setIncidentFilter: (incidentFilter) => set({ incidentFilter }),
  resetFilters: () => set({ query: '', statusFilter: 'ALL', typeFilter: 'ALL' }),
  openCreateMonitor: () => set({ monitorDialog: { open: true, monitor: null }, mobileNavOpen: false }),
  openEditMonitor: (monitor) => set({ monitorDialog: { open: true, monitor }, mobileNavOpen: false }),
  closeMonitorDialog: () => set({ monitorDialog: { open: false, monitor: null } }),
}))

export function hasActiveMonitorFilters(state: {
  query: string
  statusFilter: StatusFilter
  typeFilter: TypeFilter
}): boolean {
  return state.query.trim() !== '' || state.statusFilter !== 'ALL' || state.typeFilter !== 'ALL'
}
