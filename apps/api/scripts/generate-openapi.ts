import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { createOpenApiDocument } from '../src/openapi/openapi.config';

async function generateOpenApi(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });
  const document = createOpenApiDocument(app);

  const outputPath = resolve(__dirname, '..', 'openapi.json');
  writeFileSync(outputPath, `${JSON.stringify(document, null, 2)}\n`, 'utf-8');

  await app.close();
  console.log(`OpenAPI schema gerado em: ${outputPath}`);
  process.exit(0);
}

generateOpenApi().catch((error: unknown) => {
  console.error('Falha ao gerar openapi.json:', error);
  process.exit(1);
});
