import { Module, Global } from '@nestjs/common';
import { KafkaService } from './kafka.service';

// @Global() means KafkaService is available everywhere
// without importing KafkaModule in every module
@Global()
@Module({
  providers: [KafkaService],
  exports: [KafkaService],
})
export class KafkaModule {}