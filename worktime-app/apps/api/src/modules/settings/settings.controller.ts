import { Controller, Get, Patch, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { IsOptional, IsString, Allow } from 'class-validator';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { SettingsService } from './settings.service';

class UpdateSettingDto {
  @Allow() value: unknown;
  @IsOptional() @IsString() locationId?: string;
}

@ApiTags('settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly service: SettingsService) {}

  @Get()
  @Roles('shift_manager')
  getAll(@Query('locationId') locationId?: string) {
    return this.service.getAll(locationId);
  }

  @Patch(':key')
  @Roles('shift_manager')
  update(@Param('key') key: string, @Body() dto: UpdateSettingDto, @Req() req: any) {
    return this.service.update(key, dto.value, dto.locationId, req.user.id);
  }
}
