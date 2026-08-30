import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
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
    PrismaModule,
    AuthModule,
    AdminModule,
    ProfilesModule,
    DebtorsModule,
    DebtsModule,
    PaymentsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
