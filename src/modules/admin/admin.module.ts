import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller.js';
import { AdminKeyGuard } from './admin-key.guard.js';
import { ProfilesModule } from '../profiles/profiles.module.js';

@Module({
  imports: [ProfilesModule],
  controllers: [AdminController],
  providers: [AdminKeyGuard],
})
export class AdminModule {}
