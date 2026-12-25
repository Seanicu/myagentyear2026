const path = require('node:path');
const fs = require('node:fs');
const { initWasm, Resvg } = require('../../assets/runtime/resvg.cjs');
const { zipSync } = require('../../assets/runtime/fflate.cjs');
const { story } = require('./story.cjs');
const { artwork } = require('./art.cjs');
const { detail } = require('./private.cjs');
const { pad, clock } = require('../core.cjs');
const { titles, scenes, background } = require('./deck.cjs');
const assets = path.resolve(__dirname, '../../assets');
const fontCache = new Map();
function faces(svg) {
  const names = svg.includes('data-theme="proof"')
    ? ['PosterSC', 'PosterDisplay', 'PosterLight', 'PosterGrotesk', 'PosterMono']
    : svg.includes('xlink:href="optics:')
      ? ['PosterLight', 'PosterGrotesk', 'PosterMono']
      : ['PosterSC', 'PosterDisplay'];
  const buffers = names.map((name) => {
    if (!fontCache.has(name)) fontCache.set(name, fs.readFileSync(path.join(assets, name + '.ttf')));
    return fontCache.get(name);
  });
  return { names, buffers };
}
// Only replace our own image attributes, never a string in a user's text node.
function inlineArt(svg) {
  return svg.replace(
    /xlink:href="optics:([1-9]|1[0-6])"/,
    (_, page) =>
      'xlink:href="data:image/jpeg;base64,' +
      fs.readFileSync(path.join(assets, 'optics', background(page) + '.jpg'), 'base64') +
      '"',
  );
}
function png(svg, width = 1080) {
  const { names, buffers } = faces(svg);
  const renderer = new Resvg(inlineArt(svg), {
    font: { fontBuffers: buffers, defaultFontFamily: names[0] },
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
    variants.push({
      png: png(artwork(story(s, { ...opts, opening }), ['closing']).cards[0]).toString('base64'),
    });
  for (const [text, p] of [...pool]
    .filter(([, p]) => p.count >= 2)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 3)) {
    const quote = { text, count: p.count, sessions: p.sessions.size };
    const d = story(s, { ...opts, quote });
    if (!d.plan.some((x) => x.id === 'phrases'))
      d.plan = [...d.plan.slice(0, -1), { id: 'phrases' }, d.plan.at(-1)];
    variants.push({ png: png(artwork(d, ['phrases']).cards[0]).toString('base64') });
  }
  return variants;
}
let ready;
async function init() {
  ready ??= initWasm(fs.readFileSync(path.join(assets, 'runtime', 'resvg.wasm')));
  await ready;
}
async function raster(cards) {
  const { browser, screenshot } = require('./capture.cjs');
  const exe = browser();
  if (!exe && process.env.AAR_RENDERER === 'html') throw Error('No Chromium installation');
  if (exe) {
    try {
      const { names, buffers } = faces(cards[0]);
      return { images: await screenshot(exe, cards.map(inlineArt), buffers, names), renderer: 'html' };
    } catch (e) {
      if (process.env.AAR_RENDERER === 'html') throw e;
    }
  }
  await init();
  return { images: cards.map((svg) => png(svg)), renderer: 'svg' };
}
function publish(share, s, opts, ids, buffers, cards) {
  fs.mkdirSync(share, { mode: 0o700 });
  const files = {},
    images = [];
  buffers.forEach((bytes, i) => {
    const name = pad(i + 1) + '.png';
    files[name] = bytes;
    images.push('data:image/png;base64,' + bytes.toString('base64'));
    fs.writeFileSync(path.join(share, name), bytes);
  });
  fs.writeFileSync(path.join(share, 'posters.zip'), zipSync(files, { level: 0 }));
  const space = opts.theme === 'cosmos';
  const proof = opts.theme === 'proof';
  const en = opts.lang === 'en';
  const fields = {
    space: String(space),
    height: space ? 1680 : 1440,
    ratio: space ? 9 / 14 : 3 / 4,
    proof: String(proof),
    locale: en ? 'en' : 'zh-CN',
    title: require('./pages.cjs').reportTitle(en),
    overview: en ? 'Overview' : '总览',
    back: en ? 'Back' : '返回',
    save: en ? 'Save' : '保存原图',
    prev: en ? 'Previous' : '上一张',
    next: en ? 'Next' : '下一张',
    reader: en ? 'Poster viewer' : '海报阅读器',
    all: en ? 'All posters' : '全部海报',
    year: String(Number(s.year)),
    subtitle: en
      ? opts.demo
        ? 'Fictional example'
        : s.rangeStart + ' – ' + s.rangeEnd
      : opts.demo
        ? '演示 · 虚构数据'
        : '可见记录 · ' + s.rangeStart + ' 至 ' + s.rangeEnd,
    titles: JSON.stringify(titles(ids, en, opts.theme)),
    scenes: JSON.stringify(ids.map((id) => scenes[id][0])),
    images: JSON.stringify(images),
  };
  const gallery = fs
    .readFileSync(path.join(assets, 'gallery.html'), 'utf8')
    .replace(/{{(\w+)}}/g, (_, k) =>
      k === 'subtitle' ? require('../core.cjs').escapeHtml(fields[k]) : fields[k],
    );
  fs.writeFileSync(path.join(share, 'index.html'), gallery);
  const player = path.join(share, 'player.html');
  fs.writeFileSync(player, require('./player.cjs').player(ids, cards.map(inlineArt), opts, faces(cards[0])));
  return {
    player,
    gallery: path.join(share, 'index.html'),
    archive: path.join(share, 'posters.zip'),
    images: Object.keys(files).map((name) => path.join(share, name)),
    theme: opts.theme,
    posters: buffers.length,
  };
}
async function render(out, s, opts, data) {
  const { cards } = artwork(story(s, opts));
  const { images, renderer } = await raster(cards);
  const deck = publish(
    path.join(out, 'share'),
    s,
    opts,
    s.posterPlan.map((x) => x.id),
    images,
    cards,
  );
  if (opts.details) {
    const priv = path.join(out, 'private');
    fs.mkdirSync(priv, { mode: 0o700 });
    if (opts.quotes) await init();
    fs.writeFileSync(path.join(priv, 'summary.json'), JSON.stringify(s, null, 2), { mode: 0o600 });
    fs.writeFileSync(
      path.join(priv, 'index.html'),
      detail(s, alternatives(s, opts, data), opts.demo, opts.ticket, opts.lang),
      { mode: 0o600 },
    );
  }
  return { ...deck, renderer };
}
async function personalized(root, meta, copy) {
  const en = meta.lang === 'en';
  // Legacy tickets predate variable-length decks.
  const original = meta.ids || Object.keys(scenes).filter((id) => scenes[id][0] <= 9);
  const pair = ['impression', 'letter'];
  const ids = [...original.filter((id) => !pair.includes(id) && id !== 'closing'), ...pair, 'closing'];
  const oldSize = meta.theme === 'cosmos' &&
    fs.readFileSync(path.join(root, 'share', '01.png')).readUInt32BE(20) !== 1680;
  const redraw = ids.length !== original.length || (oldSize && !!meta.redraw);
  const d = {
    ...meta.redraw,
    ...meta,
    ...copy,
    en,
    plan: ids.map((id) => meta.redraw?.plan.find((x) => x.id === id) || { id }),
  };
  const { cards } = artwork(d, redraw ? undefined : pair);
  const { images, renderer } = await raster(cards);
  const files = redraw
    ? images
    : ids.map((id, i) =>
        pair.includes(id)
          ? images[pair.indexOf(id)]
          : fs.readFileSync(path.join(root, 'share', pad(i + 1) + '.png')),
      );
  if (oldSize && !redraw) {
    // A legacy ticket may lack the data needed to redraw unchanged pages.
    // Center those original prints at native size in the taller edition.
    await init();
    files.forEach((bytes, i) => {
      if (!pair.includes(ids[i])) files[i] = png('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1680"><rect width="1080" height="1680" fill="#02040a"/><image y="120" width="1080" height="1440" xlink:href="data:image/png;base64,' + bytes.toString('base64') + '"/></svg>');
    });
  }
  const staging = fs.mkdtempSync(path.join(root, '.ai-'));
  const final = path.join(root, 'ai');
  try {
    const share = path.join(staging, 'share');
    // Older tickets only contain enough data to draw the replacement pair.
    const frames = redraw ? cards : meta.redraw ? artwork(d).cards : ids.map((id, i) =>
      pair.includes(id) ? cards[pair.indexOf(id)] :
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 ${files[i].readUInt32BE(20)}"><image width="1080" height="${files[i].readUInt32BE(20)}" href="data:image/png;base64,` + files[i].toString('base64') + '"/></svg>');
    publish(share, meta, meta, ids, files, frames);
    fs.renameSync(staging, final);
  } catch (e) {
    fs.rmSync(staging, { recursive: true, force: true });
    throw e;
  }
  const dir = path.join(final, 'share');
  return {
    player: path.join(dir, 'player.html'),
    gallery: path.join(dir, 'index.html'),
    archive: path.join(dir, 'posters.zip'),
    theme: meta.theme,
    posters: files.length,
    images: files.map((_, i) => path.join(dir, pad(i + 1) + '.png')),
    renderer,
  };
}
module.exports = { render, personalized };
