import { join } from 'node:path';
import expoConfig from 'eslint-config-expo/flat.js';
import baseConfig from '../../eslint.config.mjs';

export default [
  ...expoConfig,
  ...baseConfig,
  {
    settings: {
      // Détection automatique d'eslint-plugin-react 7 incompatible avec ESLint 10.
      react: { version: '19.3' },
      // Alias « @/ » de l'application, y compris quand le lint part de la racine du dépôt.
      'import/resolver': {
        typescript: { project: join(import.meta.dirname, 'tsconfig.json') },
      },
    },
  },
];
