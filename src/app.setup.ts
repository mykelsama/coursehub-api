import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Server, ServerOptions } from 'socket.io';

/** Adaptador Socket.IO que aplica a los WebSockets los mismos orígenes CORS que a HTTP. */
class CorsIoAdapter extends IoAdapter {
  constructor(
    app: INestApplication,
    private readonly origins: string[],
  ) {
    super(app);
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    return super.createIOServer(port, {
      ...options,
      cors: { origin: this.origins },
    } as ServerOptions);
  }
}

/**
 * Configuración compartida entre `main.ts` y las pruebas e2e, para que las
 * pruebas ejerciten exactamente la misma aplicación que se despliega.
 */
export function configureApp(app: INestApplication): void {
  // Versionado por URI (/v1/courses). Se aplica antes de generar el
  // documento OpenAPI para que la documentación refleje las rutas reales.
  app.enableVersioning({ type: VersioningType.URI });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const config = app.get(ConfigService);

  const origins = config
    .getOrThrow<string>('CORS_ORIGINS')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: origins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.useWebSocketAdapter(new CorsIoAdapter(app, origins));
}

export const DOCS_PATH = 'docs';

/**
 * Publica la interfaz Swagger en /docs y el documento OpenAPI en /docs-json.
 * Debe llamarse después de `configureApp` (el versionado ya está activo).
 */
export function setupDocs(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('CourseHub API')
    .setDescription(
      'API de cursos, estudiantes y matrículas. Las rutas protegidas requieren ' +
        'un token JWT (Bearer) obtenido en POST /v1/auth/login. Todos los ' +
        'errores comparten la forma { statusCode, path, timestamp, message }.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(DOCS_PATH, app, document, {
    jsonDocumentUrl: `${DOCS_PATH}-json`,
  });
}
