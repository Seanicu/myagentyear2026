// Build a portable skill directory using only the tracked runtime allowlist.
const { zipSync } = require('../assets/runtime/fflate.cjs');
const { createHash } = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
process.chdir(path.join(__dirname, '..'));
const { name, version } = require('../package.json');
const files = {};
for (const file of [
  'SKILL.md',
  'AGENTS.md',
  'CLAUDE.md',
  'GUIDE.md',
  'GUIDE.en.md',
  'README.en.md',
  'agent.cjs',
  'assets/runtime/resvg.cjs',
  'assets/runtime/resvg.wasm',
  'assets/runtime/resvg-MPL-2.0.txt',
  'assets/runtime/fflate.cjs',
  'assets/runtime/fflate-MIT.txt',
  'assets/runtime/NOTICE.md',
  'assets/runtime/harfbuzz-subset.wasm',
  'assets/runtime/harfbuzz-COPYING.txt',
  'assets/runtime/harfbuzz-unicode.txt',
  'assets/runtime/harfbuzzjs-LICENSE.txt',
  'assets/runtime/mp4-muxer.js',
  'assets/runtime/mp4-muxer-MIT.txt',
  'assets/runtime/three.cjs',
  'assets/runtime/three-MIT.txt',
  'README.md',
  'package.json',
  'package-lock.json',
  'assets/gallery.html',
  'assets/PosterSC.ttf',
  'assets/PosterDisplay.ttf',
  'assets/PosterDisplay-OFL.txt',
  'assets/PosterSC-OFL.txt',
  ...['dawnGate','galaxy','relay','polarity','likeness','particleDawn','clearTheatre','silicon','swarm','faders','compass','neural','well'].map(name=>'assets/optics/'+name+'.jpg'),
  'assets/optics/bloomFluxDawn.jpg',
  'assets/preview.jpg',
  'assets/preview-proof.jpg',
  ...Array.from({ length: 16 }, (_, j) => 'assets/optics/' + (j + 1) + '.jpg'),
  ...['PosterLight', 'PosterGrotesk', 'PosterMono'].flatMap((f) => [
    'assets/' + f + '.ttf',
    'assets/' + f + '-OFL.txt',
  ]),
  'scripts/optics.cjs',
  ...['studio', 'passage', 'atlas', 'signal', 'yearbook', 'constellations', 'covers', 'shore', 'swell'].map(
    (name) => 'scripts/cosmos/' + name + '.js',
  ),
  'scripts/bundle.cjs',
  'scripts/editor.cjs',
  'scripts/editor.html',
  'scripts/motion.js',
  'scripts/proof-motion.js',
  'scripts/player.js',
  'scripts/video.js',
  'scripts/theater.html',
  'scripts/cosmos-motion.js',
  'scripts/cosmos-fx.js',
  'scripts/studio-store.cjs',
  'scripts/changes.js',
  'scripts/cosmos-design.js',
  'scripts/studio.js',
  'scripts/studio.css',
  'scripts/editor-preview.cjs',
  'src/report/presets.json',
  'src/report/paper-frozen.json',
  'scripts/fonts.py',
  'scripts/prices.cjs',
  ...['src', 'tests'].flatMap((dir) =>
    fs
      .readdirSync(dir, { recursive: true })
      .filter((f) => f.endsWith('.cjs'))
      .map((f) => path.join(dir, f)),
  ),
]) {
  if (!fs.lstatSync(file).isFile()) throw new Error('Not a regular file');
  files[name + '/' + file.replaceAll('\\', '/')] = [
    fs.readFileSync(file),
    { mtime: new Date(2026, 0, 1), os: 3, attrs: (file.endsWith('cli.cjs') ? 0o100755 : 0o100644) << 16 },
  ];
}
const bytes = zipSync(files, { level: 6 }),
  target = name + '-' + version + '.zip';
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/' + target, bytes);
fs.writeFileSync(
  'dist/' + target + '.sha256',
  createHash('sha256').update(bytes).digest('hex') + '  ' + target + '\n',
);
console.log('dist/' + target);
