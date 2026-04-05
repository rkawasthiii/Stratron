import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getGatewayInfo() {
    return {
      service: 'gateway',
      status: 'ready',
      mode: 'tenant-aware-edge-service',
    };
  }

  getHealth() {
    return {
      status: 'ok',
      service: 'gateway',
    };
  }
}
