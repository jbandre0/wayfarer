import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import { offlinePlugin } from './scripts/swPlugin.mjs';

// GitHub Pages serves a project site from /<repo name>/. The default below matches the repo (wayfarer):
// if the repo is renamed again, change it here (or build with VITE_BASE=/new-name/).
// Override with VITE_BASE=/ for a root domain.
// Shown in Settings, so "is this the new version?" has an answer: build date and commit.
const commit = () => {
  try {
    return (process.env.GITHUB_SHA || execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString()).slice(0, 7);
  } catch {
    return 'local';
  }
};

export default defineConfig({
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 10) + ' · ' + commit()) },
  base: process.env.VITE_BASE ?? '/wayfarer/',
  plugins: [offlinePlugin()], // writes dist/sw.js: the app opens offline
});
