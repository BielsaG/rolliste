import { NoFreeTagError, TagTakenError } from '../domain/errors';
import type { Profile } from '../domain/profile';
import type { ProfileRepository } from '../domain/profile.repository';
import type { Tag } from '../domain/tag';
import type { TagGenerator } from '../domain/tag-generator';

/** Tirages tentés avant d'abandonner : au-delà, le pseudo est presque saturé. */
const MAX_DRAWS = 20;

export interface PlayerIdentity {
  readonly keycloakId: string;
  readonly pseudo: string;
}

/**
 * Renvoie le profil du joueur connecté : le crée à sa première visite, et tire un nouveau tag
 * quand son pseudo change (sauf si seules les majuscules changent).
 */
export class GetOrCreateProfile {
  constructor(
    private readonly profiles: ProfileRepository,
    private readonly tags: TagGenerator,
  ) {}

  /** @throws NoFreeTagError si aucun tag libre n'est trouvé pour le pseudo. */
  async execute(identity: PlayerIdentity): Promise<Profile> {
    const { keycloakId, pseudo } = identity;
    const profile = await this.profiles.findByKeycloakId(keycloakId);

    if (profile === undefined) {
      const created = await this.withFreeTag(pseudo, (tag) =>
        this.profiles.create({ keycloakId, pseudo, tag }),
      );
      // Une requête simultanée a créé le profil la première : on le relit.
      return created ?? this.execute(identity);
    }
    if (profile.pseudo === pseudo) {
      return profile;
    }
    if (profile.isSamePseudo(pseudo)) {
      try {
        return await this.profiles.rename(profile.id, pseudo, profile.tag);
      } catch (error) {
        // PostgreSQL et JavaScript peuvent différer sur les minuscules de rares caractères.
        if (!(error instanceof TagTakenError)) {
          throw error;
        }
      }
    }
    return this.withFreeTag(pseudo, (tag) =>
      this.profiles.rename(profile.id, pseudo, tag),
    );
  }

  private async withFreeTag<T>(
    pseudo: string,
    save: (tag: Tag) => Promise<T>,
  ): Promise<T> {
    for (let draw = 0; draw < MAX_DRAWS; draw++) {
      try {
        return await save(this.tags.next());
      } catch (error) {
        if (!(error instanceof TagTakenError)) {
          throw error;
        }
      }
    }
    throw new NoFreeTagError(pseudo);
  }
}
