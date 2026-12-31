import { AuthenticationModule } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { KeycloakJwtProvider } from './keycloak-jwt.provider';

/** Toutes les routes exigent un jeton valide, sauf celles marquées `@Public()`. */
@Module({
  imports: [AuthenticationModule.forRoot()],
  providers: [KeycloakJwtProvider],
})
export class AuthModule {}
