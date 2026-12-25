// Development only. NODE_PATH=/path/to/node_modules node scripts/optics.cjs 1 2 ... 16
// Three r180 and Chromium are only needed to bake the artwork. No report data.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const { browser } = require('../src/report/capture.cjs');
const lab = process.argv[2] === '--lab';
const studies = lab || process.argv[2] === '--covers';
const variants = ['tide', 'bloom', 'bloomFlux', 'bloomFluxDawn', 'bloomDawn', 'bloomIce', 'porthole', 'shore', 'loft', 'swell'];
const selected = process.argv.slice(3);
if (lab && selected.some((n) => !variants.includes(n))) throw Error('Unknown cover');
const alternate = { dawnGate: 9, galaxy: 13, relay: 15, polarity: 16, likeness: 7, particleDawn: 2, clearTheatre: 5, silicon: 10, swarm: 10, faders: 14, compass: 14, neural: 7, well: 6 };
const pages = lab
  ? selected.length
    ? selected
    : variants
  : studies
    ? ['tide', 'bloom']
    : process.argv.slice(2);
if (
  !studies &&
  (!pages.length || pages.some((p) => !Object.hasOwn(alternate, p) && !/^(?:[1-9]|1[0-6])$/.test(p)))
)
  throw Error('Specify scene numbers from 1 to 16');
const chrome = browser();
if (!chrome) throw Error('Chromium required for the art pass');
const three = fs.readFileSync(require.resolve('three'), 'utf8');
const source = (
  studies ? ['studio', 'covers', 'shore', 'swell'] : ['studio', 'passage', 'atlas', 'signal', 'yearbook', 'constellations', 'covers']
)
  .map((name) => fs.readFileSync(path.join(__dirname, 'cosmos', name + '.js'), 'utf8'))
  .join('\n');
const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'cosmos-'));
const output = path.resolve(
  __dirname,
  lab ? '../out/cover-lab' : studies ? '../out/cosmos-covers' : '../assets/optics',
);
fs.mkdirSync(output, { recursive: true });
try {
  for (const page of pages) {
    const html = path.join(root, page + '.html');
    const script = `const THREE={};(function(exports){${three}})(THREE);
 try {const start=performance.now();const page=${studies ? 1 : alternate[page] || page};${source}
 const variant=${JSON.stringify(page)};
 renderer.info.autoReset=false;
 ${['shore', 'loft', 'swell'].includes(page) ? page + '()' : 'draw(' + (studies || alternate[page] ? page : '') + ')'};const gl=renderer.getContext();
 gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
 const info={...renderer.info.render,geometry:Number(renderer.domElement.dataset.geometry || 0),ms:Math.round(performance.now()-start),device:gl.getExtension('WEBGL_debug_renderer_info')?gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL):'WebGL2'};
 document.body.dataset.stats=encodeURIComponent(JSON.stringify(info));
 document.body.textContent=renderer.domElement.toDataURL("image/jpeg",fine ? .99 : .97);
 }catch(err){ document.body.textContent='ERROR '+err.stack; }`;
    fs.writeFileSync(
      html,
      '<!doctype html><body><script>' + script.replace(/<\/script/gi, '<\\/script') + '</script></body>',
    );
    const result = spawnSync(
      chrome,
      [
        '--headless',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--disable-background-networking',
        '--host-resolver-rules=MAP * ~NOTFOUND',
        '--user-data-dir=' + path.join(root, 'profile'),
        '--dump-dom',
        pathToFileURL(html).href,
      ],
      { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 150000 },
    );
    const jpg = result.stdout?.match(/<body[^>]*>data:image\/jpeg;base64,([^<]+)/);
    if (!jpg)
      throw Error(
        [result.error, result.signal, result.stdout?.slice(0, 650), result.stderr?.slice(-1500)].join('\n'),
      );
    fs.writeFileSync(path.join(output, page + '.jpg'), Buffer.from(jpg[1], 'base64'));
    const stats = decodeURIComponent(result.stdout.match(/data-stats="([^"]+)"/)[1]);
    if (lab) fs.writeFileSync(path.join(output, page + '.json'), stats);
    console.log('Rendered', page, stats);
  }
} finally {
  fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 });
}

if (studies && !lab) require('./cover-proofs.cjs')(output, pages);
