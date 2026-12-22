import { defineConfig } from 'vite';

// Two pages: the mascot gallery and the hero prototype.
export default defineConfig({
  build: { rollupOptions: { input: ['index.html', 'hero.html'] } },
});
