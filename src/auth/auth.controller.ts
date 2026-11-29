import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard, type JwtPayload } from './jwt-auth.guard.js';
import { ProfilesService } from '../modules/profiles/profiles.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly profiles: ProfilesService,
  ) {}

  @Post('login')
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.identifier, dto.password);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@Req() request: { user: JwtPayload }) {
    const profile = await this.profiles.findById(request.user.sub);
    if (!profile) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return { profile: this.profiles.toPublic(profile) };
  }
}
