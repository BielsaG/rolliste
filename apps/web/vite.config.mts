import { nxReadySignal } from '@nx/vite/plugins/nx-ready-signal.plugin';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/web',
  // Port attendu par Keycloak (retour après déconnexion).
  server: {
    port: 5173,
    strictPort: true,
    host: 'localhost',
    // Le site et l'API partagent la même adresse ; `vite preview` reprend ce réglage.
    proxy: { '/api': `http://localhost:${process.env['API_PORT'] ?? 3000}` },
  },
  preview: { port: 4173, host: 'localhost' },
  // Le greffon TanStack doit passer avant celui de React.
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    nxReadySignal(),
  ],
  build: {
    outDir: './dist',
    emptyOutDir: true,
    reportCompressedSize: true,
  },
  test: {
    name: 'web',
    watch: false,
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    reporters: ['default'],
    coverage: {
      reportsDirectory: '../../coverage/apps/web',
      reporter: ['text', ['lcov', { projectRoot: '../..' }]],
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/routeTree.gen.ts'],
    },
  },
});
