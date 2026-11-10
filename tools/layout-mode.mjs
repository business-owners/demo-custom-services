// LAYOUT MODE — locks or opens a site's page layouts in Pages CMS.
//   node tools/layout-mode.mjs locked   the client edits words, photos and Show switches only (the default)
//   node tools/layout-mode.mjs open     the client can also reorder sections and add More sections
//   node tools/layout-mode.mjs          prints the current mode
// It flips `hidden:` on the .pages.yml lines marked "# layout-control" and records the mode as layoutMode
// in src/content/settings/advanced.json. Nothing in the content changes, so switching back and forth is safe:
// Pages CMS keeps hidden fields' values when someone saves. Commit both files together.
// After merging a template update, run it again with the site's mode (the CMS check fails until you do).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ymlPath = path.join(root, '.pages.yml');
const advPath = path.join(root, 'src/content/settings/advanced.json');
const advanced = JSON.parse(fs.readFileSync(advPath, 'utf8'));
const mode = process.argv[2];

if (!mode) {
  console.log(`Layout mode: ${advanced.layoutMode || 'locked'}`);
  process.exit(0);
}
if (!['locked', 'open'].includes(mode)) {
  console.error('Use: node tools/layout-mode.mjs locked|open');
  process.exit(1);
}

const hidden = mode === 'locked';
let count = 0;
const yml = fs.readFileSync(ymlPath, 'utf8').split('\n').map((line) => {
  if (!/^\s*- \{.*# layout-control/.test(line)) return line;
  count++;
  return line.replace(/hidden: (true|false)/, `hidden: ${hidden}`);
}).join('\n');
fs.writeFileSync(ymlPath, yml);
fs.writeFileSync(advPath, JSON.stringify({ ...advanced, layoutMode: mode }, null, 2) + '\n');
console.log(`Layout mode is now ${mode} (${count} fields ${hidden ? 'hidden' : 'shown'} in Pages CMS). Commit .pages.yml and advanced.json together.`);
