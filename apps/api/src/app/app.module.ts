import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from '../config/env';
import { HealthModule } from '../health/health.module';

/**
 * Module racine : point de composition du monolithe modulaire.
 * Les modules métier (identity, character, play, content) y seront branchés.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // 12-factor : la configuration vient de l'environnement. En local, Nx charge
      // le fichier .env à la racine du dépôt avant de lancer l'API.
      ignoreEnvFile: true,
      validate: validateEnv,
    }),
    HealthModule,
  ],
})
export class AppModule {}
