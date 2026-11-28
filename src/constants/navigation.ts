import {
  // Building2,
  // ChartNoAxesCombined,
  Landmark,
  LayoutDashboard,
  ReceiptText,
  Settings2,
  // Users,
} from 'lucide-react';

export const DASHBOARD_NAVIGATION = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    upcoming: false,
  },
  {
    label: 'Transactions',
    href: '/transactions',
    icon: ReceiptText,
    upcoming: false,
  },
  { label: 'Banks', href: '/banks', icon: Landmark, upcoming: false },
  // { label: 'Parties', href: '/parties', icon: Users, upcoming: true },
  // { label: 'Firms', href: '/firms', icon: Building2, upcoming: true },
  // {
  //   label: 'Reports',
  //   href: '/reports',
  //   icon: ChartNoAxesCombined,
  //   upcoming: true,
  // },
  { label: 'Settings', href: '/settings', icon: Settings2, upcoming: true },
] as const;
