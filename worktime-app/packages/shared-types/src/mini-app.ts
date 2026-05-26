import type { UserRole } from './employee';

export interface MiniAppManifest {
  id: string;
  name: Record<string, string>;
  icon: string;
  route: string;
  requiredRoles: UserRole[];
  enabled: boolean;
  badgeSource?: string;
}
