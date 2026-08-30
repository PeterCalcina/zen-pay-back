import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { CurrentUser } from '../../common/decorators/current-user.js';
import type { JwtPayload } from '../../auth/jwt-auth.guard.js';
import { DebtorsService } from './debtors.service.js';
import { CreateDebtorDto } from './dto/debtors.dto.js';
import { MergeDebtorsDto } from './dto/merge-debtors.dto.js';

@Controller('debtors')
@UseGuards(JwtAuthGuard)
export class DebtorsController {
  constructor(private readonly debtorsService: DebtorsService) {}

  @Get()
  list(@CurrentUser() user: JwtPayload) {
    return this.debtorsService.list(user.sub);
  }

  @Post('merge')
  merge(@CurrentUser() user: JwtPayload, @Body() dto: MergeDebtorsDto) {
    return this.debtorsService.merge(user.sub, dto.ids);
  }

  @Get(':id')
  findOne(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.debtorsService.findOne(user.sub, id);
  }

  @Post()
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateDebtorDto) {
    return this.debtorsService.create(user.sub, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: CreateDebtorDto,
  ) {
    return this.debtorsService.update(user.sub, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.debtorsService.remove(user.sub, id);
  }
}
