import { randomBytes } from 'node:crypto';
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/api',
  // Métadonnées des décorateurs pour NestJS : https://docs.nestjs.com/recipes/swc#vitest
  plugins: [
    swc.vite({ module: { type: 'es6' }, tsconfigFile: './tsconfig.spec.json' }),
  ],
  test: {
    name: 'api',
    watch: false,
    globals: true,
    environment: 'node',
    // Réglages de la connexion du site MJ ; secrets tirés au hasard à chaque lancement.
    env: {
      API_URL: 'http://localhost:3000',
      WEB_URL: 'http://localhost:5173',
      KEYCLOAK_WEB_CLIENT_SECRET: randomBytes(16).toString('hex'),
      SESSION_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    },
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    hookTimeout: 120_000,
    coverage: {
      reportsDirectory: '../../coverage/apps/api',
      // Chemins relatifs à la racine du dépôt : sinon Sonar confond les fichiers homonymes des applications.
      reporter: ['text', ['lcov', { projectRoot: '../..' }]],
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/main.ts', 'src/migrate.ts'],
    },
  },
});
