import { defineConfig } from 'astro/config';
import { site, base } from './destination.mjs';
export default defineConfig({
  site, base, output: 'static', trailingSlash: 'always',
  devToolbar: { enabled: false },
  vite: { build: { rolldownOptions: { output: { codeSplitting: { groups: [
    { name: 'three-core', test: /three\.core\.js/ },
  ] } } } } },
  build: { inlineStylesheets: 'auto' }
});
