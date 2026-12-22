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
import { KyselyProfileRepository } from './infrastructure/persistence/kysely-profile.repository';
import type { IdentityDatabase } from './infrastructure/persistence/types';
import { MeController } from './presentation/http/me.controller';

const IDENTITY_DATABASE = Symbol('IDENTITY_DATABASE');

/** Contexte « identity » : compte et profil du joueur. */
@Module({
  controllers: [MeController],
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
  ],
})
export class IdentityModule extends IdentityConfigurableModule {}
