import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable class-validator on every request body globally
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,       // strip unknown fields automatically
      forbidNonWhitelisted: true, // throw error if unknown fields sent
      transform: true,       // auto-convert types (string "3" → number 3)
    }),
  );

  const port = process.env.AUTH_SERVICE_PORT || 3001;
  await app.listen(port);
  console.log(`Auth service running on http://localhost:${port}`);
}

bootstrap();