import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { IsString, IsOptional, IsEmail, IsEnum, IsBoolean, MinLength } from 'class-validator';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { AuditService } from '../audit/audit.service';
import type { UserRole } from '@worktime/shared-types';

export class CreateEmployeeDto {
  @IsOptional() @IsString() locationId?: string;
  @IsString() fullName: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() phone?: string;
  @IsEnum(['super_admin', 'manager', 'shift_manager', 'employee']) role: UserRole;
  @IsOptional() @IsString() alias?: string;
  @IsOptional() @IsString() adminUsername?: string;
  @IsOptional() @IsString() @MinLength(8) adminPassword?: string;
  @IsOptional() @IsString() languagePreference?: string;
}

export class UpdateEmployeeDto {
  @IsOptional() @IsString() locationId?: string;
  @IsOptional() @IsString() fullName?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsEnum(['super_admin', 'manager', 'shift_manager', 'employee']) role?: UserRole;
  @IsOptional() @IsString() alias?: string;
  @IsOptional() @IsString() adminUsername?: string;
  @IsOptional() @IsString() @MinLength(8) adminPassword?: string;
  @IsOptional() @IsString() languagePreference?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(filters: { locationId?: string; role?: string; isActive?: boolean }) {
    return this.prisma.employee.findMany({
      where: {
        ...(filters.locationId && { locationId: filters.locationId }),
        ...(filters.role && { role: filters.role as UserRole }),
        ...(filters.isActive !== undefined && { isActive: filters.isActive }),
      },
      select: {
        id: true, locationId: true, fullName: true, email: true, phone: true,
        role: true, isActive: true, alias: true, adminUsername: true,
        languagePreference: true, createdAt: true, updatedAt: true, createdById: true,
      },
      orderBy: { fullName: 'asc' },
    });
  }

  async findOne(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      select: {
        id: true, locationId: true, fullName: true, email: true, phone: true,
        role: true, isActive: true, alias: true, adminUsername: true,
        languagePreference: true, createdAt: true, updatedAt: true, createdById: true,
      },
    });
    if (!employee) throw new NotFoundException('Employee not found');
    return employee;
  }

  async create(dto: CreateEmployeeDto, actorId: string) {
    if (dto.adminUsername) {
      const existing = await this.prisma.employee.findUnique({ where: { adminUsername: dto.adminUsername } });
      if (existing) throw new ConflictException('Admin username already taken');
    }

    const alias = dto.alias ? dto.alias.toLowerCase().trim() : undefined;
    if (alias) {
      const existing = await this.prisma.employee.findUnique({ where: { alias } });
      if (existing) throw new ConflictException('Alias already taken');
    }

    const adminPasswordHash = dto.adminPassword ? await bcrypt.hash(dto.adminPassword, 12) : undefined;

    const employee = await this.prisma.employee.create({
      data: {
        locationId: dto.locationId,
        fullName: dto.fullName,
        email: dto.email,
        phone: dto.phone,
        role: dto.role,
        alias,
        adminUsername: dto.adminUsername,
        adminPasswordHash,
        languagePreference: dto.languagePreference ?? 'de',
        createdById: actorId,
      },
    });

    await this.auditService.log({
      actorId,
      entityType: 'employee',
      entityId: employee.id,
      action: 'create',
      newValue: { id: employee.id, fullName: employee.fullName, role: employee.role },
    });

    return this.findOne(employee.id);
  }

  async update(id: string, dto: UpdateEmployeeDto, actorId: string) {
    const existing = await this.findOne(id);

    const alias = dto.alias ? dto.alias.toLowerCase().trim() : undefined;
    if (alias) {
      const taken = await this.prisma.employee.findFirst({ where: { alias, id: { not: id } } });
      if (taken) throw new ConflictException('Alias already taken');
    }

    const adminPasswordHash = dto.adminPassword ? await bcrypt.hash(dto.adminPassword, 12) : undefined;

    const updated = await this.prisma.employee.update({
      where: { id },
      data: {
        ...(dto.locationId !== undefined && { locationId: dto.locationId }),
        ...(dto.fullName && { fullName: dto.fullName }),
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.role && { role: dto.role }),
        ...(alias && { alias }),
        ...(dto.adminUsername !== undefined && { adminUsername: dto.adminUsername }),
        ...(adminPasswordHash && { adminPasswordHash }),
        ...(dto.languagePreference && { languagePreference: dto.languagePreference }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });

    await this.auditService.log({
      actorId,
      entityType: 'employee',
      entityId: id,
      action: 'update',
      oldValue: existing,
      newValue: dto,
    });

    return this.findOne(updated.id);
  }

  async deactivate(id: string, actorId: string) {
    await this.findOne(id);
    await this.prisma.employee.update({ where: { id }, data: { isActive: false } });
    await this.auditService.log({ actorId, entityType: 'employee', entityId: id, action: 'deactivate' });
  }

  async hardDelete(id: string, actorId: string) {
    await this.findOne(id);
    try {
      await this.prisma.employee.delete({ where: { id } });
    } catch {
      throw new ConflictException(
        'Mitarbeiter hat vorhandene Zeiterfassungsdaten und kann nicht gelöscht werden. Bitte deaktivieren Sie den Mitarbeiter stattdessen.',
      );
    }
    await this.auditService.log({ actorId, entityType: 'employee', entityId: id, action: 'delete' });
  }
}
