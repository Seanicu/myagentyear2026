// Development only. NODE_PATH=/path/to/node_modules node scripts/optics.cjs 1 2 ... 16
// Three r180 and Chromium are only needed to bake the artwork. No report data.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const { browser } = require('../src/report/capture.cjs');
const pages = process.argv.slice(2);
if (!pages.length || pages.some((p) => !/^(?:[1-9]|1[0-6])$/.test(p)))
  throw Error('Specify scene numbers from 1 to 16');
const chrome = browser();
if (!chrome) throw Error('Chromium required for the art pass');
const three = fs.readFileSync(require.resolve('three'), 'utf8');
const source = ['studio', 'passage', 'atlas', 'signal', 'yearbook']
  .map((name) => fs.readFileSync(path.join(__dirname, 'cosmos', name + '.js'), 'utf8'))
  .join('\n');
const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'cosmos-'));
const output = path.resolve(__dirname, '../assets/optics');
fs.mkdirSync(output, { recursive: true });
try {
  for (const page of pages) {
    const html = path.join(root, page + '.html');
    const script = `const THREE={};(function(exports){${three}})(THREE);
 try {const page=${page};${source}
 draw();document.body.textContent=renderer.domElement.toDataURL("image/jpeg",fine ? .99 : .97);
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
    const jpg = result.stdout?.match(/<body>data:image\/jpeg;base64,([^<]+)/);
    if (!jpg)
      throw Error(
        [result.error, result.signal, result.stdout?.slice(0, 650), result.stderr?.slice(-1500)].join('\n'),
      );
    fs.writeFileSync(path.join(output, page + '.jpg'), Buffer.from(jpg[1], 'base64'));
    console.log('Rendered', page);
  }
} finally {
  fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 });
}
