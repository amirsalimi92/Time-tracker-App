import type { MiniAppManifest, UserRole } from '@worktime/shared-types';

export const ALL_MINI_APPS: MiniAppManifest[] = [
  {
    id: 'dashboard',
    name: { de: 'Dashboard', en: 'Dashboard' },
    icon: 'LayoutDashboard',
    route: '/apps/dashboard',
    requiredRoles: ['shift_manager', 'manager', 'super_admin'],
    enabled: true,
  },
  {
    id: 'time-records',
    name: { de: 'Zeiterfassung', en: 'Time Records' },
    icon: 'Clock',
    route: '/apps/time-records',
    requiredRoles: ['shift_manager', 'manager', 'super_admin'],
    enabled: true,
  },
  {
    id: 'ticketing',
    name: { de: 'Korrekturen', en: 'Correction Tickets' },
    icon: 'Ticket',
    route: '/apps/ticketing',
    requiredRoles: ['shift_manager', 'manager', 'super_admin'],
    enabled: true,
  },
  {
    id: 'reports',
    name: { de: 'Berichte', en: 'Reports' },
    icon: 'BarChart3',
    route: '/apps/reports',
    requiredRoles: ['manager', 'super_admin'],
    enabled: true,
  },
  {
    id: 'employees',
    name: { de: 'Mitarbeiter', en: 'Employees' },
    icon: 'Users',
    route: '/apps/employees',
    requiredRoles: ['manager', 'super_admin'],
    enabled: true,
  },
  {
    id: 'settings',
    name: { de: 'Einstellungen', en: 'Settings' },
    icon: 'Settings',
    route: '/apps/settings',
    requiredRoles: ['shift_manager', 'manager', 'super_admin'],
    enabled: true,
  },
  // Phase 2 — disabled tiles
  {
    id: 'audit-log',
    name: { de: 'Audit-Protokoll', en: 'Audit Log' },
    icon: 'FileText',
    route: '/apps/audit-log',
    requiredRoles: ['manager', 'super_admin'],
    enabled: false,
  },
  {
    id: 'notifications',
    name: { de: 'Benachrichtigungen', en: 'Notifications' },
    icon: 'Bell',
    route: '/apps/notifications',
    requiredRoles: ['manager', 'super_admin'],
    enabled: false,
  },
  {
    id: 'locations',
    name: { de: 'Standorte', en: 'Locations' },
    icon: 'MapPin',
    route: '/apps/locations',
    requiredRoles: ['super_admin'],
    enabled: false,
  },
  // Phase 3 — stub
  {
    id: 'import',
    name: { de: 'Import', en: 'Import' },
    icon: 'Upload',
    route: '/apps/import',
    requiredRoles: ['super_admin'],
    enabled: false,
  },
];

const ROLE_HIERARCHY: UserRole[] = ['employee', 'shift_manager', 'manager', 'super_admin'];

function hasMinRole(userRole: UserRole, required: UserRole): boolean {
  return ROLE_HIERARCHY.indexOf(userRole) >= ROLE_HIERARCHY.indexOf(required);
}

export function getVisibleApps(userRole: UserRole): MiniAppManifest[] {
  return ALL_MINI_APPS.filter(
    (app) => app.requiredRoles.some((r) => hasMinRole(userRole, r)),
  );
}
