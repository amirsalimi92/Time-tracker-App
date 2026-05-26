import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { TicketsService, CreateTicketDto, ReviewTicketDto } from './tickets.service';

@ApiTags('tickets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tickets')
export class TicketsController {
  constructor(private readonly service: TicketsService) {}

  @Get()
  @Roles('shift_manager')
  findAll(@Query() query: { status?: string; locationId?: string }) {
    return this.service.findAll(query);
  }

  @Post()
  @Roles('shift_manager')
  create(@Body() dto: CreateTicketDto, @Req() req: any) {
    return this.service.create(dto, req.user.id);
  }

  @Patch(':id/approve')
  @Roles('manager')
  approve(@Param('id') id: string, @Body() dto: ReviewTicketDto, @Req() req: any) {
    return this.service.approve(id, dto, req.user.id);
  }

  @Patch(':id/reject')
  @Roles('manager')
  reject(@Param('id') id: string, @Body() dto: ReviewTicketDto, @Req() req: any) {
    return this.service.reject(id, dto, req.user.id);
  }

  @Patch(':id/cancel')
  @Roles('shift_manager')
  cancel(@Param('id') id: string, @Req() req: any) {
    return this.service.cancel(id, req.user.id);
  }
}
