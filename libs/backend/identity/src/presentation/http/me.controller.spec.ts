import { MeController } from './me.controller';

describe('MeController', () => {
  it('renvoie le pseudo du joueur connecté', () => {
    const controller = new MeController();

    expect(
      controller.me({ keycloakId: 'id-keycloak', pseudo: 'Gandalf' }),
    ).toEqual({
      pseudo: 'Gandalf',
    });
  });
});
