const path = require('node:path');
const fs = require('node:fs');
const { initWasm, Resvg } = require('../../assets/runtime/resvg.cjs');
const { zipSync } = require('../../assets/runtime/fflate.cjs');
const { story } = require('./story.cjs');
const { artwork } = require('./art.cjs');
const { detail } = require('./private.cjs');
const { pad, clock } = require('../core.cjs');
const assets = path.resolve(__dirname, '../../assets');
const fonts = ['PosterSC.ttf', 'PosterDisplay.ttf'].map((f) => fs.readFileSync(path.join(assets, f)));
function png(svg, width = 1080) {
  const renderer = new Resvg(svg, {
    font: { fontBuffers: fonts, defaultFontFamily: 'PosterSC' },
    fitTo: { mode: 'width', value: width },
  });
  let image;
  try {
    image = renderer.render();
    return Buffer.from(image.asPng());
  } finally {
    image?.free();
    renderer.free();
  }
}
function alternatives(s, opts, data) {
  const variants = [];
  if (!s.users || !opts.quotes || !data.phrases?.size) return variants;
  const time = clock(s.zone),
    pool = new Map();
  const users = data.events.filter(
    (e) => e.kind === 'user' && time(e.at).day.startsWith(s.year + '-') && e.at <= opts.now,
  );
  for (const e of users) {
    const text = data.phrases.get(e.id);
    if (!text) continue;
    const rec = pool.get(text) || { count: 0, sessions: new Set() };
    rec.count++;
    rec.sessions.add(e.session);
    pool.set(text, rec);
  }
  const opening = data.phrases.get(users[0].id);
  if (opening)
    variants.push({ png: png(artwork(story(s, { ...opts, opening })).cards[8]).toString('base64') });
  for (const [text, p] of [...pool]
    .filter(([, p]) => p.count >= 2)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 3)) {
    const quote = { text, count: p.count, sessions: p.sessions.size };
    variants.push({ png: png(artwork(story(s, { ...opts, quote })).cards[5]).toString('base64') });
  }
  return variants;
}
let ready;
async function render(out, s, opts, data) {
  ready ??= initWasm(fs.readFileSync(path.join(assets, 'runtime', 'resvg.wasm')));
  await ready;
  const { cards, titles } = artwork(story(s, opts));
  const share = path.join(out, 'share'),
    priv = path.join(out, 'private');
  for (const dir of [share, priv]) fs.mkdirSync(dir, { mode: 0o700 });
  const files = {},
    images = [];
  cards.forEach((svg, i) => {
    const bytes = png(svg),
      name = pad(i + 1) + '.png';
    files[name] = bytes;
    images.push('data:image/png;base64,' + bytes.toString('base64'));
    fs.writeFileSync(path.join(share, name), bytes);
  });
  fs.writeFileSync(path.join(share, 'posters.zip'), zipSync(files, { level: 0 }));
  const en = opts.lang === 'en';
  const fields = {
    locale: en?'en':'zh-CN',
    title: en?'Agent Yearbook':'Agent 年度报告',
    overview: en?'Overview':'总览', back: en?'Back':'返回', save: en?'Save':'保存原图',
    prev: en?'Previous':'上一张', next: en?'Next':'下一张',
    reader: en?'Poster viewer':'海报阅读器', all: en?'All posters':'全部海报',
    year: String(s.year),
    subtitle: en ? (opts.demo?'Fictional example':s.rangeStart+' – '+s.rangeEnd) : opts.demo ? '演示 · 虚构数据' : '可见记录 · ' + s.rangeStart + ' 至 ' + s.rangeEnd,
    titles: JSON.stringify(titles),
    images: JSON.stringify(images),
  };
  const gallery = fs
    .readFileSync(path.join(assets, 'gallery.html'), 'utf8')
    .replace(/{{(\w+)}}/g, (_, k) => fields[k]);
  fs.writeFileSync(path.join(share, 'index.html'), gallery);
  fs.writeFileSync(path.join(priv, 'summary.json'), JSON.stringify(s, null, 2), { mode: 0o600 });
  fs.writeFileSync(path.join(priv, 'index.html'), detail(s, alternatives(s, opts, data), opts.demo, opts.ticket,opts.lang), {
    mode: 0o600,
  });
  return cards.length;
}
module.exports = { render };
