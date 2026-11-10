// @ts-check
import { defineConfig, envField, fontProviders } from 'astro/config';
import sitePlatform from '@business-owners/site-platform';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { brandCss, brandPalette } from './src/lib/brand-colors.mjs';

// site-platform (the integration below) sets the live address, trailing slashes, sitemap, robots.txt, the
// DEMO_SITE and PREVIEW_SITE settings and the Content-Security-Policy, from site.platform.json. This file keeps what
// is this site's own: fonts, brand colors and the Google rating key.
// Settings files: brand colors (look.json, CMS → Look, menu & footer) and custom tracking code (tracking.json,
// CMS → Settings → Advanced → Tracking code).
/** @param {string} name */
const settingsFile = (name) => fileURLToPath(new URL(`./src/content/settings/${name}.json`, import.meta.url));
/** @param {string} name */
const readSettings = (name) => { try { return JSON.parse(readFileSync(settingsFile(name), 'utf8')); } catch { return {}; } };
const sitePath = settingsFile('look');
const site = readSettings('tracking');

// Custom code from Site settings (tag managers, tracking pixels) loads scripts from places a strict
// Content-Security-Policy can't predict, so the policy is turned off while there is any.
const customCode = [site.headCode, site.bodyCode].some((code) => code?.trim());
if (customCode) console.log('[site settings] Custom code is set, so the Content-Security-Policy is turned off.');

// Brand colors: `import 'virtual:brand-colors.css'` (Base.astro) becomes the palette generated from
// Look, menu & footer → Brand colors. Re-generated when look.json changes, including in `npm run dev`.
/** @returns {import('vite').Plugin} */
function brandColors() {
  const id = 'virtual:brand-colors.css';
  const resolved = '\0' + id;
  return {
    name: 'brand-colors',
    resolveId: (source) => (source === id ? resolved : undefined),
    load(source) {
      if (source !== resolved) return;
      this.addWatchFile(sitePath);
      const { colors } = JSON.parse(readFileSync(sitePath, 'utf8'));
      brandPalette(colors).notes.forEach((note) => this.warn(note));
      return brandCss(colors);
    },
  };
}

export default defineConfig({
  integrations: [sitePlatform({ csp: !customCode })],
  vite: { plugins: [brandColors()] },
  // Fonts are downloaded from Google at build time and served from this site (faster: no extra connections
  // to Google, and no visitor data sent there). Base.astro loads them with <Font>. To change a font, change
  // `name` here; the CSS uses var(--font-display) and var(--font-body).
  fonts: [
    { provider: fontProviders.google(), name: 'Barlow Condensed', cssVariable: '--font-display', weights: [600, 700, 800], styles: ['normal'], fallbacks: ['Arial Narrow', 'sans-serif'] },
    { provider: fontProviders.google(), name: 'Inter', cssVariable: '--font-body', weights: ['400 800'], styles: ['normal'], fallbacks: ['system-ui', 'sans-serif'] },
  ],
  env: { schema: {
    // Google Places API key (a GitHub Actions secret, passed to live builds by the platform's deploy workflow): with
    // googlePlaceId in settings/advanced.json, the build reads the Google rating and review count. Without it, the
    // CMS values are used.
    GOOGLE_PLACES_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
  } },
});
