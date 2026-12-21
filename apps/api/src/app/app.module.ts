import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { IdentityModule } from '@rolliste/identity';
import { AuthModule } from '../auth/auth.module';
import { validateEnv } from '../config/env';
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
    IdentityModule,
  ],
})
export class AppModule {}
