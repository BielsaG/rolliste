import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { IdentityModule } from '@rolliste/identity';
import type { Pool } from 'pg';
import { AuthModule, WEB_CLIENT_ID } from '../auth/auth.module';
import { type Env, validateEnv } from '../config/env';
import { DatabaseModule, PG_POOL } from '../database/database.module';
import { HealthModule } from '../health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Nx charge déjà le .env de la racine.
      ignoreEnvFile: true,
      validate: validateEnv,
    }),
    AuthModule,
    HealthModule,
    IdentityModule.registerAsync({
      imports: [DatabaseModule],
      inject: [PG_POOL, ConfigService],
      useFactory: (pool: Pool, config: ConfigService<Env, true>) => ({
        pool,
        webUrl: config.get('WEB_URL', { infer: true }),
        keycloak: {
          issuerUrl: config.get('KEYCLOAK_ISSUER_URL', { infer: true }),
          clientId: WEB_CLIENT_ID,
          clientSecret: config.get('KEYCLOAK_WEB_CLIENT_SECRET', {
            infer: true,
          }),
        },
        sessionEncryptionKey: Buffer.from(
          config.get('SESSION_ENCRYPTION_KEY', { infer: true }),
          'base64',
        ),
      }),
    }),
  ],
})
export class AppModule {}
