import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { PrismaModule } from './system-core/prisma/prisma.module.js';
import { databaseConfig } from './system-core/config/database.config.js';
import { appConfig } from './system-core/config/app.config.js';

import { AuthModule } from './auth/auth.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { ProfilesModule } from './modules/profiles/profiles.module.js';
import { DebtorsModule } from './modules/debtors/debtors.module.js';
import { DebtsModule } from './modules/debts/debts.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, appConfig],
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    AuthModule,
    AdminModule,
    ProfilesModule,
    DebtorsModule,
    DebtsModule,
    PaymentsModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
