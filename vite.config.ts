import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5173 },
  build: { chunkSizeWarningLimit: 2000 },
  // PGlite ships its own WASM + data files; let Vite serve them as-is
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
});
