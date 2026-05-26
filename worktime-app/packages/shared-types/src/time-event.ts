export type EventType = 'clock_in' | 'break_start' | 'break_end' | 'clock_out';

export type SessionStatus = 'active' | 'completed' | 'corrected' | 'pending_review';

export interface TimeEvent {
  id: string;
  sessionId: string;
  employeeId: string;
  eventType: EventType;
  eventTime: string;
  isManual: boolean;
  recordedBy: string;
  note: string | null;
  createdAt: string;
}

export interface WorkSession {
  id: string;
  employeeId: string;
  locationId: string;
  date: string;
  status: SessionStatus;
  totalWorkMinutes: number | null;
  totalBreakMinutes: number | null;
  createdAt: string;
  updatedAt: string;
  timeEvents?: TimeEvent[];
}

export interface RecordEventDto {
  employeeId: string;
  locationId: string;
  eventType: EventType;
  eventTime?: string;
  note?: string;
}

export interface SessionFilter {
  employeeId?: string;
  locationId?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: SessionStatus;
  page?: number;
  limit?: number;
}
