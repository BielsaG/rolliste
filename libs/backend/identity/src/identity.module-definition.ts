import { ConfigurableModuleBuilder } from '@nestjs/common';
import type { Pool } from 'pg';

export interface IdentityModuleOptions {
  /** Connexions PostgreSQL de l'API, partagées entre les modules. */
  readonly pool: Pool;
}

export const {
  ConfigurableModuleClass: IdentityConfigurableModule,
  MODULE_OPTIONS_TOKEN: IDENTITY_MODULE_OPTIONS,
} = new ConfigurableModuleBuilder<IdentityModuleOptions>().build();
