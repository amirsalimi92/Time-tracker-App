import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

interface AuditLogDto {
  actorId?: string;
  entityType: string;
  entityId: string;
  action: string;
  oldValue?: unknown;
  newValue?: unknown;
  ipAddress?: string;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(dto: AuditLogDto): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: dto.actorId,
          entityType: dto.entityType,
          entityId: dto.entityId,
          action: dto.action,
          oldValue: dto.oldValue as never,
          newValue: dto.newValue as never,
          ipAddress: dto.ipAddress,
        },
      });
    } catch (err) {
      // Audit failures must never break the main operation
      this.logger.error('Failed to write audit log', err);
    }
  }
}
