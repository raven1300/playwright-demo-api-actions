import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The browser calls /api/...; Vite forwards it to the Express server on port 3001.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
