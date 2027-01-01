import { ConfigurableModuleBuilder } from '@nestjs/common';
import type { Pool } from 'pg';
import type { KeycloakClientOptions } from './infrastructure/session/keycloak-token.client';

export interface IdentityModuleOptions {
  /** Connexions PostgreSQL de l'API, partagées entre les modules. */
  readonly pool: Pool;
  /** Adresse du site MJ, ouverte après la connexion. */
  readonly webUrl: string;
  /** Client Keycloak du site MJ. */
  readonly keycloak: KeycloakClientOptions;
  /** Clé de 32 octets qui chiffre les jetons des sessions. */
  readonly sessionEncryptionKey: Buffer;
}

export const {
  ConfigurableModuleClass: IdentityConfigurableModule,
  MODULE_OPTIONS_TOKEN: IDENTITY_MODULE_OPTIONS,
} = new ConfigurableModuleBuilder<IdentityModuleOptions>().build();
