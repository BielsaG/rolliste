import { Profile } from './profile';
import { Tag } from './tag';

const gandalf = new Profile({
  id: 'id-profil',
  keycloakId: 'id-keycloak',
  pseudo: 'Gandalf',
  tag: Tag.of(4821),
});

describe('Profile', () => {
  it('affiche le pseudo suivi du tag', () => {
    expect(gandalf.displayName).toBe('Gandalf#4821');
  });

  it('reconnaît un pseudo qui ne diffère que par les majuscules', () => {
    expect(gandalf.isSamePseudo('gANDALF')).toBe(true);
    expect(gandalf.isSamePseudo('Gandalf2')).toBe(false);
  });
});
