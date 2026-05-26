import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { TimeRecordsService, RecordEventDto, SessionFilterDto, UpdateEventTimeDto } from './time-records.service';

@ApiTags('time-records')
@Controller('time-records')
export class TimeRecordsController {
  constructor(private readonly service: TimeRecordsService) {}

  @Post('event')
  recordEvent(@Body() dto: RecordEventDto) {
    // Kiosk posts this — actor = the employee themselves
    return this.service.recordEvent(dto, dto.employeeId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('shift_manager')
  @Get()
  listSessions(@Query() query: SessionFilterDto) {
    return this.service.listSessions(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('shift_manager')
  @Get(':sessionId')
  getSession(@Param('sessionId') sessionId: string) {
    return this.service.getSession(sessionId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('manager')
  @Patch('events/:eventId')
  updateEventTime(@Param('eventId') eventId: string, @Body() dto: UpdateEventTimeDto, @Req() req: any) {
    return this.service.updateEventTime(eventId, dto, req.user.id);
  }
}
