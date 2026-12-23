import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// GitHub Actions defines GITHUB_PAGES to use the repository subpath.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: process.env.GITHUB_PAGES ? '/kzbudget/' : '/',
  build: { outDir: 'dist', sourcemap: false },
});
