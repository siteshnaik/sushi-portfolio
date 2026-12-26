import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// Every project is its own small page, so the restaurant never loads its code.
const pages = Object.fromEntries(
  ['tasks', 'game', 'weather', 'beats']
    .map((id) => [id, at(`./projects/${id}/index.html`)] as const)
    .filter(([, file]) => existsSync(file)),
);

export default defineConfig({
  base: './', // relative URLs work under any GitHub Pages path
  plugins: [react()],
  resolve: { alias: { '@': at('./src') } },
  build: { rollupOptions: { input: { main: at('./index.html'), ...pages } } },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'projects/**/*.test.{ts,tsx}'],
  },
});
