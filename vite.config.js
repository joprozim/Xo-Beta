import { defineConfig } from 'vite';

export default defineConfig({
  // Importante para GitHub Pages / qualquer subpath
  base: './',
  root: '.',
  publicDir: 'public',
  server: {
    port: 5173,
    open: true,
    host: true
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    target: 'esnext',
    assetsDir: 'assets'
  },
  optimizeDeps: {
    include: ['three']
  }
});
