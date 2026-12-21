import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Env } from '../config/env';

const API_VERSION = '0.1.0'; // x-release-please-version

export const OPENAPI_PATH = 'docs';

/** Réglages communs au démarrage et aux tests. */
export function configureApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  app.enableShutdownHooks();

  if (config.get('NODE_ENV', { infer: true }) !== 'production') {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('API Rolliste')
        .setDescription(
          "API de Rolliste, l'application compagnon des parties de jeu de rôle sur table.",
        )
        .setVersion(API_VERSION)
        .addBearerAuth()
        .build(),
    );
    SwaggerModule.setup(OPENAPI_PATH, app, document);
  }
}
