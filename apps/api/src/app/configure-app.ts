import { type INestApplication, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { SESSION_COOKIE } from '../auth/auth.module';
import type { Env } from '../config/env';

const API_VERSION = '0.3.0'; // x-release-please-version

const ROUTE_PREFIX = 'api';
const ROUTE_VERSION = '1';
const OPENAPI_PATH = `${ROUTE_PREFIX}/v${ROUTE_VERSION}/docs`;

/** Réglages communs au démarrage et aux tests. */
export function configureApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  app.enableShutdownHooks();
  // Refuse les modifications demandées par un autre site (403).
  app.enableCsrfProtection();
  // Avant la génération d'OpenAPI, qui lit les adresses définitives.
  app.setGlobalPrefix(ROUTE_PREFIX);
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: ROUTE_VERSION,
  });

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
        .addCookieAuth(SESSION_COOKIE)
        .build(),
    );
    SwaggerModule.setup(OPENAPI_PATH, app, document);
  }
}
