import {
  LayoutDashboard,
  ClipboardList,
  Activity,
  CheckCircle2,
} from 'lucide-react'

import type {
  DashboardNavigationItem,
} from '../../layouts/DashboardLayout'

export const responderNavigation: DashboardNavigationItem[] = [
  {
    label: 'Dashboard',
    path: '/responder',
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: 'My Assignments',
    path: '/responder/assignments',
    icon: ClipboardList,
  },
  {
    label: 'Active Missions',
    path: '/responder/missions',
    icon: Activity,
  },
  {
    label: 'Completed Missions',
    path: '/responder/completed',
    icon: CheckCircle2,
  },
]
