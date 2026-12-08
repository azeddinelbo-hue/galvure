/* Builds the two lazy-loaded browser bundles from src/. Output goes to ../lib/.
   core: engine, scene, UI (loaded when the 3D Studio opens)
   io:   model loaders, exporters, SVG/text extrusion (loaded on first import/export)
   usage: node build.mjs [--watch] */
import { build, context } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'lib');
mkdirSync(out, { recursive: true });
const watch = process.argv.includes('--watch');
/* The io bundle shares the core bundle's THREE instance instead of bundling a second copy. */
const sharedThree = { name: 'shared-three', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'shared-three' }));
  b.onLoad({ filter: /.*/, namespace: 'shared-three' }, () => ({ contents: 'module.exports = window.__GV3D.THREE;', loader: 'js' }));
} };
const common = { bundle: true, format: 'iife', target: 'es2020', minify: true, legalComments: 'none', logLevel: 'info', loader: { '.css': 'text' } };
const jobs = [
  { ...common, entryPoints: [join(here, 'src/index.js')], outfile: join(out, 'studio3d.js'), globalName: 'GalvureStudio3DBundle',
    banner: { js: '/* GALVURE Lab 3D Studio core. Bundles three.js (MIT). Source: lab/galvure-lab-app/studio3d. Do not edit by hand. */' } },
  { ...common, entryPoints: [join(here, 'src/io/index.js')], outfile: join(out, 'studio3d-io.js'), plugins: [sharedThree], globalName: 'GalvureStudio3DIOBundle',
    banner: { js: '/* GALVURE Lab 3D Studio loaders and exporters. three.js examples (MIT), opentype.js (MIT), fflate (MIT). Do not edit by hand. */' } },
];
if (watch) { for (const j of jobs) await (await context(j)).watch(); }
else { for (const j of jobs) await build(j); }
