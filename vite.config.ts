import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves at https://<user>.github.io/<repo>/, so we need a base
// path matching the repo name. GitHub Actions provides GITHUB_REPOSITORY
// ("owner/repo"); locally the base stays "/". Nothing is hard-coded.
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? '';
const base = process.env.GITHUB_ACTIONS ? `/${repoName}/` : '/';

// https://vitejs.dev/config/
export default defineConfig({
  base,
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
});
