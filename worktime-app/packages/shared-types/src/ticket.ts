import type { EventType } from './time-event';

export type CorrectionAction = 'create' | 'update' | 'delete';
export type TicketStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface TicketCorrection {
  id: string;
  ticketId: string;
  action: CorrectionAction;
  eventType: EventType;
  originalEventId: string | null;
  originalTime: string | null;
  suggestedTime: string | null;
}

export interface CorrectionTicket {
  id: string;
  sessionId: string | null;
  employeeId: string | null;
  createdBy: { id: string; fullName: string } | null;
  status: TicketStatus;
  description: string;
  reviewedBy: { id: string; fullName: string } | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
  corrections?: TicketCorrection[];
  session?: { id: string; date: string; employeeId: string; employee?: { fullName: string } } | null;
  employee?: { id: string; fullName: string } | null;
}

export interface CreateTicketDto {
  sessionId?: string;
  employeeId?: string;
  description: string;
  corrections: {
    action: CorrectionAction;
    eventType: EventType;
    originalEventId?: string;
    originalTime?: string;
    suggestedTime?: string;
  }[];
}

export interface ReviewTicketDto {
  reviewNote?: string;
}
