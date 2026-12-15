// CMS CONFIG CHECK — npm run check:cms
// Makes sure .pages.yml describes every key in every content file.
// Pages CMS rewrites files from its schema, so an undeclared key could be lost on the next save.
// Also checks that image paths point at real files and that the developer settings were gone through for this site,
// warns about links to entries that no longer exist, and generates src/content/cms.ts (see below).
// `--types-only` just generates that file (used by `npm run dev`).
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const config = parse(fs.readFileSync(path.join(root, '.pages.yml'), 'utf8'));
const components = config.components || {};
const problems = [];
// Shown but allowed (see the reference check below)
const warnings = [];

const resolve = (field) => (field.component ? { ...components[field.component], ...field, component: undefined } : field);

const checkValue = (value, field, where) => {
  field = resolve(field);
  if (value === null || value === undefined || value === '') return;
  if (field.list) {
    if (!Array.isArray(value)) return problems.push(`${where}: expected a list`);
    return value.forEach((v, i) => checkValue(v, { ...field, list: false }, `${where}[${i}]`));
  }
  // A block field (CMS → Forms → Fields): each item says which block it is in `blockKey`, then holds that block's fields
  if (field.type === 'block') {
    if (typeof value !== 'object' || Array.isArray(value)) return problems.push(`${where}: expected an object`);
    const key = field.blockKey || '_block';
    const block = (field.blocks || []).find((b) => b.name === value[key]);
    if (!block) return problems.push(`${where}: "${value[key]}" isn't one of the block types ${(field.blocks || []).map((b) => b.name).join(', ')}`);
    const { [key]: _, ...rest } = value;
    return checkObject(rest, resolve(block).fields || [], `${where}(${block.name})`);
  }
  if (field.type === 'object') {
    if (typeof value !== 'object' || Array.isArray(value)) return problems.push(`${where}: expected an object`);
    checkObject(value, field.fields || [], where);
  }
  if (value instanceof Date) return;
  if ((field.type === 'image' || field.type === 'file') && typeof value === 'string') {
    const media = (config.media || []).find((m) => m.name === field.options?.media) || config.media?.[0];
    const rel = value.startsWith(media.output) ? path.join(media.input, value.slice(media.output.length)) : null;
    if (!rel || !fs.existsSync(path.join(root, rel))) problems.push(`${where}: file not found for "${value}"`);
  }
  if (field.type === 'rich-text' && typeof value === 'string') {
    const media = (config.media || []).find((m) => m.name === field.options?.media);
    for (const [, src] of value.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)) {
      if (!media || !src.startsWith(media.output)) continue;
      if (!fs.existsSync(path.join(root, media.input, decodeURIComponent(src.slice(media.output.length))))) problems.push(`${where}: image "${src}" not found`);
    }
  }
  // A link to an entry that was deleted or renamed in the CMS. The owner can't see this coming, and failing here would
  // stop every later save from publishing, so it's a warning: src/lib/data.ts skips links it can't follow.
  // (site-platform's own check runs next; before 0.5.0 it still stops the build for this.)
  if (field.type === 'reference' && typeof value === 'string' && !fs.existsSync(path.join(root, value))) {
    warnings.push(`${where}: links to "${value}", which no longer exists. Pick another entry there, or clear it.`);
  }
  if (field.type === 'select') {
    const allowed = (field.options?.values || []).map((v) => (typeof v === 'object' ? v.name : v));
    if (!allowed.includes(value)) problems.push(`${where}: "${value}" isn't one of ${allowed.join(', ')}`);
  }
};

const checkObject = (obj, fields, where) => {
  const byName = Object.fromEntries(fields.map((f) => [f.name, f]));
  for (const [key, value] of Object.entries(obj)) {
    if (!byName[key]) { problems.push(`${where}: key "${key}" is not declared in .pages.yml`); continue; }
    checkValue(value, byName[key], `${where}.${key}`);
  }
  for (const f of fields.map(resolve)) {
    if (f.required && (obj[f.name] === undefined || obj[f.name] === '')) problems.push(`${where}: required field "${f.name}" is empty`);
  }
};

const entries = [];
const walk = (items) => items.forEach((e) => (e.type === 'group' ? walk(e.items || []) : entries.push(e)));
walk(config.content || []);

let files = 0;
// JSON files are data only. Markdown files (blog posts) keep their fields in the frontmatter at the top;
// the text below it is the `body` field.
const readContent = (rel) => {
  const raw = fs.readFileSync(path.join(root, rel), 'utf8');
  if (!rel.endsWith('.md')) return JSON.parse(raw);
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) { problems.push(`${rel}: missing the --- frontmatter block at the top`); return {}; }
  return { ...(parse(match[1]) || {}), body: match[2] };
};

for (const entry of entries) {
  const ext = entry.format === 'yaml-frontmatter' ? '.md' : '.json';
  const targets = entry.type === 'collection'
    ? (fs.existsSync(path.join(root, entry.path)) ? fs.readdirSync(path.join(root, entry.path)) : []).filter((f) => f.endsWith(ext)).map((f) => path.join(entry.path, f))
    : [entry.path];
  for (const rel of targets) {
    files++;
    checkObject(readContent(rel), entry.fields || [], rel);
  }
}

// A token for a business detail that's empty would show as typed ("Call {phone}"), so say where it's used
{
  const sitePath = path.join(root, 'src/content/settings/site.json');
  const business = fs.existsSync(sitePath) ? JSON.parse(fs.readFileSync(sitePath, 'utf8')) : {};
  const LABELS = { name: 'Business name', phone: 'Phone number', city: 'City', email: 'Email address' };
  const empty = Object.keys(LABELS).filter((t) => !String(business[{ name: 'fullName' }[t] ?? t] ?? '').trim());
  const used = new Map();
  const scan = (value, rel) => {
    if (typeof value === 'string') { for (const t of empty) if (value.includes(`{${t}}`)) used.set(t, [...new Set([...(used.get(t) ?? []), rel])]); }
    else if (Array.isArray(value)) value.forEach((v) => scan(v, rel));
    else if (value && typeof value === 'object' && !(value instanceof Date)) Object.values(value).forEach((v) => scan(v, rel));
  };
  for (const entry of entries) {
    if (/settings\/(site|tracking|help)\.json$/.test(entry.path)) continue;
    const ext = entry.format === 'yaml-frontmatter' ? '.md' : '.json';
    const targets = entry.type === 'collection'
      ? (fs.existsSync(path.join(root, entry.path)) ? fs.readdirSync(path.join(root, entry.path)) : []).filter((f) => f.endsWith(ext)).map((f) => path.join(entry.path, f))
      : [entry.path];
    for (const rel of targets) { const { body, ...fields } = readContent(rel); scan(fields, rel); }
  }
  for (const [t, files] of used) warnings.push(`{${t}} is used in ${files.slice(0, 4).join(', ')}${files.length > 4 ? ` and ${files.length - 4} more` : ''}, but Settings → Business info → ${LABELS[t]} is empty, so visitors would see "{${t}}". Fill it in, or take the {${t}} out.`);
}

// ---------- src/content/cms.ts: typed, blank-safe access to the Pages and Settings files ----------
// Pages CMS deletes blank fields (empty text, lists and groups) when it saves. Templates import these files
// through cms.ts, which puts the missing fields back as empty values and types them from .pages.yml,
// so a blank field in the CMS can't break the build.
const shapeOf = (field) => {
  field = resolve(field);
  let shape = field.type === 'object' ? Object.fromEntries((field.fields || []).map((f) => [f.name, shapeOf(f)]))
    // A block item's shape depends on which block it is: fill() picks the shape by the item's block key
    : field.type === 'block' ? { $block: field.blockKey || '_block', $shapes: Object.fromEntries((field.blocks || []).map((b) => [b.name, shapeOf({ ...resolve(b), type: 'object', list: false })])) }
    : field.type === 'number' ? (field.default ?? 0)
    : field.type === 'boolean' ? (field.default ?? false)
    : (field.default ?? '');
  return field.list ? [shape] : shape;
};
const typeOf = (field, indent) => {
  field = resolve(field);
  const objectType = (fields, extra = '') => `{\n${extra}${(fields || []).map((f) => `${indent}  ${f.name}: ${typeOf(f, indent + '  ')};`).join('\n')}\n${indent}}`;
  const t = field.type === 'object' ? objectType(field.fields)
    : field.type === 'block' ? `(${(field.blocks || []).map((b) => objectType(resolve(b).fields, `${indent}  ${field.blockKey || '_block'}: '${b.name}';\n`)).join(' | ')})`
    : field.type === 'number' ? 'number' : field.type === 'boolean' ? 'boolean' : 'string';
  return field.list ? `${t}[]` : t;
};
const singles = entries.filter((e) => e.type === 'file' && /^src\/content\/(pages|settings)\/.+\.json$/.test(e.path));
// Business details a client can drop into any text as {name}, {phone}, {city} or {email}, so a new phone number is
// typed once (Settings → Business info). Filled in cms.ts for every Pages file and these Settings files, and in
// src/lib/data.ts for the collections. Not Business info itself (they come from it), the tracking code (code, not
// text) or the Start here guide (which explains them).
const TOKENS = { name: 'fullName', phone: 'phone', city: 'city', email: 'email' };
const TOKEN_SETTINGS = ['hours', 'announcement', 'look', 'wording'];
const takesTokens = (e) => e.path.startsWith('src/content/pages/') || TOKEN_SETTINGS.includes(e.name);
const cmsTs = `// GENERATED by tools/check-cms.mjs from .pages.yml before every build and \`npm run dev\`. Don't edit by hand.
// Pages CMS deletes blank fields when it saves. Each file below is loaded through fill(), which puts them back
// as empty values, and is typed from .pages.yml rather than from whatever the file happens to contain.
${singles.map((e) => `import ${e.name}Json from './${e.path.replace('src/content/', '')}';`).join('\n')}
import { fillTokens } from '@business-owners/site-platform/links';

const fill = (value: any, shape: any): any => {
  if (Array.isArray(shape)) return (Array.isArray(value) ? value : []).map((v) => fill(v, shape[0])).filter((v) => v !== null);
  if (shape && typeof shape === 'object' && '$block' in shape) {
    const shapes = shape.$shapes as Record<string, any>;
    const kind = value && typeof value === 'object' ? value[shape.$block] : undefined;
    return kind in shapes ? fill(value, shapes[kind]) : null; // an unknown block type is dropped
  }
  if (shape && typeof shape === 'object') {
    const obj = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    return { ...obj, ...Object.fromEntries(Object.entries(shape).map(([k, s]) => [k, fill(obj[k], s)])) };
  }
  return value ?? shape;
};

// {name}, {phone}, {city} and {email} in any text become the business's details (Settings → Business info). Links are
// left as typed (a button's tel:{phone} is filled by Buttons.astro, which needs the digits), and so is a token
// whose detail is empty or that isn't one of these, like {service} in Site wording.
const business = siteJson as Record<string, unknown>;
const tokens = Object.fromEntries(Object.entries(${JSON.stringify(TOKENS)}).map(([token, key]) => [token, String(business[key] ?? '').trim()]));
export const fillBusiness = <T>(value: T): T => {
  if (typeof value === 'string') return (/^(\\/|#|https?:|tel:|sms:|mailto:)/i.test(value) ? value : fillTokens(value, tokens)) as T;
  if (Array.isArray(value)) return value.map((v) => fillBusiness(v)) as T;
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fillBusiness(v)])) as T;
  return value;
};
${singles.map((e) => {
  const type = e.name[0].toUpperCase() + e.name.slice(1);
  const root = { type: 'object', fields: e.fields || [] };
  const filled = `fill(${e.name}Json, ${JSON.stringify(shapeOf(root))})`;
  return `\nexport interface ${type} ${typeOf(root, '')}\nexport const ${e.name}: ${type} = ${takesTokens(e) ? `fillBusiness(${filled})` : filled};`;
}).join('\n')}

// Reusable fields (.pages.yml components) for collections, which don't load through this file:
// fill<Name>Field() restores blank values the same way, and <Name>Field types it.
${Object.keys(components).map((name) => {
  const type = name[0].toUpperCase() + name.slice(1) + 'Field';
  const field = { component: name };
  return `export type ${type} = ${typeOf(field, '')};\nexport const fill${type} = (value: unknown): ${type} => fill(value, ${JSON.stringify(shapeOf(field))});`;
}).join('\n')}
`;
const cmsPath = path.join(root, 'src/content/cms.ts');
if (!fs.existsSync(cmsPath) || fs.readFileSync(cmsPath, 'utf8') !== cmsTs) fs.writeFileSync(cmsPath, cmsTs);
if (process.argv.includes('--types-only')) process.exit(0);

const advancedFile = 'src/content/settings/advanced.json';
const advanced = JSON.parse(fs.readFileSync(path.join(root, advancedFile), 'utf8'));

// Locked layout: every "# layout-control" line in .pages.yml must match layoutMode in settings/advanced.json
// (hidden on a locked site, shown on an open one). A template update can bring in lines of the other mode.
{
  const mode = advanced.layoutMode || 'locked';
  const wrong = fs.readFileSync(path.join(root, '.pages.yml'), 'utf8').split('\n')
    .map((line, i) => ({ line, n: i + 1 }))
    .filter(({ line }) => /^\s*- \{.*# layout-control/.test(line) && !line.includes(`hidden: ${mode === 'locked'}`));
  if (wrong.length) problems.push(`.pages.yml lines ${wrong.map((w) => w.n).join(', ')} don't match layout mode "${mode}". Run: node tools/layout-mode.mjs ${mode}`);
}

// Developer settings (settings/advanced.json) aren't in the CMS, so nobody sees them again after setup, and a new
// site starts with whatever the site it was copied from had: its kind of business for Google, its time zone.
// `checkedFor` records which site they were last gone through for, and must name this one (`worker` in
// site.platform.json). Neither file is in the CMS, so an owner's save can never trip this: only setting up a site can.
{
  const zone = String(advanced.calendarTimezone ?? '').trim();
  if (zone) {
    try { new Intl.DateTimeFormat('en-US', { timeZone: zone }); }
    catch { problems.push(`${advancedFile}: calendarTimezone "${zone}" isn't a time zone. Use a name like America/Chicago, America/New_York, America/Denver or America/Los_Angeles.`); }
  }
  const type = String(advanced.businessType ?? '').trim();
  if (type && !/^[A-Z][A-Za-z0-9]*$/.test(type)) problems.push(`${advancedFile}: businessType "${type}" isn't a schema.org type. Write it as one word with no spaces, exactly as https://schema.org/LocalBusiness lists it, or leave it empty.`);

  const platformFile = path.join(root, 'site.platform.json');
  const worker = fs.existsSync(platformFile) ? String(JSON.parse(fs.readFileSync(platformFile, 'utf8')).worker ?? '').trim() : '';
  const checkedFor = String(advanced.checkedFor ?? '').trim();
  if (worker && checkedFor !== worker) {
    problems.push(`${advancedFile} ${checkedFor ? `was last checked for "${checkedFor}", but this site is "${worker}"` : `hasn't been checked for this site ("${worker}")`}. `
      + `Its settings aren't in the CMS, so go through them for this business: businessType (the kind of business Google is told: now ${type ? `"${type}"` : 'empty, which means LocalBusiness'}), `
      + `calendarTimezone (now "${zone || 'America/Chicago'}"), country and currency. Then set "checkedFor": "${worker}" in that file. SETUP.md, step 4.`);
  }
}

// Cloudflare won't deploy a single file over 25 MiB, so catch oversized uploads here with a clear message
const MAX_BYTES = 25 * 1024 * 1024;
const walkFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walkFiles(path.join(dir, d.name)) : [path.join(dir, d.name)]));
for (const dir of ['public', 'src/assets']) {
  for (const file of walkFiles(path.join(root, dir))) {
    const size = fs.statSync(file).size;
    if (size > MAX_BYTES) problems.push(`${path.relative(root, file)}: ${(size / 1048576).toFixed(1)} MB is over Cloudflare's 25 MB file limit. Compress it (hero videos: aim for under 5 MB).`);
  }
}

if (warnings.length) {
  console.log(`! ${warnings.length} thing(s) to look at:`);
  warnings.forEach((w) => console.log('  - ' + w));
}
if (problems.length) {
  console.log(`✗ ${problems.length} problem(s) in ${files} content files:`);
  problems.forEach((p) => console.log('  - ' + p));
  process.exit(1);
}
console.log(`✓ .pages.yml covers all ${files} content files (${entries.length} CMS sections).`);
