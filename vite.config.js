import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'esnext'
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/mal-api': {
        target: 'https://api.myanimelist.net/v2',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/mal-api/, '')
      },
      '/mal-oauth': {
        target: 'https://myanimelist.net/v1/oauth2',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/mal-oauth/, '')
      }
    }
  }
});
