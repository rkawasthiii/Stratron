import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  it('returns gateway metadata', () => {
    expect(appController.getRoot()).toEqual({
      service: 'gateway',
      status: 'ready',
      mode: 'tenant-aware-edge-service',
    });
  });

  it('returns health metadata', () => {
    expect(appController.getHealth()).toEqual({
      status: 'ok',
      service: 'gateway',
    });
  });
});
