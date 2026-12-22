import { NoFreeTagError, TagTakenError } from '../domain/errors';
import { Profile } from '../domain/profile';
import {
  type NewProfile,
  ProfileRepository,
} from '../domain/profile.repository';
import { Tag } from '../domain/tag';
import { TagGenerator } from '../domain/tag-generator';
import { GetOrCreateProfile } from './get-or-create-profile';

/** Reproduit les contraintes d'unicité de la base. */
class InMemoryProfileRepository extends ProfileRepository {
  private readonly profiles = new Map<string, Profile>();

  findByKeycloakId(keycloakId: string): Promise<Profile | undefined> {
    return Promise.resolve(this.profiles.get(keycloakId));
  }

  create(profile: NewProfile): Promise<Profile | undefined> {
    if (this.profiles.has(profile.keycloakId)) {
      return Promise.resolve(undefined);
    }
    return this.save({ id: `id-${profile.keycloakId}`, ...profile });
  }

  rename(id: string, pseudo: string, tag: Tag): Promise<Profile> {
    const profile = [...this.profiles.values()].find((p) => p.id === id);
    if (profile === undefined) {
      return Promise.reject(new Error('Profil introuvable'));
    }
    return this.save({ ...profile, pseudo, tag });
  }

  private save(props: {
    id: string;
    keycloakId: string;
    pseudo: string;
    tag: Tag;
  }): Promise<Profile> {
    const taken = [...this.profiles.values()].some(
      (other) =>
        other.id !== props.id &&
        other.tag.value === props.tag.value &&
        other.pseudo.toLowerCase() === props.pseudo.toLowerCase(),
    );
    if (taken) {
      return Promise.reject(new TagTakenError());
    }
    const profile = new Profile(props);
    this.profiles.set(profile.keycloakId, profile);
    return Promise.resolve(profile);
  }
}

/** Rend les tags donnés, dans l'ordre. */
class SequenceTagGenerator extends TagGenerator {
  constructor(private readonly values: number[]) {
    super();
  }

  next(): Tag {
    const value = this.values.shift();
    if (value === undefined) {
      throw new Error('Plus aucun tag prévu par le test');
    }
    return Tag.of(value);
  }
}

describe('GetOrCreateProfile', () => {
  let profiles: InMemoryProfileRepository;

  const useCase = (...tags: number[]) =>
    new GetOrCreateProfile(profiles, new SequenceTagGenerator(tags));

  beforeEach(() => {
    profiles = new InMemoryProfileRepository();
  });

  it('Cas passant – première visite : crée le profil avec un tag tiré au hasard', async () => {
    const profile = await useCase(4821).execute({
      keycloakId: 'kc-1',
      pseudo: 'Gandalf',
    });

    expect(profile.displayName).toBe('Gandalf#4821');
    expect(await profiles.findByKeycloakId('kc-1')).toBe(profile);
  });

  it('Cas passant – visite suivante : garde le même tag', async () => {
    await useCase(4821).execute({ keycloakId: 'kc-1', pseudo: 'Gandalf' });

    const profile = await useCase().execute({
      keycloakId: 'kc-1',
      pseudo: 'Gandalf',
    });

    expect(profile.tag.value).toBe(4821);
  });

  it('Cas passant – pseudos identiques : retire un tag déjà pris, même aux majuscules près', async () => {
    await useCase(4821).execute({ keycloakId: 'kc-1', pseudo: 'Gandalf' });

    const profile = await useCase(4821, 1307).execute({
      keycloakId: 'kc-2',
      pseudo: 'gandalf',
    });

    expect(profile.displayName).toBe('gandalf#1307');
  });

  it('Cas passant – changement de pseudo : tire un nouveau tag', async () => {
    await useCase(4821).execute({ keycloakId: 'kc-1', pseudo: 'Gandalf' });

    const profile = await useCase(1307).execute({
      keycloakId: 'kc-1',
      pseudo: 'Saroumane',
    });

    expect(profile.displayName).toBe('Saroumane#1307');
  });

  it('garde le tag quand seules les majuscules du pseudo changent', async () => {
    await useCase(4821).execute({ keycloakId: 'kc-1', pseudo: 'gandalf' });

    const profile = await useCase().execute({
      keycloakId: 'kc-1',
      pseudo: 'Gandalf',
    });

    expect(profile.displayName).toBe('Gandalf#4821');
  });

  it('tire un nouveau tag si la base refuse de garder le tag', async () => {
    await useCase(4821).execute({ keycloakId: 'kc-1', pseudo: 'gandalf' });
    vi.spyOn(profiles, 'rename').mockRejectedValueOnce(new TagTakenError());

    const profile = await useCase(1307).execute({
      keycloakId: 'kc-1',
      pseudo: 'Gandalf',
    });

    expect(profile.displayName).toBe('Gandalf#1307');
  });

  it('laisse passer une autre erreur quand seules les majuscules changent', async () => {
    await useCase(4821).execute({ keycloakId: 'kc-1', pseudo: 'gandalf' });
    vi.spyOn(profiles, 'rename').mockRejectedValueOnce(
      new Error('Base indisponible'),
    );

    await expect(
      useCase().execute({ keycloakId: 'kc-1', pseudo: 'Gandalf' }),
    ).rejects.toThrow('Base indisponible');
  });

  it('relit le profil créé par une requête simultanée', async () => {
    await useCase(4821).execute({ keycloakId: 'kc-1', pseudo: 'Gandalf' });
    vi.spyOn(profiles, 'findByKeycloakId').mockResolvedValueOnce(undefined);

    const profile = await useCase(1307).execute({
      keycloakId: 'kc-1',
      pseudo: 'Gandalf',
    });

    expect(profile.displayName).toBe('Gandalf#4821');
  });

  it('abandonne après 20 tirages déjà pris', async () => {
    await useCase(4821).execute({ keycloakId: 'kc-1', pseudo: 'Gandalf' });

    const execution = useCase(...Array<number>(20).fill(4821)).execute({
      keycloakId: 'kc-2',
      pseudo: 'Gandalf',
    });

    await expect(execution).rejects.toThrow(NoFreeTagError);
  });

  it('laisse passer les autres erreurs du stockage', async () => {
    vi.spyOn(profiles, 'create').mockRejectedValueOnce(
      new Error('Base indisponible'),
    );

    await expect(
      useCase(4821).execute({ keycloakId: 'kc-1', pseudo: 'Gandalf' }),
    ).rejects.toThrow('Base indisponible');
  });
});
