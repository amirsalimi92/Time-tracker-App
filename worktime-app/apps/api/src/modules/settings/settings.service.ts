import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getAll(locationId?: string) {
    const rows = await this.prisma.systemSetting.findMany({
      where: { locationId: locationId ?? null },
    });
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  async update(key: string, value: unknown, locationId: string | undefined, actorId: string) {
    const setting = await this.prisma.systemSetting.upsert({
      where: { locationId_key: { locationId: locationId ?? null as any, key } },
      create: { key, value: value as any, locationId, updatedById: actorId },
      update: { value: value as any, updatedById: actorId },
    });

    await this.auditService.log({
      actorId,
      entityType: 'setting',
      entityId: setting.id,
      action: 'update',
      newValue: { key, value },
    });

    return setting;
  }
}
