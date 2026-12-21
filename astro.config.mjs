import { defineConfig } from 'astro/config';
import { site, base } from './destination.mjs';
export default defineConfig({
  site, base, output: 'static', trailingSlash: 'always',
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'auto' }
});
