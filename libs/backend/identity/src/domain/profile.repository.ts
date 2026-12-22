import type { Profile } from './profile';
import type { Tag } from './tag';

export interface NewProfile {
  readonly keycloakId: string;
  readonly pseudo: string;
  readonly tag: Tag;
}

/**
 * Stockage des profils. Le stockage garantit l'unicité : un profil par compte Keycloak, et un
 * tag par pseudo sans tenir compte des majuscules.
 */
export abstract class ProfileRepository {
  abstract findByKeycloakId(keycloakId: string): Promise<Profile | undefined>;

  /**
   * @returns `undefined` si le compte a déjà un profil (création simultanée).
   * @throws TagTakenError
   */
  abstract create(profile: NewProfile): Promise<Profile | undefined>;

  /** @throws TagTakenError */
  abstract rename(id: string, pseudo: string, tag: Tag): Promise<Profile>;
}
