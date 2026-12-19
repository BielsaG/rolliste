import nx from '@nx/eslint-plugin';
import prettier from 'eslint-config-prettier';

/**
 * Configuration ESLint commune à tout le monorepo.
 * Les applications et bibliothèques l'étendent dans leur propre eslint.config.mjs.
 */
export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: [
      '**/dist',
      '**/out-tsc',
      '**/coverage',
      '**/.nx',
      '**/vitest.config.*.timestamp*',
      '**/.expo',
      '**/expo-env.d.ts',
      '**/routeTree.gen.ts',
      '**/vite.config.*.timestamp*',
    ],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      // Frontières entre modules : les contraintes par tags seront ajoutées avec les premiers modules.
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: [],
          depConstraints: [{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }],
        },
      ],
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // Le type any est interdit partout (Definition of Done).
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  prettier,
];
