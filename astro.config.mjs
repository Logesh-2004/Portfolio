// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
    // Three.js (~130 kB gzipped) is its own chunk, loaded after first paint, so the default warning doesn't apply.
    build: { chunkSizeWarningLimit: 600 },
  },
});
