import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('returns auth service health', () => {
    const controller = new HealthController();

    expect(controller.check()).toEqual({
      status: 'ok',
      service: 'auth-svc',
    });
  });
});
