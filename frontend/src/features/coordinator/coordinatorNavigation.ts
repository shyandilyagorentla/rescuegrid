import {
  LayoutDashboard,
  ClipboardList,
  ShieldCheck,
  UsersRound,
  Activity,
  CheckCircle2,
} from 'lucide-react'

import type {
  DashboardNavigationItem,
} from '../../layouts/DashboardLayout'

export const coordinatorNavigation:
  DashboardNavigationItem[] = [
    {
      label: 'Dashboard',
      path: '/coordinator',
      icon: LayoutDashboard,
      end: true,
    },
    {
      label: 'All Incidents',
      path: '/coordinator/incidents',
      icon: ClipboardList,
      
    },
    {
      label: 'Pending Reviews',
      path: '/coordinator/reviews',
      icon: ShieldCheck,
      
    },
    {
      label: 'Assignments',
      path: '/coordinator/assignments',
      icon: UsersRound,
      
    },
    {
      label: 'Active Missions',
      path: '/coordinator/missions',
      icon: Activity,
      
    },
    {
      label: 'Resolved Incidents',
      path: '/coordinator/resolved',
      icon: CheckCircle2,
      
    },
  ]
