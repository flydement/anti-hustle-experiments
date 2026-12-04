import { defineConfig } from 'vite';

const pages = ['index', 'experiments', 'experiment', 'journal', 'stamps', 'new', 'studio', 'report', 'poster', 'data'];

export default defineConfig({
  root: 'src/pages',
  publicDir: '../../public',
  base: '/anti-hustle-experiments/',
  build: {
    outDir: '../../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(pages.map((page) => [page, new URL(`./src/pages/${page}.html`, import.meta.url).pathname])),
    },
  },
});
