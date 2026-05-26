import { Controller, Post, Body, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { IsString, IsNotEmpty } from 'class-validator';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

class LoginDto {
  @IsString() @IsNotEmpty() username: string;
  @IsString() @IsNotEmpty() password: string;
}

class RefreshDto {
  @IsString() @IsNotEmpty() refreshToken: string;
}

class KioskIdentifyDto {
  @IsString() @IsNotEmpty() alias: string;
  @IsString() @IsNotEmpty() locationId: string;
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Admin panel login' })
  login(@Body() dto: LoginDto) {
    return this.authService.adminLogin(dto.username, dto.password);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh JWT token' })
  refresh(@Body() dto: RefreshDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('kiosk/identify')
  @ApiOperation({ summary: 'Kiosk alias lookup' })
  kioskIdentify(@Body() dto: KioskIdentifyDto) {
    return this.authService.kioskIdentify(dto.alias, dto.locationId);
  }
}
