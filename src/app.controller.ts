import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Controller()
export class AppController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  health() {
    return {
      ok: true,
      name: this.config.get<string>('appName') || 'ZenPay',
    };
  }
}
