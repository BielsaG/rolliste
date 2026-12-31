import { ConflictException } from '@nestjs/common';
import type { GetOrCreateProfile } from '../../application/get-or-create-profile';
import { NoFreeTagError } from '../../domain/errors';
import { Profile } from '../../domain/profile';
import { Tag } from '../../domain/tag';
import { MeController } from './me.controller';

const player = { keycloakId: 'id-keycloak', pseudo: 'Gandalf' };

function controllerWith(execute: () => Promise<Profile>): MeController {
  const useCase = { execute };
  return new MeController(useCase as unknown as GetOrCreateProfile);
}

describe('MeController', () => {
  it('renvoie le pseudo et le tag du joueur connecté', async () => {
    const profile = new Profile({
      id: 'id-profil',
      ...player,
      tag: Tag.of(4821),
    });

    await expect(
      controllerWith(() => Promise.resolve(profile)).me(player),
    ).resolves.toEqual({
      pseudo: 'Gandalf',
      tag: 4821,
      displayName: 'Gandalf#4821',
    });
  });

  it('répond 409 quand plus aucun tag n’est libre', async () => {
    const controller = controllerWith(() =>
      Promise.reject(new NoFreeTagError('Gandalf')),
    );

    await expect(controller.me(player)).rejects.toThrow(ConflictException);
  });

  it('laisse passer les autres erreurs', async () => {
    const controller = controllerWith(() =>
      Promise.reject(new Error('Base indisponible')),
    );

    await expect(controller.me(player)).rejects.toThrow('Base indisponible');
  });
});
