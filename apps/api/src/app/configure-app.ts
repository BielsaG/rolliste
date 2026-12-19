import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Env } from '../config/env';

/** Version de l'API, tenue à jour par release-please (même version que le dépôt). */
const API_VERSION = '0.0.0'; // x-release-please-version

/** Chemin de la documentation OpenAPI (le JSON est servi sur `/docs-json`). */
export const OPENAPI_PATH = 'docs';

/**
 * Réglages communs de l'application, partagés par le démarrage (`main.ts`) et les tests.
 *
 * @param app Application Nest créée mais pas encore démarrée.
 */
export function configureApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  // Ferme proprement les connexions (base, etc.) à l'arrêt du conteneur.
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
        .build(),
    );
    SwaggerModule.setup(OPENAPI_PATH, app, document);
  }
}
