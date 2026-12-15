// Converts every source glTF folder into one compressed .glb in public/models/.
// Uses @gltf-transform/cli: optional `metalrough` (spec-gloss -> metal-rough),
// then `optimize` with meshopt + WebP textures + per-model simplification.
//
// Usage:  npm run optimize-assets            (all models)
//         npm run optimize-assets -- taxi    (only models whose name contains "taxi")

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, compactPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const OUT = path.join(ROOT, 'public', 'models');
const CLI = path.join(ROOT, 'node_modules', '@gltf-transform', 'cli', 'bin', 'cli.js');

// ratio = share of vertices to keep (0 = only error-bounded), error = fraction of mesh extent.
// tex = max texture size. character = skinned: no simplify / no flatten / no join.
const MODELS = [
  { src: 'elegant_woman', out: 'wiam', tex: 1024, character: true },
  { src: 'indian_man_in_pattern_shirt', out: 'mehdi', tex: 1024, character: true },

  { src: 'hassan_ii_mosque_casablanca_architectural', out: 'mosque', tex: 1024, ratio: 0.5, error: 0.002 },

  { src: 'moroccan_street_block__stylized_tier_i', out: 'street_block', tex: 1024, ratio: 0.03, error: 0.01 },
  { src: 'moroccan_urban_block__stylized_tier_i', out: 'urban_block', tex: 1024, ratio: 0.03, error: 0.01 },
  { src: 'moroccan_mixed_facade__stylized_tier_i', out: 'mixed_facade', tex: 1024, ratio: 0.03, error: 0.01 },
  { src: 'moroccan_balcony_facade__stylized_tier_i', out: 'balcony_facade', tex: 1024, ratio: 0.03, error: 0.01 },
  { src: 'moroccan_balcony_dwelling__stylized_tier_i', out: 'balcony_dwelling', tex: 1024, ratio: 0.03, error: 0.01 },
  { src: 'moroccan_tiered_dwelling__stylized_tier_i', out: 'tiered_dwelling', tex: 1024, ratio: 0.03, error: 0.01 },
  { src: 'moroccan_stucco_facade__stylized_tier', out: 'stucco_facade', tex: 1024, ratio: 0.03, error: 0.01 },
  { src: 'moroccan_storefronts__stylized_tier_i', out: 'storefronts', tex: 1024, ratio: 0.08, error: 0.01 },
  { src: 'moroccan_city_gate_bab__stylized_tier_i', out: 'city_gate', tex: 1024, ratio: 0.03, error: 0.01 },

  { src: 'abandoned_mercedes_benz_moroccan_taxi', out: 'taxi', tex: 1024, ratio: 0.5, error: 0.002 },
  { src: 'clay_cup_from_morocco', out: 'clay_cup', tex: 512, ratio: 0.05, error: 0.005 },
  { src: 'lowpoly_moroccan_lantern', out: 'lantern', tex: 512 },
  { src: 'exquisite_moroccan_zellij_handcrafted_fountain', out: 'fountain_zellij', tex: 1024, ratio: 0.1, error: 0.005 },
  { src: 'moroccan_fountain_with_zellige_tiles', out: 'fountain_tiles', tex: 1024, ratio: 0.5, error: 0.002 },
  { src: 'moroccan_incense_burner', out: 'incense_burner', tex: 512, ratio: 0.5, error: 0.003 },
  { src: 'moroccan_bowl_-_texture__lighting_test', out: 'bowl', tex: 512, ratio: 0.5, error: 0.003 },
  { src: 'moroccan_couscous_high_quality', out: 'couscous', tex: 512, ratio: 0.01, error: 0.005 },
  { src: 'moroccan_sink_-_mikhat', out: 'sink', tex: 512, ratio: 0.3, error: 0.01, sloppy: 0.1 },
  { src: 'ps1ps2_kitchen_props_assets_free', out: 'kitchen_props', tex: 512 },
  { src: 'retro_ps1_room_props_pack', out: 'room_props', tex: 512 },
  // Not used on purpose: a_moroccan_style_table, moroccan_old_rifle, pack_moroccan_currency__1960-2024, moroccan_boy__stylized_character_tier_i
];

const filter = process.argv[2];
const dirSize = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).reduce((s, e) => {
    const p = path.join(dir, e.name);
    return s + (e.isDirectory() ? dirSize(p) : fs.statSync(p).size);
  }, 0);
const mb = (b) => (b / 1024 / 1024).toFixed(2).padStart(8) + ' MB';
// Topology-ignoring decimation for meshes the regular simplifier cannot reduce
// (e.g. a million-triangle table top split by UV seams). Only big primitives are touched.
async function sloppyPass(input, output, keep) {
  await MeshoptSimplifier.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(input);
  await doc.transform(weld());
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const idx = prim.getIndices(); const pos = prim.getAttribute('POSITION');
    if (!idx || !pos || idx.getCount() < 60000) continue;
    const positions = new Float32Array(pos.getCount() * 3); const el = [];
    for (let i = 0; i < pos.getCount(); i++) { pos.getElement(i, el); positions.set(el, i * 3); }
    const indices = new Uint32Array(idx.getCount());
    for (let i = 0; i < indices.length; i++) indices[i] = idx.getScalar(i);
    const target = Math.max(3, Math.floor((indices.length * keep) / 3) * 3);
    const [out] = MeshoptSimplifier.simplifySloppy(indices, positions, 3, null, target, 0.02);
    idx.setArray(out);
    compactPrimitive(prim);
  }
  await io.write(output, doc);
}

const run = (args) => execFileSync(process.execPath, [CLI, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });

fs.mkdirSync(OUT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gltf-opt-'));
const rows = [];
let totalBefore = 0, totalAfter = 0;

for (const m of MODELS) {
  if (filter && !m.out.includes(filter) && !m.src.includes(filter)) continue;
  const srcDir = path.join(ROOT, m.src);
  const input = path.join(srcDir, 'scene.gltf');
  if (!fs.existsSync(input)) { console.warn('missing', m.src); continue; }
  const before = dirSize(srcDir);
  const output = path.join(OUT, m.out + '.glb');
  const t0 = Date.now();
  process.stdout.write(`→ ${m.out.padEnd(18)} `);
  try {
    let stage = input;
    const gltf = JSON.parse(fs.readFileSync(input, 'utf8'));
    if ((gltf.extensionsUsed || []).includes('KHR_materials_pbrSpecularGlossiness')) {
      stage = path.join(tmp, m.out + '_mr.glb');
      run(['metalrough', input, stage]);
    }
    if (m.sloppy) {
      const next = path.join(tmp, m.out + '_sloppy.glb');
      await sloppyPass(stage, next, m.sloppy);
      stage = next;
    }
    const args = ['optimize', stage, output,
      '--compress', 'meshopt',
      '--texture-compress', 'webp',
      '--texture-size', String(m.tex),
    ];
    if (m.character) {
      args.push('--simplify', 'false', '--flatten', 'false', '--join', 'false', '--instance', 'false', '--palette', 'false');
    } else if (m.ratio) {
      args.push('--simplify', 'true', '--simplify-ratio', String(m.ratio), '--simplify-error', String(m.error));
    } else {
      args.push('--simplify', 'false');
    }
    run(args);
    const after = fs.statSync(output).size;
    totalBefore += before; totalAfter += after;
    rows.push([m.out, before, after]);
    console.log(`${mb(before)} → ${mb(after)}   (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  } catch (e) {
    console.log('FAILED');
    console.error(String(e.stderr || e.message).slice(0, 2000));
  }
}
fs.rmSync(tmp, { recursive: true, force: true });

console.log('\n' + 'model'.padEnd(20) + 'before'.padStart(11) + 'after'.padStart(11) + '   saved');
for (const [n, b, a] of rows) console.log(n.padEnd(20) + mb(b) + mb(a) + '   ' + (100 - (a / b) * 100).toFixed(1) + '%');
console.log('TOTAL'.padEnd(20) + mb(totalBefore) + mb(totalAfter));
