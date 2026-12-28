import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:3000';

  return {
    build: {
      target: 'esnext'
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
      allowedHosts: true,
      proxy: {
        '/auth': {
          target: apiTarget,
          changeOrigin: true,
          secure: false,
          bypass(req) {
            if (req.url?.startsWith('/auth/callback')) {
              return '/index.html';
            }
          }
        },
        '/usuarios': {
          target: apiTarget,
          changeOrigin: true,
          secure: false
        },
        '/configuracoes': {
          target: apiTarget,
          changeOrigin: true,
          secure: false
        },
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
  };
});
