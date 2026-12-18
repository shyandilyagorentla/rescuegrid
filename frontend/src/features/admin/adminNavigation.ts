import { History } from 'lucide-react'
import {
  LayoutDashboard,
  UsersRound,
  ClipboardList,
  ShieldCheck,
} from 'lucide-react'

import type {
  DashboardNavigationItem,
} from '../../layouts/DashboardLayout'

export const adminNavigation: DashboardNavigationItem[] = [
  {
    label: 'Dashboard',
    path: '/admin',
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: 'User Management',
    path: '/admin/users',
    icon: UsersRound,
    
  },
  {
    label: 'Incident Overview',
    path: '/admin/incidents',
    icon: ClipboardList,
    
  },
  {
    label: 'System Overview',
    path: '/admin/system',
    icon: ShieldCheck,
    
  },
  {
    label: 'Audit History',
    path: '/admin/audit',
    icon: History,
  },
]
