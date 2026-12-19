import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/api',
  // SWC conserve les métadonnées des décorateurs, dont l'injection de NestJS a besoin.
  // Source : https://docs.nestjs.com/recipes/swc#vitest
  plugins: [
    swc.vite({ module: { type: 'es6' }, tsconfigFile: './tsconfig.spec.json' }),
  ],
  test: {
    name: 'api',
    watch: false,
    globals: true,
    environment: 'node',
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    // Les tests d'intégration démarrent un conteneur PostgreSQL (Testcontainers).
    hookTimeout: 120_000,
    coverage: {
      // Rapport lcov lu par SonarQube Cloud (voir sonar-project.properties).
      reportsDirectory: '../../coverage/apps/api',
      reporter: ['text', 'lcov'],
      provider: 'v8' as const,
      include: ['src/**/*.ts'],
      // Point d'entrée : vérifié en lançant l'API, pas par les tests.
      exclude: ['src/main.ts'],
    },
  },
}));
