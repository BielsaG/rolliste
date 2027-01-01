import {
  AuthenticationRegistry,
  type SessionRecord,
} from '@nestjs/authentication';
import { WebSessionProvider } from './web-session.provider';

describe('WebSessionProvider', () => {
  const provider = new WebSessionProvider(new AuthenticationRegistry());
  const session: SessionRecord = {
    id: 'empreinte',
    userId: 'id-profil',
    createdAt: new Date(),
    lastActiveAt: new Date(),
    expiresAt: new Date(),
  };

  it('reconnaît le MJ lu avec sa session', () => {
    const player = { keycloakId: 'kc-merlin', pseudo: 'Merlin' };

    expect(provider['validate']({ ...session, extra: { player } })).toEqual(
      player,
    );
  });

  it('refuse une session sans joueur', () => {
    expect(provider['validate'](session)).toBeNull();
  });
});
