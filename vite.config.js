import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5191,
    host: '127.0.0.1',
    open: false,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
  },
});
