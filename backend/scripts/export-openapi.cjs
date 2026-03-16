require('reflect-metadata');

const { mkdirSync, writeFileSync } = require('node:fs');
const { dirname, resolve } = require('node:path');

const { NestFactory } = require('@nestjs/core');
const { SwaggerModule } = require('@nestjs/swagger');

async function main() {
  const { AppModule } = require('../dist/src/app.module');
  const { buildSwaggerConfig, configureApp } = require('../dist/src/app.setup');

  console.log('Generando OpenAPI versionado...');
  const app = await NestFactory.create(AppModule, { logger: false });
  configureApp(app);
  await app.init();

  const document = SwaggerModule.createDocument(app, buildSwaggerConfig());
  const outputPath = resolve(__dirname, '../docs/openapi/arduino-store-api.v1.json');

  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, JSON.stringify(document, null, 2), 'utf-8');

  await app.close();
  console.log(`OpenAPI exportado en ${outputPath}`);
}

main().catch((error) => {
  console.error('No se pudo exportar OpenAPI:', error);
  process.exitCode = 1;
});
