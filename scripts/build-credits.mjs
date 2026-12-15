// Reads license.txt of every model used by the game and writes src/data/credits.json.
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const src = fs.readFileSync(path.join(ROOT, 'scripts/optimize-assets.mjs'), 'utf8');
// models converted but not shown anywhere in the game (kept out of public/, so not credited or shipped)
const UNUSED = ['moroccan_sink_-_mikhat', 'ps1ps2_kitchen_props_assets_free', 'retro_ps1_room_props_pack'];
const used = [...src.matchAll(/src: '([^']+)'/g)].map((m) => m[1]).filter((d) => !UNUSED.includes(d));
const out = [];
for (const dir of used) {
  const txt = fs.readFileSync(path.join(ROOT, dir, 'license.txt'), 'utf8');
  const get = (k) => (txt.match(new RegExp('\\* ' + k + ':\\s*(.+)')) || [])[1]?.trim() || '';
  const author = get('author'); const lic = get('license type');
  out.push({
    title: get('title'), source: get('source'),
    author: author.replace(/\s*\(.*\)$/, ''), authorUrl: (author.match(/\((http[^)]+)\)/) || [])[1] || '',
    license: lic.replace(/\s*\(.*\)$/, ''), licenseUrl: (lic.match(/\((http[^)]+)\)/) || [])[1] || '',
    credit: (txt.match(/This work is based on .+/) || [''])[0].trim(),
  });
}
fs.writeFileSync(path.join(ROOT, 'src/data/credits.json'), JSON.stringify(out, null, 2));
console.log(out.map((c) => `${c.license.padEnd(16)} ${c.title} — ${c.author}`).join('\n'));
