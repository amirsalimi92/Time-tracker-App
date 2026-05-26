import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { IsString, IsOptional, IsDateString, IsEnum, IsInt, Min, Max } from 'class-validator';
export class UpdateEventTimeDto {
  @IsDateString() eventTime: string;
  @IsOptional() @IsString() note?: string;
}
import { Type } from 'class-transformer';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { EventType, EmployeeState } from '@worktime/shared-types';

export class RecordEventDto {
  @IsString() employeeId: string;
  @IsString() locationId: string;
  @IsEnum(['clock_in', 'break_start', 'break_end', 'clock_out']) eventType: EventType;
  @IsOptional() @IsDateString() eventTime?: string;
  @IsOptional() @IsString() note?: string;
}

export class SessionFilterDto {
  @IsOptional() @IsString() employeeId?: string;
  @IsOptional() @IsString() locationId?: string;
  @IsOptional() @IsDateString() dateFrom?: string;
  @IsOptional() @IsDateString() dateTo?: string;
  @IsOptional() @IsString() status?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

const VALID_TRANSITIONS: Record<EmployeeState, EventType[]> = {
  not_started: ['clock_in'],
  working: ['break_start', 'clock_out'],
  on_break: ['break_end', 'clock_out'],
};

@Injectable()
export class TimeRecordsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async recordEvent(dto: RecordEventDto, actorId: string) {
    const eventTime = dto.eventTime ? new Date(dto.eventTime) : new Date();

    const currentState = await this.getEmployeeState(dto.employeeId);
    const allowed = VALID_TRANSITIONS[currentState];

    if (!allowed.includes(dto.eventType)) {
      throw new BadRequestException(
        `Cannot record '${dto.eventType}' from state '${currentState}'`,
      );
    }

    let session = await this.prisma.workSession.findFirst({
      where: { employeeId: dto.employeeId, status: 'active' },
    });

    if (dto.eventType === 'clock_in') {
      const today = new Date(eventTime);
      today.setUTCHours(0, 0, 0, 0);

      session = await this.prisma.workSession.create({
        data: {
          employeeId: dto.employeeId,
          locationId: dto.locationId,
          date: today,
          status: 'active',
        },
      });
    }

    if (!session) throw new BadRequestException('No active session found');

    const event = await this.prisma.timeEvent.create({
      data: {
        sessionId: session.id,
        employeeId: dto.employeeId,
        eventType: dto.eventType,
        eventTime,
        isManual: false,
        recordedById: actorId,
        note: dto.note,
      },
    });

    if (dto.eventType === 'clock_out') {
      await this.closeSession(session.id);
    }

    await this.auditService.log({
      actorId,
      entityType: 'time_event',
      entityId: event.id,
      action: 'create',
      newValue: { eventType: event.eventType, eventTime: event.eventTime },
    });

    return event;
  }

  async getEmployeeState(employeeId: string): Promise<EmployeeState> {
    const activeSession = await this.prisma.workSession.findFirst({
      where: { employeeId, status: 'active' },
      include: {
        timeEvents: { orderBy: { eventTime: 'desc' }, take: 1 },
      },
    });

    if (!activeSession) return 'not_started';
    const lastEvent = activeSession.timeEvents[0];
    if (!lastEvent) return 'not_started';

    const stateMap: Record<string, EmployeeState> = {
      clock_in: 'working',
      break_start: 'on_break',
      break_end: 'working',
      clock_out: 'not_started',
    };
    return stateMap[lastEvent.eventType] ?? 'not_started';
  }

  async listSessions(filter: SessionFilterDto) {
    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (filter.employeeId) where.employeeId = filter.employeeId;
    if (filter.locationId) where.locationId = filter.locationId;
    if (filter.status) where.status = filter.status;
    if (filter.dateFrom || filter.dateTo) {
      where.date = {
        ...(filter.dateFrom && { gte: new Date(filter.dateFrom) }),
        ...(filter.dateTo && { lte: new Date(filter.dateTo) }),
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.workSession.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'desc' },
        include: {
          employee: { select: { id: true, fullName: true } },
          location: { select: { id: true, name: true } },
        },
      }),
      this.prisma.workSession.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async getSession(sessionId: string) {
    const session = await this.prisma.workSession.findUnique({
      where: { id: sessionId },
      include: {
        employee: { select: { id: true, fullName: true, email: true } },
        location: { select: { id: true, name: true } },
        timeEvents: { orderBy: { eventTime: 'asc' } },
      },
    });
    if (!session) throw new NotFoundException('Session not found');
    return session;
  }

  async updateEventTime(eventId: string, dto: UpdateEventTimeDto, actorId: string) {
    const event = await this.prisma.timeEvent.findUnique({
      where: { id: eventId },
      include: { session: true },
    });
    if (!event) throw new NotFoundException('Event not found');
    if ((event as any).session.status === 'active') {
      throw new BadRequestException('Cannot edit events of an active session');
    }

    const oldTime = event.eventTime;
    await this.prisma.timeEvent.update({
      where: { id: eventId },
      data: { eventTime: new Date(dto.eventTime), isManual: true, ...(dto.note !== undefined && { note: dto.note }) },
    });

    await this.recalculateSession(event.sessionId);

    await this.auditService.log({
      actorId,
      entityType: 'time_event',
      entityId: eventId,
      action: 'update',
      oldValue: { eventTime: oldTime },
      newValue: { eventTime: dto.eventTime },
    });

    return this.prisma.timeEvent.findUnique({ where: { id: eventId } });
  }

  private async recalculateSession(sessionId: string) {
    const events = await this.prisma.timeEvent.findMany({
      where: { sessionId },
      orderBy: { eventTime: 'asc' },
    });

    let totalWorkMs = 0;
    let totalBreakMs = 0;
    let workStart: Date | null = null;
    let breakStart: Date | null = null;

    for (const event of events) {
      if (event.eventType === 'clock_in') {
        workStart = event.eventTime;
      } else if (event.eventType === 'break_start') {
        if (workStart) totalWorkMs += event.eventTime.getTime() - workStart.getTime();
        breakStart = event.eventTime;
        workStart = null;
      } else if (event.eventType === 'break_end') {
        if (breakStart) totalBreakMs += event.eventTime.getTime() - breakStart.getTime();
        workStart = event.eventTime;
        breakStart = null;
      } else if (event.eventType === 'clock_out') {
        if (workStart) totalWorkMs += event.eventTime.getTime() - workStart.getTime();
        if (breakStart) totalBreakMs += event.eventTime.getTime() - breakStart.getTime();
      }
    }

    await this.prisma.workSession.update({
      where: { id: sessionId },
      data: {
        status: 'corrected',
        totalWorkMinutes: Math.round(totalWorkMs / 60000),
        totalBreakMinutes: Math.round(totalBreakMs / 60000),
      },
    });
  }

  private async closeSession(sessionId: string) {
    const events = await this.prisma.timeEvent.findMany({
      where: { sessionId },
      orderBy: { eventTime: 'asc' },
    });

    let totalWorkMs = 0;
    let totalBreakMs = 0;
    let workStart: Date | null = null;
    let breakStart: Date | null = null;

    for (const event of events) {
      if (event.eventType === 'clock_in') {
        workStart = event.eventTime;
      } else if (event.eventType === 'break_start') {
        if (workStart) totalWorkMs += event.eventTime.getTime() - workStart.getTime();
        breakStart = event.eventTime;
        workStart = null;
      } else if (event.eventType === 'break_end') {
        if (breakStart) totalBreakMs += event.eventTime.getTime() - breakStart.getTime();
        workStart = event.eventTime;
        breakStart = null;
      } else if (event.eventType === 'clock_out') {
        if (workStart) totalWorkMs += event.eventTime.getTime() - workStart.getTime();
        if (breakStart) totalBreakMs += event.eventTime.getTime() - breakStart.getTime();
      }
    }

    await this.prisma.workSession.update({
      where: { id: sessionId },
      data: {
        status: 'completed',
        totalWorkMinutes: Math.round(totalWorkMs / 60000),
        totalBreakMinutes: Math.round(totalBreakMs / 60000),
      },
    });
  }
}
