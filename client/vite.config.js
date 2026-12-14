import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Konfigurasi integrasi DevOps: proxy /api ke server Express (port 5000)
// agar VITE_API_URL=/api pada client/.env.example berfungsi saat pengembangan.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
