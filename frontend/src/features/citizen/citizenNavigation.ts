import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
} from 'lucide-react'

import type {
  DashboardNavigationItem,
} from '../../layouts/DashboardLayout'

export const citizenNavigation: DashboardNavigationItem[] = [
  {
    label: 'Dashboard',
    path: '/citizen',
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: 'Report Incident',
    path: '/citizen/report',
    icon: PlusCircle,
  },
  {
    label: 'My Incidents',
    path: '/citizen/incidents',
    icon: ClipboardList,
  },
]
