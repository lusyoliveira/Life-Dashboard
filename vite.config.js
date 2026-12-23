import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'esnext'
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true
  }
});
