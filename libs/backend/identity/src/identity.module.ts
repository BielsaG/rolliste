import { Module } from '@nestjs/common';
import { MeController } from './presentation/http/me.controller';

/** Contexte « identity » : compte et profil du joueur. */
@Module({
  controllers: [MeController],
})
export class IdentityModule {}
