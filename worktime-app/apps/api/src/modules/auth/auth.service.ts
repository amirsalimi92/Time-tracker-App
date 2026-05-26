import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import type { KioskIdentifyResponse } from '@worktime/shared-types';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async adminLogin(username: string, password: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { adminUsername: username },
    });

    if (!employee || !employee.adminPasswordHash || !employee.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const roles = ['shift_manager', 'manager', 'super_admin'];
    if (!roles.includes(employee.role)) {
      throw new UnauthorizedException('Admin access not allowed');
    }

    const valid = await bcrypt.compare(password, employee.adminPasswordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    return this.issueTokens(employee);
  }

  async refresh(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret',
      });
      const employee = await this.prisma.employee.findUnique({ where: { id: payload.sub } });
      if (!employee || !employee.isActive) throw new UnauthorizedException();
      return this.issueTokens(employee);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async kioskIdentify(alias: string, locationId: string): Promise<KioskIdentifyResponse> {
    const normalizedAlias = alias.toLowerCase().trim();

    const employee = await this.prisma.employee.findFirst({
      where: { alias: normalizedAlias, locationId, isActive: true },
    });

    if (!employee) throw new UnauthorizedException('Employee not found');

    const activeSession = await this.prisma.workSession.findFirst({
      where: { employeeId: employee.id, status: 'active' },
      include: {
        timeEvents: { orderBy: { eventTime: 'desc' }, take: 1 },
      },
    });

    let state: KioskIdentifyResponse['state'] = 'not_started';
    let sessionId: string | null = null;

    if (activeSession) {
      sessionId = activeSession.id;
      const lastEvent = activeSession.timeEvents[0];
      if (lastEvent) {
        const stateMap: Record<string, KioskIdentifyResponse['state']> = {
          clock_in: 'working',
          break_start: 'on_break',
          break_end: 'working',
          clock_out: 'not_started',
        };
        state = stateMap[lastEvent.eventType] ?? 'not_started';
      } else {
        state = 'not_started';
      }
    }

    let sessionEvents: Array<{ eventType: string; eventTime: string }> = [];
    if (activeSession) {
      const events = await this.prisma.timeEvent.findMany({
        where: { sessionId: activeSession.id },
        select: { eventType: true, eventTime: true },
        orderBy: { eventTime: 'asc' },
      });
      sessionEvents = events.map((e) => ({
        eventType: e.eventType,
        eventTime: (e.eventTime as Date).toISOString(),
      }));
    }

    const today = new Date();
    const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
    const monthAgg = await this.prisma.workSession.aggregate({
      where: {
        employeeId: employee.id,
        status: { in: ['completed', 'corrected'] },
        date: { gte: monthStart },
      },
      _sum: { totalWorkMinutes: true },
    });

    return {
      employeeId: employee.id,
      fullName: employee.fullName,
      state,
      sessionId,
      languagePreference: employee.languagePreference,
      sessionEvents,
      monthWorkMinutes: monthAgg._sum.totalWorkMinutes ?? 0,
    };
  }

  private issueTokens(employee: { id: string; adminUsername: string | null; role: string; locationId: string | null }) {
    const payload = {
      sub: employee.id,
      username: employee.adminUsername,
      role: employee.role,
      locationId: employee.locationId,
    };
    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET ?? 'dev-secret',
      expiresIn: process.env.JWT_EXPIRES_IN ?? '15m',
    });
    const refreshToken = this.jwtService.sign(
      { sub: employee.id },
      {
        secret: process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret',
        expiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
      },
    );
    return { accessToken, refreshToken };
  }
}
