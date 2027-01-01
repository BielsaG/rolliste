import { AuthenticationStorage } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import type { Kysely } from 'kysely';
import { GetOrCreateProfile } from './application/get-or-create-profile';
import { ProfileRepository } from './domain/profile.repository';
import { TagGenerator } from './domain/tag-generator';
import {
  IDENTITY_MODULE_OPTIONS,
  IdentityConfigurableModule,
  type IdentityModuleOptions,
} from './identity.module-definition';
import { RandomTagGenerator } from './infrastructure/random-tag-generator';
import { createDatabase } from './infrastructure/persistence/database';
import { KyselyLoginAttemptStore } from './infrastructure/persistence/kysely-login-attempt.store';
import { KyselyProfileRepository } from './infrastructure/persistence/kysely-profile.repository';
import { KyselySessionStore } from './infrastructure/persistence/kysely-session.store';
import type { IdentityDatabase } from './infrastructure/persistence/types';
import { KeycloakAccountResolver } from './infrastructure/session/keycloak-account.resolver';
import { KeycloakSessions } from './infrastructure/session/keycloak-sessions';
import { KeycloakTokenClient } from './infrastructure/session/keycloak-token.client';
import { LoginTokens } from './infrastructure/session/login-tokens';
import { TokenCipher } from './infrastructure/session/token-cipher';
import { WebSessionProvider } from './infrastructure/session/web-session.provider';
import { AuthController } from './presentation/http/auth.controller';
import { MeController } from './presentation/http/me.controller';

const IDENTITY_DATABASE = Symbol('IDENTITY_DATABASE');

/** Contexte « identity » : compte et profil du joueur, sessions du site MJ. */
@Module({
  controllers: [AuthController, MeController],
  providers: [
    {
      provide: IDENTITY_DATABASE,
      inject: [IDENTITY_MODULE_OPTIONS],
      useFactory: ({ pool }: IdentityModuleOptions) => createDatabase(pool),
    },
    {
      provide: ProfileRepository,
      inject: [IDENTITY_DATABASE],
      useFactory: (db: Kysely<IdentityDatabase>) =>
        new KyselyProfileRepository(db),
    },
    { provide: TagGenerator, useClass: RandomTagGenerator },
    {
      // Le cas d'usage reste sans décorateur : il ne dépend que du domaine.
      provide: GetOrCreateProfile,
      inject: [ProfileRepository, TagGenerator],
      useFactory: (profiles: ProfileRepository, tags: TagGenerator) =>
        new GetOrCreateProfile(profiles, tags),
    },
    LoginTokens,
    KeycloakAccountResolver,
    WebSessionProvider,
    {
      provide: KeycloakSessions,
      inject: [KyselySessionStore, IDENTITY_MODULE_OPTIONS],
      useFactory: (
        sessions: KyselySessionStore,
        { keycloak }: IdentityModuleOptions,
      ) => new KeycloakSessions(sessions, new KeycloakTokenClient(keycloak)),
    },
    {
      provide: KyselySessionStore,
      inject: [
        IDENTITY_DATABASE,
        IDENTITY_MODULE_OPTIONS,
        LoginTokens,
        AuthenticationStorage,
      ],
      useFactory: (
        db: Kysely<IdentityDatabase>,
        { sessionEncryptionKey }: IdentityModuleOptions,
        loginTokens: LoginTokens,
        storage: AuthenticationStorage,
      ) => {
        const cipher = new TokenCipher(sessionEncryptionKey);
        const sessions = new KyselySessionStore(db, cipher, loginTokens);
        storage.registerSource({
          sessions,
          oidcStates: new KyselyLoginAttemptStore(db),
        });
        return sessions;
      },
    },
  ],
})
export class IdentityModule extends IdentityConfigurableModule {}
