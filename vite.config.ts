import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { mockAuth } from './dev/mockAuth';
import { mockCatalog } from './dev/mockCatalog';

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), mode === 'mock' && [mockAuth(), mockCatalog()]],
  server: {
    proxy: mode === 'mock' ? undefined : {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api(?=\/|$)/, ''),
      },
    },
  },
}));
