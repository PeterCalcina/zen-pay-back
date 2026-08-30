import { Module } from '@nestjs/common';
import { DebtorsService } from './debtors.service.js';
import { DebtorsController } from './debtors.controller.js';
import { PrismaModule } from '../../system-core/prisma/prisma.module.js';
import { AuthModule } from '../../auth/auth.module.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [DebtorsController],
  providers: [DebtorsService],
  exports: [DebtorsService],
})
export class DebtorsModule {}
