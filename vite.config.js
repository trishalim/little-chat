import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The admin is a single bundle served by Express at /assets/app/. File names are
// fixed (no hashes) because the server writes the HTML shell itself.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./web', import.meta.url)) } },
  base: '/assets/app/',
  publicDir: false,
  // Never read the server's .env (secrets, NODE_ENV) into the browser build.
  envDir: false,
  build: {
    outDir: 'public/app',
    emptyOutDir: true,
    chunkSizeWarningLimit: 400,
    assetsInlineLimit: 0,
    rollupOptions: {
      input: { app: fileURLToPath(new URL('./web/main.jsx', import.meta.url)) },
      output: { entryFileNames: '[name].js', chunkFileNames: '[name].js', assetFileNames: '[name][extname]' }
    }
  }
});
