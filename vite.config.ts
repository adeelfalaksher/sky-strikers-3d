import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 950, rollupOptions: { output: { inlineDynamicImports: true } } },
  server: { port: 5173 },
});
