import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import {
  IsString, IsOptional, IsArray, IsEnum, IsDateString, ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { EventType, CorrectionAction } from '@worktime/shared-types';

class CorrectionDto {
  @IsEnum(['create', 'update', 'delete']) action: CorrectionAction;
  @IsEnum(['clock_in', 'break_start', 'break_end', 'clock_out']) eventType: EventType;
  @IsOptional() @IsString() originalEventId?: string;
  @IsOptional() @IsDateString() originalTime?: string;
  @IsOptional() @IsDateString() suggestedTime?: string;
}

export class CreateTicketDto {
  @IsOptional() @IsString() sessionId?: string;
  @IsOptional() @IsString() employeeId?: string;
  @IsString() description: string;
  @IsArray() @ValidateNested({ each: true }) @Type(() => CorrectionDto) corrections: CorrectionDto[];
}

export class ReviewTicketDto {
  @IsOptional() @IsString() reviewNote?: string;
}

@Injectable()
export class TicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(filters: { status?: string; locationId?: string }) {
    return this.prisma.correctionTicket.findMany({
      where: {
        ...(filters.status && { status: filters.status as any }),
        ...(filters.locationId && {
          OR: [
            { session: { locationId: filters.locationId } },
            { AND: [{ sessionId: null }, { employee: { locationId: filters.locationId } }] },
          ],
        }),
      },
      include: {
        createdBy: { select: { id: true, fullName: true } },
        reviewedBy: { select: { id: true, fullName: true } },
        corrections: true,
        session: { select: { id: true, date: true, employeeId: true, employee: { select: { fullName: true } } } },
        employee: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateTicketDto, actorId: string) {
    if (!dto.sessionId && !dto.employeeId) {
      throw new BadRequestException('Either sessionId or employeeId is required');
    }

    if (dto.sessionId) {
      const session = await this.prisma.workSession.findUnique({ where: { id: dto.sessionId } });
      if (!session) throw new NotFoundException('Session not found');
    }

    const ticket = await this.prisma.correctionTicket.create({
      data: {
        ...(dto.sessionId && { sessionId: dto.sessionId }),
        ...(dto.employeeId && { employeeId: dto.employeeId }),
        createdById: actorId,
        description: dto.description,
        corrections: {
          create: dto.corrections.map((c) => ({
            action: c.action,
            eventType: c.eventType,
            originalEventId: c.originalEventId,
            originalTime: c.originalTime ? new Date(c.originalTime) : null,
            suggestedTime: c.suggestedTime ? new Date(c.suggestedTime) : null,
          })),
        },
      },
      include: { corrections: true },
    });

    await this.auditService.log({
      actorId,
      entityType: 'ticket',
      entityId: ticket.id,
      action: 'create',
      newValue: { sessionId: dto.sessionId, employeeId: dto.employeeId, description: dto.description },
    });

    return ticket;
  }

  async approve(id: string, dto: ReviewTicketDto, actorId: string) {
    const ticket = await this.getTicketOrThrow(id);
    if (ticket.status !== 'pending') throw new BadRequestException('Ticket is not pending');

    const isCreateType = !ticket.sessionId && !!ticket.employeeId;
    const isDeleteType = ticket.corrections.length > 0 && ticket.corrections.every(c => c.action === 'delete');
    const sessionId = ticket.sessionId;

    if (isCreateType) {
      const clockInCorr = ticket.corrections.find(c => c.action === 'create' && c.eventType === 'clock_in');
      if (!clockInCorr?.suggestedTime) throw new BadRequestException('Create ticket missing clock_in time');

      const employee = await this.prisma.employee.findUnique({ where: { id: ticket.employeeId! } });
      if (!employee?.locationId) throw new BadRequestException('Employee has no assigned location');

      const dt = new Date(clockInCorr.suggestedTime);
      const dateOnly = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()));

      const session = await this.prisma.workSession.create({
        data: {
          employeeId: ticket.employeeId!,
          locationId: employee.locationId,
          date: dateOnly,
          status: 'corrected',
          totalWorkMinutes: 0,
          totalBreakMinutes: 0,
        },
      });

      for (const c of ticket.corrections) {
        if (c.action === 'create' && c.suggestedTime) {
          await this.prisma.timeEvent.create({
            data: {
              sessionId: session.id,
              employeeId: ticket.employeeId!,
              eventType: c.eventType as any,
              eventTime: c.suggestedTime,
              isManual: true,
              recordedById: ticket.createdById,
            },
          });
        }
      }

      await this.recalculateSession(session.id);
    }

    // For delete-type: nullify sessionId on ticket before deleting the session
    const updated = await this.prisma.correctionTicket.update({
      where: { id },
      data: {
        status: 'approved',
        reviewedById: actorId,
        reviewedAt: new Date(),
        reviewNote: dto.reviewNote,
        ...(isDeleteType && { sessionId: null }),
      },
    });

    if (isDeleteType && sessionId) {
      await this.prisma.timeEvent.deleteMany({ where: { sessionId } });
      await this.prisma.workSession.delete({ where: { id: sessionId } });
    } else if (!isCreateType && sessionId) {
      await this.applyCorrections(ticket.corrections);
      await this.recalculateSession(sessionId);
    }

    await this.auditService.log({
      actorId,
      entityType: 'ticket',
      entityId: id,
      action: 'approve',
      newValue: { reviewNote: dto.reviewNote },
    });

    return updated;
  }

  async reject(id: string, dto: ReviewTicketDto, actorId: string) {
    const ticket = await this.getTicketOrThrow(id);
    if (ticket.status !== 'pending') throw new BadRequestException('Ticket is not pending');

    const updated = await this.prisma.correctionTicket.update({
      where: { id },
      data: {
        status: 'rejected',
        reviewedById: actorId,
        reviewedAt: new Date(),
        reviewNote: dto.reviewNote,
      },
    });

    await this.auditService.log({ actorId, entityType: 'ticket', entityId: id, action: 'reject' });
    return updated;
  }

  async cancel(id: string, actorId: string) {
    const ticket = await this.getTicketOrThrow(id);
    if (ticket.createdById !== actorId) throw new ForbiddenException('Can only cancel own tickets');
    if (ticket.status !== 'pending') throw new BadRequestException('Ticket is not pending');

    return this.prisma.correctionTicket.update({
      where: { id },
      data: { status: 'cancelled' },
    });
  }

  private async getTicketOrThrow(id: string) {
    const ticket = await this.prisma.correctionTicket.findUnique({
      where: { id },
      include: { corrections: true },
    });
    if (!ticket) throw new NotFoundException('Ticket not found');
    return ticket;
  }

  private async applyCorrections(corrections: Array<{
    action: string; eventType: string; originalEventId: string | null;
    suggestedTime: Date | null; originalTime: Date | null;
    ticketId: string; id: string;
  }>) {
    for (const c of corrections) {
      if (c.action === 'update' && c.originalEventId && c.suggestedTime) {
        await this.prisma.timeEvent.update({
          where: { id: c.originalEventId },
          data: { eventTime: c.suggestedTime, isManual: true },
        });
      }
    }
  }

  private async recalculateSession(sessionId: string) {
    const events = await this.prisma.timeEvent.findMany({
      where: { sessionId },
      orderBy: { eventTime: 'asc' },
    });

    let totalWorkMs = 0, totalBreakMs = 0;
    let lastClockIn: Date | null = null;
    let lastBreakStart: Date | null = null;

    for (const e of events) {
      const t = new Date(e.eventTime);
      if (e.eventType === 'clock_in') {
        lastClockIn = t;
      } else if (e.eventType === 'break_start' && lastClockIn) {
        totalWorkMs += t.getTime() - lastClockIn.getTime();
        lastBreakStart = t;
        lastClockIn = null;
      } else if (e.eventType === 'break_end' && lastBreakStart) {
        totalBreakMs += t.getTime() - lastBreakStart.getTime();
        lastClockIn = t;
        lastBreakStart = null;
      } else if (e.eventType === 'clock_out' && lastClockIn) {
        totalWorkMs += t.getTime() - lastClockIn.getTime();
        lastClockIn = null;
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
}
