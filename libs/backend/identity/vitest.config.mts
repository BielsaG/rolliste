import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../../node_modules/.vite/libs/backend/identity',
  // Métadonnées des décorateurs pour NestJS : https://docs.nestjs.com/recipes/swc#vitest
  plugins: [
    swc.vite({ module: { type: 'es6' }, tsconfigFile: './tsconfig.spec.json' }),
  ],
  test: {
    name: 'identity',
    watch: false,
    globals: true,
    environment: 'node',
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    // Démarrage des conteneurs PostgreSQL (Testcontainers).
    hookTimeout: 120_000,
    coverage: {
      reportsDirectory: '../../../coverage/libs/backend/identity',
      reporter: ['text', ['lcov', { projectRoot: '../../..' }]],
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/index.ts'],
    },
  },
});
