import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp, setupDocs } from './app.setup.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);

  const config = app.get(ConfigService);

  // La documentación interactiva solo se expone fuera de producción.
  if (config.getOrThrow<string>('NODE_ENV') !== 'production') {
    setupDocs(app);
  }

  await app.listen(config.getOrThrow<number>('PORT'));
}
bootstrap();
