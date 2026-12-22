import type { Tag } from './tag';

export interface ProfileProps {
  readonly id: string;
  /** Identifiant Keycloak (`sub` du jeton). */
  readonly keycloakId: string;
  readonly pseudo: string;
  readonly tag: Tag;
}

/** Profil local du joueur, créé à sa première visite. */
export class Profile {
  readonly id: string;
  readonly keycloakId: string;
  readonly pseudo: string;
  readonly tag: Tag;

  constructor(props: ProfileProps) {
    this.id = props.id;
    this.keycloakId = props.keycloakId;
    this.pseudo = props.pseudo;
    this.tag = props.tag;
  }

  /** Pseudo suivi du tag, ex. `Gandalf#4821`. */
  get displayName(): string {
    return `${this.pseudo}#${this.tag.value}`;
  }

  /** Vrai si le nouveau pseudo ne diffère que par les majuscules : le joueur garde alors son tag. */
  isSamePseudo(pseudo: string): boolean {
    return this.pseudo.toLowerCase() === pseudo.toLowerCase();
  }
}
