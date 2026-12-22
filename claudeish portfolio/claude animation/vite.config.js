import { defineConfig } from 'vite';

// The mascot gallery and one page per portfolio section prototype.
export default defineConfig({
  build: { rollupOptions: { input: ['index.html', 'hero.html', 'footer.html'] } },
});
