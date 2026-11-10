// BRAND COLORS — turns the three colors in CMS → Settings → Look, menu & footer → Brand colors into the full palette
// (hover shades, borders, muted text…) as CSS custom properties. astro.config.mjs serves the result as
// the `virtual:brand-colors.css` stylesheet, imported by Base.astro.
//
// Shades are made in OKLCH, so they keep the brand color's hue. Every text color is then checked
// against the backgrounds it sits on and darkened or lightened until it meets WCAG AA (4.5:1),
// so an editor can pick any colors without making text unreadable. Small accent text and the accent
// behind white text aim for 5:1, a little margin over the minimum.

export const DEFAULT_COLORS = { dark: '#0d1420', accent: '#ff5a1f', light: '#f6f3ee' };

const AA = 4.5;

// ---------- color math (sRGB ⇄ OKLCH, WCAG contrast) ----------
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function parseHex(value) {
  const m = String(value ?? '').trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

const toHex = (rgb) => '#' + rgb.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('');
const toRgbTriplet = (hex) => parseHex(hex).map((c) => Math.round(c * 255)).join(' ');

function rgbToOklch(rgb) {
  const [r, g, b] = rgb.map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(a, bb), (Math.atan2(bb, a) * 180) / Math.PI];
}

function oklchToLinear([L, C, H]) {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

// OKLCH → hex, lowering chroma until the color fits in sRGB
function oklch(L, C, H) {
  L = Math.min(1, Math.max(0, L));
  let lo = 0, hi = Math.max(0, C);
  const fits = (c) => oklchToLinear([L, c, H]).every((v) => v >= -1e-4 && v <= 1 + 1e-4);
  if (!fits(hi)) {
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
    hi = lo;
  }
  return toHex(oklchToLinear([L, hi, H]).map(toGamma));
}

const luminance = (hex) => { const [r, g, b] = parseHex(hex).map(toLinear); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// Moves a color's lightness (darker: -1, lighter: +1) until it reaches `ratio` against every background
function ensureContrast([L, C, H], backgrounds, direction, ratio = AA) {
  for (let step = 0; step <= 200; step++) {
    const hex = oklch(L, C, H);
    if (backgrounds.every((bg) => contrast(hex, bg) >= ratio)) return { hex, L };
    L += 0.005 * direction;
    if (L <= 0 || L >= 1) break;
  }
  return { hex: direction < 0 ? '#000000' : '#ffffff', L: direction < 0 ? 0 : 1 };
}

// ---------- palette ----------
// Offsets were measured from the template's original hand-picked palette, so the default colors
// reproduce it, and any other brand colors get the same relationships.
export function brandPalette(input = {}) {
  const notes = [];
  const pick = (key, label) => {
    if (parseHex(input[key])) return toHex(parseHex(input[key]));
    if (input[key]) throw new Error(`Settings → Organization & site settings → Brand colors → ${label}: "${input[key]}" isn't a color code like ${DEFAULT_COLORS[key]}.`);
    return DEFAULT_COLORS[key];
  };
  const white = '#ffffff';

  // Dark: header, footer, dark sections. White text must stay readable on its lightest shade (+0.092).
  let [dL, dC, dH] = rgbToOklch(parseHex(pick('dark', 'Main dark color')));
  const darkIn = oklch(dL, dC, dH);
  dL = ensureContrast([dL + 0.092, dC * 1.61, dH], [white], -1).L - 0.092;
  const dark = oklch(dL, dC, dH);
  if (dark !== darkIn) notes.push(`Main dark color ${darkIn} is too light for white text; using ${dark}.`);
  const D = (dl, k, cap = 1) => oklch(dL + dl, Math.min(dC * k, cap), dH);
  const darkRaised = D(0.048, 1.34), darkHover = D(0.06, 1.33), darkLift = D(0.092, 1.61), darkDeep = D(-0.023, 0.77);
  const ink = oklch(Math.min(dL + 0.008, 0.22), Math.min(dC * 0.57, 0.03), dH); // body text: near-black with the brand's hue

  // Light: page background. Body text must stay comfortably readable on it (10:1).
  let [lL, lC, lH] = rgbToOklch(parseHex(pick('light', 'Light background color')));
  const lightIn = oklch(lL, lC, lH);
  lL = ensureContrast([lL, lC, lH], [ink], +1, 10).L;
  const light = oklch(lL, lC, lH);
  if (light !== lightIn) notes.push(`Light background color ${lightIn} is too dark for body text; using ${light}.`);
  const Lt = (dl, k, cap) => oklch(lL + dl, Math.min(lC * k, cap), lH);

  // Text on light backgrounds (cards are white, sections use the light color)
  const onLight = [light, white];
  const text = (L, k, cap) => ensureContrast([L, Math.min(dC * k, cap), dH], onLight, -1).hex;
  // Text on dark backgrounds (checked against the raised dark cards, the lightest surface text sits on)
  const onDark = (L, k, cap) => ensureContrast([L, Math.min(dC * k, cap), dH], [darkRaised], +1).hex;

  // Accent: highlights, buttons, small labels
  const [aL, aC, aH] = rgbToOklch(parseHex(pick('accent', 'Accent color')));
  const accent = oklch(aL, aC, aH);
  const A = (dl, k, dh = 0) => oklch(aL + dl, aC * k, aH + dh);
  const accentSoft = A(0.07, 0.747, 6.3);
  // Buttons and badges: the accent darkened just enough for white text. A bright accent (gold, yellow,
  // lime) would turn muddy, so it keeps its own color with dark text instead.
  const darkened = ensureContrast([Math.min(aL, 0.57), aC * 0.83, aH], [white], -1, 5);
  const keepBright = aL - darkened.L > 0.2 && contrast(accent, ink) >= 5;
  const accentStrong = keepBright ? accent : darkened.hex;

  return {
    notes,
    tokens: {
      // dark family
      'brand-dark': dark,
      'brand-dark-rgb': toRgbTriplet(dark),
      'brand-dark-raised': darkRaised,
      'brand-dark-hover': darkHover,
      'brand-dark-lift': darkLift,
      'brand-dark-deep': darkDeep,
      ink,
      // light family
      'brand-light': light,
      'brand-light-raised': Lt(0.015, 0.77, 0.03),
      line: Lt(-0.064, 2.3, 0.04),
      'line-strong': Lt(-0.1, 2.7, 0.045),
      // text on light
      'text-muted': text(0.433, 1.21, 0.06),
      'text-subtle': text(0.509, 0.84, 0.05),
      // text on dark, lightest to dimmest
      'text-on-dark-strong': onDark(0.924, 0.32, 0.02),
      'text-on-dark': onDark(0.866, 0.44, 0.025),
      'text-on-dark-soft': onDark(0.832, 0.56, 0.03),
      'text-on-dark-muted': onDark(0.755, 0.71, 0.035),
      'text-on-dark-subtle': onDark(0.661, 0.85, 0.04),
      'text-on-dark-faint': onDark(0.613, 0.96, 0.045),
      // accent family
      accent,
      'accent-rgb': toRgbTriplet(accent),
      'accent-hover': A(-0.062, 0.914),
      'accent-soft': accentSoft,
      'accent-soft-rgb': toRgbTriplet(accentSoft),
      'accent-text-hover': ensureContrast([Math.min(aL, 0.56) - 0.03, aC * 0.8, aH], onLight, -1, 5.5).hex,
      'accent-text': ensureContrast([Math.min(aL, 0.56), aC * 0.8, aH], onLight, -1, 5).hex, // accent for small text on light backgrounds
      'accent-strong': accentStrong, // accent as a fill: buttons, badges
      'accent-strong-hover': keepBright ? A(-0.062, 0.914) : oklch(darkened.L - 0.02, aC * 0.8, aH),
      'on-accent': keepBright ? ink : white, // text on --accent-strong
      'accent-on-dark': ensureContrast([aL, aC, aH], [darkRaised], +1).hex, // accent for small text on dark backgrounds
    },
  };
}

export const brandCss = (colors) => {
  const { tokens } = brandPalette(colors);
  return `/* Generated from Look, menu & footer → Brand colors by src/lib/brand-colors.mjs */\n:root {\n${Object.entries(tokens).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}\n`;
};
