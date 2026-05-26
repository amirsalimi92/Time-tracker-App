import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Req, HttpCode } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { EmployeesService, CreateEmployeeDto, UpdateEmployeeDto } from './employees.service';

@ApiTags('employees')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('employees')
export class EmployeesController {
  constructor(private readonly service: EmployeesService) {}

  @Get()
  @Roles('shift_manager')
  findAll(@Query() query: { locationId?: string; role?: string; isActive?: string }) {
    const isActive = query.isActive !== undefined ? query.isActive === 'true' : undefined;
    return this.service.findAll({ locationId: query.locationId, role: query.role, isActive });
  }

  @Get(':id')
  @Roles('manager')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles('manager')
  create(@Body() dto: CreateEmployeeDto, @Req() req: any) {
    return this.service.create(dto, req.user.id);
  }

  @Patch(':id')
  @Roles('manager')
  update(@Param('id') id: string, @Body() dto: UpdateEmployeeDto, @Req() req: any) {
    return this.service.update(id, dto, req.user.id);
  }

  @Delete(':id')
  @Roles('manager')
  @HttpCode(204)
  deactivate(@Param('id') id: string, @Req() req: any) {
    return this.service.deactivate(id, req.user.id);
  }

  @Delete(':id/permanent')
  @Roles('manager')
  @HttpCode(204)
  hardDelete(@Param('id') id: string, @Req() req: any) {
    return this.service.hardDelete(id, req.user.id);
  }
}
