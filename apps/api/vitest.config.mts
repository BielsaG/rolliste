import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig(() => ({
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
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    hookTimeout: 120_000,
    coverage: {
      reportsDirectory: '../../coverage/apps/api',
      reporter: ['text', 'lcov'],
      provider: 'v8' as const,
      include: ['src/**/*.ts'],
      exclude: ['src/main.ts'],
    },
  },
}));
