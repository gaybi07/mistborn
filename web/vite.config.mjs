import { defineConfig } from 'vite';

// Rutas relativas: dist/ tiene que andar servido desde cualquier carpeta.
export default defineConfig({
  base: './',
  build: { target: 'es2022', outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1000 }, // three solo ya pesa ~700 kB
});
