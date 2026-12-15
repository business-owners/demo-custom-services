#!/usr/bin/env node
// CONTENT MIGRATIONS: one-time changes to a site's content that a template update needs. Run it after merging the
// template into a client's site (SETUP.md → Theme updates later). Safe to run more than once: each step only
// changes what still needs changing, and says what it did.
//   node tools/migrate-content.mjs           make the changes
//   node tools/migrate-content.mjs --check   only list what would change
//
// 1. Keep every page's address. A service, area, offer, blog post or Extra page used to get its address from its
//    name; it now comes from its file name (which Pages CMS sets when the entry is added and never changes), so
//    retitling a page no longer moves it. An entry whose name was changed after it was added, and every blog post
//    (their files start with a date), would move with this update. This step writes the address each such page has
//    today into its "Advanced: page address" box, so nothing moves.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const checkOnly = process.argv.includes('--check');
// The same rule as slugify() in src/lib/data.ts
const slugify = (text) => String(text).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const changes = [];

const collections = [
  { dir: 'src/content/services', at: '/services/' },
  { dir: 'src/content/areas', at: '/areas/' },
  { dir: 'src/content/offers', at: '/offers/' },
  { dir: 'src/content/custom-pages', at: '/' },
  { dir: 'src/content/posts', at: '/blog/', dated: true },
];

for (const { dir, at, dated } of collections) {
  const folder = path.join(root, dir);
  if (!fs.existsSync(folder)) continue;
  for (const file of fs.readdirSync(folder).filter((f) => /\.(json|md)$/.test(f)).sort()) {
    const full = path.join(folder, file);
    const raw = fs.readFileSync(full, 'utf8');
    const stem = file.replace(/\.[^.]+$/, '');
    const fromFile = slugify(dated ? stem.replace(/^\d{4}-\d{2}-\d{2}-/, '') : stem);
    if (file.endsWith('.json')) {
      const data = JSON.parse(raw);
      const before = slugify(data.title ?? '');
      if (String(data.slug ?? '').trim() || !before || before === fromFile) continue;
      changes.push(`${dir}/${file}: stays at ${at}${before}/`);
      // Put the address where the key already is, or at the end, keeping the file's own indentation
      if (!checkOnly) fs.writeFileSync(full, JSON.stringify({ ...data, slug: before }, null, raw.match(/^\{\r?\n(\s+)"/)?.[1] ?? 2) + '\n');
    } else {
      const head = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!head) continue;
      const title = (head[1].match(/^title:\s*(.*)$/m)?.[1] ?? '').trim().replace(/^(["'])(.*)\1$/, '$2');
      const before = slugify(title);
      const has = head[1].match(/^slug:\s*(.*)$/m);
      if ((has && has[1].trim().replace(/^(["'])(.*)\1$/, '$2')) || !before || before === fromFile) continue;
      changes.push(`${dir}/${file}: stays at ${at}${before}/`);
      const front = has ? head[1].replace(/^slug:.*$/m, `slug: ${before}`) : `${head[1]}\nslug: ${before}`;
      if (!checkOnly) fs.writeFileSync(full, raw.replace(head[1], front));
    }
  }
}

console.log(changes.length
  ? `${checkOnly ? 'Would keep' : 'Kept'} ${changes.length} page address${changes.length === 1 ? '' : 'es'}:\n- ${changes.join('\n- ')}`
  : 'Page addresses: nothing to change.');
