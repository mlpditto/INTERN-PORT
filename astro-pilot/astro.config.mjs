// Astro pilot (experiment, not on the real site). Builds a small static intro page in Thai + English
// into astro-pilot/dist. The game (public/index.html) is not touched. docs/features/astro-pilot.md
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://www.mlp-int.work',
  base: '/intro',
  output: 'static',
  trailingSlash: 'always',
  i18n: {
    locales: ['th', 'en'],
    defaultLocale: 'th',
    routing: { prefixDefaultLocale: false },
  },
});
