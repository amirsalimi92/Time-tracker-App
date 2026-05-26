import { Injectable } from '@nestjs/common';
import { IsString, IsOptional, IsDateString } from 'class-validator';
import * as ExcelJS from 'exceljs';
import { PrismaService } from '../prisma/prisma.service';

export class SummaryFilterDto {
  @IsOptional() @IsString() locationId?: string;
  @IsDateString() dateFrom: string;
  @IsDateString() dateTo: string;
  @IsOptional() @IsString() groupBy?: 'day' | 'week' | 'month';
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(filter: SummaryFilterDto) {
    const where: Record<string, unknown> = {
      date: { gte: new Date(filter.dateFrom), lte: new Date(filter.dateTo) },
      status: { in: ['completed', 'corrected'] },
    };
    if (filter.locationId) where.locationId = filter.locationId;

    const sessions = await this.prisma.workSession.findMany({
      where,
      include: { employee: { select: { id: true, fullName: true } } },
      orderBy: { date: 'asc' },
    });

    // Overview
    const uniqueEmployees = new Set(sessions.map((s) => s.employeeId));
    const totalWorkMinutes = sessions.reduce((sum, s) => sum + (s.totalWorkMinutes ?? 0), 0);
    const totalBreakMinutes = sessions.reduce((sum, s) => sum + (s.totalBreakMinutes ?? 0), 0);
    const overview = {
      totalEmployees: uniqueEmployees.size,
      totalSessions: sessions.length,
      totalWorkMinutes,
      totalWorkHours: +(totalWorkMinutes / 60).toFixed(2),
      totalBreakMinutes,
    };

    // By employee
    const empMap = new Map<string, { name: string; work: number; brk: number; days: number }>();
    for (const s of sessions) {
      const e = empMap.get(s.employeeId) ?? { name: s.employee.fullName, work: 0, brk: 0, days: 0 };
      e.work += s.totalWorkMinutes ?? 0;
      e.brk += s.totalBreakMinutes ?? 0;
      e.days += 1;
      empMap.set(s.employeeId, e);
    }
    const byEmployee = Array.from(empMap.entries())
      .map(([id, d]) => ({
        employeeId: id,
        employeeName: d.name,
        totalWorkMinutes: d.work,
        totalWorkHours: +(d.work / 60).toFixed(2),
        totalBreakMinutes: d.brk,
        workDays: d.days,
        avgWorkMinutesPerDay: d.days > 0 ? Math.round(d.work / d.days) : 0,
      }))
      .sort((a, b) => b.totalWorkMinutes - a.totalWorkMinutes);

    // By day
    const dayMap = new Map<string, { employees: Set<string>; work: number; brk: number }>();
    for (const s of sessions) {
      const key = s.date.toISOString().split('T')[0];
      const d = dayMap.get(key) ?? { employees: new Set(), work: 0, brk: 0 };
      d.employees.add(s.employeeId);
      d.work += s.totalWorkMinutes ?? 0;
      d.brk += s.totalBreakMinutes ?? 0;
      dayMap.set(key, d);
    }
    const byDay = Array.from(dayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, d]) => ({
        date,
        employeeCount: d.employees.size,
        totalWorkMinutes: d.work,
        totalWorkHours: +(d.work / 60).toFixed(2),
        totalBreakMinutes: d.brk,
      }));

    return { overview, byEmployee, byDay };
  }

  async generateExcel(filter: SummaryFilterDto): Promise<Buffer> {
    const where: Record<string, unknown> = {
      date: { gte: new Date(filter.dateFrom), lte: new Date(filter.dateTo) },
      status: { in: ['completed', 'corrected'] },
    };
    if (filter.locationId) where.locationId = filter.locationId;

    const sessions = await this.prisma.workSession.findMany({
      where,
      include: {
        employee: { select: { fullName: true, email: true } },
        location: { select: { name: true } },
        timeEvents: { orderBy: { eventTime: 'asc' } },
      },
      orderBy: [{ date: 'asc' }, { employee: { fullName: 'asc' } }],
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'WorkTime App';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Time Report');
    sheet.columns = [
      { header: 'Employee', key: 'employee', width: 25 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Date', key: 'date', width: 12 },
      { header: 'Clock In', key: 'clockIn', width: 10 },
      { header: 'Clock Out', key: 'clockOut', width: 10 },
      { header: 'Work (min)', key: 'workMin', width: 12 },
      { header: 'Break (min)', key: 'breakMin', width: 12 },
      { header: 'Work (h)', key: 'workH', width: 10 },
      { header: 'Status', key: 'status', width: 12 },
    ];
    sheet.getRow(1).font = { bold: true };

    for (const s of sessions) {
      const clockIn = s.timeEvents.find((e) => e.eventType === 'clock_in')?.eventTime;
      const clockOut = s.timeEvents.find((e) => e.eventType === 'clock_out')?.eventTime;
      sheet.addRow({
        employee: s.employee.fullName,
        email: s.employee.email ?? '',
        date: s.date.toISOString().split('T')[0],
        clockIn: clockIn ? clockIn.toISOString().substring(11, 16) : '',
        clockOut: clockOut ? clockOut.toISOString().substring(11, 16) : '',
        workMin: s.totalWorkMinutes ?? 0,
        breakMin: s.totalBreakMinutes ?? 0,
        workH: s.totalWorkMinutes ? +(s.totalWorkMinutes / 60).toFixed(2) : 0,
        status: s.status,
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
