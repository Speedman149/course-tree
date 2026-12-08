import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import {feedbackDevPlugin} from './scripts/feedback-dev';
import {seoPlugin} from './scripts/seo-build';
import {indexableBuild} from './src/lib/seo';
import {readFileSync} from 'node:fs';
const appVersion=JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8')).version;
const buildId=/^[0-9a-f]{7,40}$/i.test(process.env.VERCEL_GIT_COMMIT_SHA??'')?process.env.VERCEL_GIT_COMMIT_SHA:'';

export default defineConfig({
  plugins: [react(), feedbackDevPlugin(), seoPlugin(indexableBuild(process.env))],
  define: {__INDEXABLE_BUILD__:JSON.stringify(indexableBuild(process.env)),__APP_VERSION__:JSON.stringify(appVersion),__BUILD_ID__:JSON.stringify(buildId)},
  build: { rollupOptions: { output: { manualChunks: id => /\/node_modules\/(?:@dnd-kit|@preact)\//.test(id) ? 'planner-drag' : (/\/node_modules\/(?:@xyflow|@dagrejs|dagre|d3-[^/]+|zustand)\//.test(id)) ? 'graph-vendor' : id.includes('/node_modules/pdfjs-dist/') ? 'pdfjs' : id.includes('/node_modules/') ? 'vendor' : undefined } } },
  server: {
    watch: { ignored: ['**/.playwright/**', '**/.cache/**'] },
  },
});
