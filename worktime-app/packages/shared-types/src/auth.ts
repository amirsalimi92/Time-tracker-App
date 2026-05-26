import type { UserRole, EmployeeState } from './employee';

export interface LoginDto {
  username: string;
  password: string;
}

export interface KioskIdentifyDto {
  alias: string;
  locationId: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  sub: string;
  username: string;
  role: UserRole;
  locationId: string | null;
}

export interface KioskIdentifyResponse {
  employeeId: string;
  fullName: string;
  state: EmployeeState;
  sessionId: string | null;
  languagePreference: string;
  sessionEvents: Array<{ eventType: string; eventTime: string }>;
  monthWorkMinutes: number;
}
