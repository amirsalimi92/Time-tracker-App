import type {
  AuthTokens,
  LoginDto,
  KioskIdentifyDto,
  KioskIdentifyResponse,
  Employee,
  CreateEmployeeDto,
  UpdateEmployeeDto,
  WorkSession,
  TimeEvent,
  RecordEventDto,
  SessionFilter,
  CorrectionTicket,
  CreateTicketDto,
  ReviewTicketDto,
  Location,
} from '@worktime/shared-types';

export class ApiClient {
  private baseUrl: string;
  private accessToken: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  setAccessToken(token: string | null) {
    this.accessToken = token;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }));
      throw new ApiError(res.status, err.message ?? res.statusText, err);
    }
    if (res.status === 204) return undefined as T;
    return res.json() as Promise<T>;
  }

  // Auth
  login(dto: LoginDto) {
    return this.request<AuthTokens>('POST', '/auth/login', dto);
  }
  refresh() {
    return this.request<AuthTokens>('POST', '/auth/refresh');
  }
  kioskIdentify(dto: KioskIdentifyDto) {
    return this.request<KioskIdentifyResponse>('POST', '/auth/kiosk/identify', dto);
  }

  // Employees
  listEmployees(params?: { locationId?: string; role?: string; isActive?: boolean }) {
    const clean = params ? Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null)
    ) : {};
    const qs = Object.keys(clean).length ? '?' + new URLSearchParams(clean as Record<string, string>).toString() : '';
    return this.request<Employee[]>('GET', `/employees${qs}`);
  }
  createEmployee(dto: CreateEmployeeDto) {
    return this.request<Employee>('POST', '/employees', dto);
  }
  updateEmployee(id: string, dto: UpdateEmployeeDto) {
    return this.request<Employee>('PATCH', `/employees/${id}`, dto);
  }
  deleteEmployee(id: string) {
    return this.request<void>('DELETE', `/employees/${id}`);
  }
  hardDeleteEmployee(id: string) {
    return this.request<void>('DELETE', `/employees/${id}/permanent`);
  }

  // Time Records
  recordEvent(dto: RecordEventDto) {
    return this.request<TimeEvent>('POST', '/time-records/event', dto);
  }
  listSessions(filter?: SessionFilter) {
    const clean = filter ? Object.fromEntries(
      Object.entries(filter).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ) : {};
    const qs = Object.keys(clean).length ? '?' + new URLSearchParams(clean as Record<string, string>).toString() : '';
    return this.request<{ data: WorkSession[]; total: number }>('GET', `/time-records${qs}`);
  }
  getSession(sessionId: string) {
    return this.request<WorkSession>('GET', `/time-records/${sessionId}`);
  }
  updateEventTime(eventId: string, data: { eventTime: string; note?: string }) {
    return this.request<TimeEvent>('PATCH', `/time-records/events/${eventId}`, data);
  }

  // Tickets
  listTickets(params?: { status?: string; locationId?: string }) {
    const clean = params ? Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ) : {};
    const qs = Object.keys(clean).length ? '?' + new URLSearchParams(clean as Record<string, string>).toString() : '';
    return this.request<CorrectionTicket[]>('GET', `/tickets${qs}`);
  }
  createTicket(dto: CreateTicketDto) {
    return this.request<CorrectionTicket>('POST', '/tickets', dto);
  }
  approveTicket(id: string, dto?: ReviewTicketDto) {
    return this.request<CorrectionTicket>('PATCH', `/tickets/${id}/approve`, dto);
  }
  rejectTicket(id: string, dto: ReviewTicketDto) {
    return this.request<CorrectionTicket>('PATCH', `/tickets/${id}/reject`, dto);
  }
  cancelTicket(id: string) {
    return this.request<CorrectionTicket>('PATCH', `/tickets/${id}/cancel`);
  }

  // Reports
  getSummary(params: { locationId: string; dateFrom: string; dateTo: string; groupBy?: string }) {
    return this.request<unknown>('GET', '/reports/summary?' + new URLSearchParams(params as Record<string, string>).toString());
  }
  async downloadExport(params: { locationId: string; dateFrom: string; dateTo: string }): Promise<Blob> {
    const headers: Record<string, string> = {};
    if (this.accessToken) headers['Authorization'] = `Bearer ${this.accessToken}`;
    const res = await fetch(
      `${this.baseUrl}/reports/export?${new URLSearchParams(params as Record<string, string>).toString()}`,
      { headers },
    );
    if (!res.ok) throw new Error('Export fehlgeschlagen');
    return res.blob();
  }

  // Settings
  getSettings(locationId?: string) {
    const qs = locationId ? `?locationId=${locationId}` : '';
    return this.request<Record<string, unknown>>('GET', `/settings${qs}`);
  }
  updateSetting(key: string, value: unknown, locationId?: string) {
    return this.request<unknown>('PATCH', `/settings/${key}`, { value, locationId });
  }

  // Locations
  listLocations() {
    return this.request<Location[]>('GET', '/locations');
  }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function createApiClient(baseUrl?: string): ApiClient {
  return new ApiClient(baseUrl ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001');
}
