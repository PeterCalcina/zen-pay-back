import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AppController } from './app.controller';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: ConfigService,
          useValue: { get: () => 'ZenPay' },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  it('returns health', () => {
    expect(appController.health()).toEqual({ ok: true, name: 'ZenPay' });
  });
});
