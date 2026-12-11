import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // reachable from your phone on the same network
    port: 5173,
    allowedHosts: true, // lets tunnel links (https://xxxx.trycloudflare.com) open the dev server
    proxy: { '/api': 'http://localhost:5000' },
  },
});
