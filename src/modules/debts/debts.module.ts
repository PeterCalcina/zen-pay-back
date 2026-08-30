import { Module } from '@nestjs/common';
import { DebtsService } from './debts.service.js';
import { DebtsController } from './debts.controller.js';
import { PrismaModule } from '../../system-core/prisma/prisma.module.js';
import { AuthModule } from '../../auth/auth.module.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [DebtsController],
  providers: [DebtsService],
  exports: [DebtsService],
})
export class DebtsModule {}
