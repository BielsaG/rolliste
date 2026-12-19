import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { configureApp } from './app/configure-app';
import type { Env } from './config/env';

/** Démarre l'API Rolliste. */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  const port = app
    .get<ConfigService<Env, true>>(ConfigService)
    .get('API_PORT', { infer: true });
  await app.listen(port);

  // Signal attendu par « nx serve » pour savoir que le serveur est prêt.
  if (process.env['NX_READY_SIGNAL_SOCKET']) {
    try {
      // Import dynamique, pour que webpack n'embarque pas ce module.
      const load = new Function('s', 'return import(s)') as (
        s: string,
      ) => Promise<{ emitReadySignal(server: unknown): boolean }>;
      (await load('@nx/js/ready-signal')).emitReadySignal(app.getHttpServer());
    } catch {
      // @nx/js absent : lancement hors de Nx.
    }
  }
  Logger.log(`API démarrée sur http://localhost:${port}`, 'Bootstrap');
}

bootstrap().catch((error: unknown) => {
  Logger.error(
    error instanceof Error ? error.message : String(error),
    'Bootstrap',
  );
  process.exit(1);
});
