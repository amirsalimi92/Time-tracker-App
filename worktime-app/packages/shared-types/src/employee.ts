export type UserRole = 'super_admin' | 'manager' | 'shift_manager' | 'employee';

export type EmployeeState = 'not_started' | 'working' | 'on_break';

export interface Employee {
  id: string;
  locationId: string | null;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  alias: string | null;
  adminUsername: string | null;
  languagePreference: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
}

export interface CreateEmployeeDto {
  locationId?: string;
  fullName: string;
  email?: string;
  phone?: string;
  role: UserRole;
  alias?: string;
  adminUsername?: string;
  adminPassword?: string;
  languagePreference?: string;
}

export interface UpdateEmployeeDto {
  fullName?: string;
  email?: string;
  phone?: string;
  role?: UserRole;
  alias?: string;
  adminUsername?: string;
  adminPassword?: string;
  languagePreference?: string;
  isActive?: boolean;
}
