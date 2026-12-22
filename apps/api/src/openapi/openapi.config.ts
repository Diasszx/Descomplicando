import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';
import { patchNestJsSwagger } from 'nestjs-zod';
import { env } from '../config/env';

let isPatched = false;

export function ensureZodSwaggerPatched(): void {
  if (!isPatched) {
    patchNestJsSwagger();
    isPatched = true;
  }
}

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  ensureZodSwaggerPatched();

  const config = new DocumentBuilder()
    .setTitle('FonoGames API')
    .setDescription(
      'Contrato oficial da API da FonoGames (fonte única de verdade para Web e Mobile Flutter).',
    )
    .setVersion('0.1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Token ID JWT emitido pelo Firebase Authentication',
      },
      'bearer',
    )
    .build();

  return SwaggerModule.createDocument(app, config);
}

export function setupSwagger(app: INestApplication): void {
  if (env.NODE_ENV === 'production') {
    return;
  }

  const document = createOpenApiDocument(app);
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'openapi.json',
    swaggerOptions: {
      persistAuthorization: true,
    },
  });
}
