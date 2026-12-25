// NODE_PATH=out/studio/node_modules node scripts/optics.cjs --covers
const fs = require('node:fs');
const path = require('node:path');
const { initWasm, Resvg } = require('../assets/runtime/resvg.cjs');
const { reportTitle, imprint } = require('../src/report/pages.cjs');
const asset = (file) => fs.readFileSync(path.join(__dirname, '../assets', file));
module.exports = async (dir, pages) => {
  await initWasm(asset('runtime/resvg.wasm'));
  const fontBuffers = ['PosterLight', 'PosterGrotesk', 'PosterMono'].map((f) => asset(f + '.ttf'));
  const posters = pages.map((name) => {
    const photo = fs.readFileSync(path.join(dir, name + '.jpg'), 'base64');
    return `<image width="1080" height="1440" xlink:href="data:image/jpeg;base64,${photo}"/>
    <g text-anchor="middle">
    <text x="547" y="143" font-family="PosterMono" font-size="36" letter-spacing="14" fill="${name === 'tide' ? '#a4dcff' : '#ffceb6'}">2026</text>
    <text x="541" y="286" font-family="PosterGrotesk, PosterLight" font-size="98" letter-spacing="3" fill="#fffaf5">${reportTitle(false)}</text>
    </g>${imprint(1, 16, false)}`;
  });
  function exportPng(name, body, width, scale = 1) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="1440">${body}</svg>`;
    const renderer = new Resvg(svg, {
      font: { fontBuffers },
      fitTo: { mode: 'width', value: width * scale },
    });
    const image = renderer.render();
    fs.writeFileSync(path.join(dir, name + '.png'), image.asPng());
    image.free();
    renderer.free();
  }
  posters.forEach((poster, i) => exportPng(pages[i], poster, 1080, 2));
  exportPng('compare', posters[0] + '<g transform="translate(1104)">' + posters[1] + '</g>', 2184, 0.5);
};
