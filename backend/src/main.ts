import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const { apiPrefix } = configureApp(app);
  const port = Number(process.env.PORT || 3000);

  await app.listen(port);

  console.log(`API running on http://localhost:${port}${apiPrefix}`);
}

bootstrap().catch((error: unknown) => {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    console.error(
      'No se pudo iniciar el backend porque PostgreSQL no responde. Levanta la base configurada en backend/.env (por defecto localhost:5433) y luego reintenta con `npm run start:dev`.',
    );
  }

  console.error(error);
  process.exit(1);
});
