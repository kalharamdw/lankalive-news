import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3000,
    host: true,
    proxy: {
      '/api/cse': {
        target: 'https://www.cse.lk',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/cse/, '/api/aspiData'),
        secure: false
      },
      '/api/brent': {
        target: 'https://query1.finance.yahoo.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/brent/, '/v8/finance/chart/BZ=F'),
        secure: false
      },
      '/api/lankalive': {
        target: 'https://lankalive.lk',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/lankalive/, ''),
        secure: false,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      }
    }
  }
});
