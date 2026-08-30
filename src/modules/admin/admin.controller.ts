import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AdminKeyGuard } from './admin-key.guard.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { ProfilesService } from '../profiles/profiles.service.js';
import { hashPassword } from '../../auth/password.js';

@Controller('admin/users')
@UseGuards(AdminKeyGuard)
export class AdminController {
  constructor(private readonly profiles: ProfilesService) {}

  @Get()
  list() {
    return this.profiles.listPublic();
  }

  @Post()
  async create(@Body() dto: CreateUserDto) {
    const passwordHash = await hashPassword(dto.password);
    return this.profiles.createUser({
      fullName: dto.fullName,
      phone: dto.phone,
      ci: dto.ci,
      passwordHash,
    });
  }

  @Post(':id/password')
  async resetPassword(@Param('id') id: string, @Body() dto: ResetPasswordDto) {
    return this.profiles.setPassword(id, await hashPassword(dto.password));
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.profiles.removeUser(id);
  }
}
