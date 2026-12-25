// One SVG document per visible slide. Never use the export raster for editing.
const theme = () => $('#theme').value;
const sourceTheme = () => (theme().startsWith('custom-') ? 'cosmos' : theme());
const storeKey = 'cosmos.design.v1';
const designs = JSON.parse(localStorage.getItem(storeKey) || '{"themes":{},"pages":{}}');
function persist() {
  if (Review.stale) return;
  localStorage.setItem(storeKey, JSON.stringify(designs));
  stateLabel();
  Review.queue();
}
function addTheme(id, name) {
  $('#theme').add(new Option(name, id));
}
for (const [key, name] of Object.entries(designs.themes)) addTheme(key, name);
if (Object.hasOwn(designs.themes, initialTheme)) $('#theme').value = initialTheme;
$('#newTheme').onclick = () => {
  const name = prompt('新模板名称（使用深空排版，可逐页导入背景）')?.trim();
  if (!name) return;
  const id = 'custom-' + crypto.randomUUID();
  designs.themes[id] = name;
  persist();
  addTheme(id, name);
  $('#theme').value = id;
  render();
};
let config,
  book,
  selected,
  tab = 'design',
  playing = false,
  renderer,
  lastScene = '',
  drag;
const stage = $('#stage'),
  ns = 'http://www.w3.org/2000/svg';
const filters = [
  'none',
  'sepia(.32) saturate(1.25) hue-rotate(-25deg)',
  'hue-rotate(-32deg) saturate(.82)',
  'hue-rotate(32deg) saturate(1.15)',
  'grayscale(1) contrast(1.09)',
];
const gardenColors = {
  5: { bloom: 'bloomDawn', bloomFlux: 'bloomFluxDawn', text: '#f1f6ff', swatch: 'linear-gradient(135deg,#588edf,#ffce92)' },
  6: { bloom: 'bloomIce', text: '#c9faff', swatch: 'linear-gradient(135deg,#315adb,#62f1ff)' },
};
const dawnColor = 5;
const squareGarden = (art) => art === 'bloom' || art === 'bloomFlux';
const gardenPalette = (v) => {
  const palette = gardenColors[v.color];
  return !v.background && palette?.[v.art] ? palette : null;
};
const blank = Motion.fresh;
function panel(name) {
  if (tab === 'changes' && name !== tab) Review.stopCompare();
  tab = name;
  if (name === 'changes' && config) Review.renderChanges();
  if (name === 'animation' && config) edgeControls();
  $('#schemes').hidden = !['animation', 'design', 'changes'].includes(name);
  for (const [id, btn] of [
    ['design', 'design'],
    ['copy', 'copy'],
    ['objects', 'object'],
    ['animation', 'animation'],
    ['changes', 'changes'],
  ]) {
    $('#' + id).hidden = name !== id;
    $('#' + btn + 'Tab').classList.toggle('active', name === id);
  }
  document.body.classList.toggle('editing', name === 'objects');
}
for (const [id, n] of [
  ['designTab', 'design'],
  ['copyTab', 'copy'],
  ['objectTab', 'objects'],
  ['animationTab', 'animation'],
  ['changesTab', 'changes'],
])
  $('#' + id).onclick = () => panel(n);
panel('design');
const visuals = {
  days: { sunrise: '地平线', particleDawn: '粒子晨曦' },
  work: { motor: '粒子芯片', silicon: '终端芯片', swarm: '粒子涌流' },
  rhythm: { tideHours: '光谱剧场', clearTheatre: '光谱剧场 · 无粒子', ridge: '光谱山脊' },
  direction: { checklist: '共振双弦', faders: '双星扣环', compass: '指南针' },
  phrases: { voiceprint: '星尘回声', well: '数字黑洞' },
  uses: { prism: '星棱', galaxy: '万象星系' },
  courtesy: { dialogue: '对话气泡', relay: '双星回信' },
  style: { twins: '双环', polarity: '偏好光谱' },
  closing: { arrival: '光之门', dawnGate: '星晓 · 花径' },
  impression: { portrait: '平面星树', neural: '立体星树', likeness: '星尘侧写' },
};
const choices = {
  visual: { '': '原版', ...Object.assign({}, ...Object.values(visuals)) },
  art: {
    '': '纸飞机',
    loft: '浅海 · 薄屏',
    shore: '浅海 · 复古',
    bloom: '花窗 · 方屏',
    bloomFlux: '花窗 · 星丝',
    porthole: '花窗 · 圆窗',
    swell: '浪涌',
    tide: '行星与海',
  },
  layout: ['中英分行', '统一单行', '隐藏'],
  font: ['模板默认', '杂志宋体', '极粗黑体', '古典斜体', '原版细体'],
  color: ['原色', '蜜桃', '青瓷', '暮紫', '银盐', '星晓', '冰潮'],
  curve: ['缓出', '缓入缓出', '线性'],
  target: ['背景', '整张'],
  idle: ['静止', '呼吸', '微光', '三维转动'],
  exitStyle: ['无', '淡出', '上移'],
  motion: ['上滑', '淡入', '推进', '无'],
};
designs.links ??= {};
designs.saved ??= {};
const links = designs.links;
function canRotate() {
  return ['neural', 'checklist', 'faders'].includes(config.visual || Object.keys(visuals[page] || {})[0]);
}
function pageBook(id) {
  const key = theme() + '/' + id;
  const b = (designs.pages[key] = Motion.normalize(designs.pages[key]));
  Review.seed(b);
  return b;
}
function sequence(single) {
  return ids.map((id) => ({
    theme: theme(),
    page: id,
    v: single && id === page ? config : Motion.preferred(pageBook(id)),
  }));
}
const labelOf = (i) => book.variants[i].name;
function stateLabel() {
  if (!config) return;
  const saved = designs.saved[config.id];
  $('#schemeState').textContent =
    '默认 · ' +
    Motion.preferred(book).name +
    '　' +
    (!saved ? '本机自动暂存' : JSON.stringify(saved) === JSON.stringify(config) ? '已保存' : '暂存了新修改');
}
$('#prefer').onclick = () => {
  book.defaultId = config.id;
  update();
};
$('#rename').onclick = () => {
  const name = prompt('方案名称', config.name)?.trim();
  if (!name) return;
  if (book.variants.some((v) => v !== config && v.name === name)) return alert('名称已存在');
  config.name = name;
  if (designs.saved[config.id]) designs.saved[config.id].name = name;
  update();
};
$('#checkpoint').onclick = () => {
  designs.saved[config.id] = structuredClone(config);
  persist();
  $('#revert').disabled = false;
};
$('#revert').onclick = () => {
  if (confirm('用最后一次保存的设计和页内动画覆盖当前草稿？')) {
    book.variants[book.index] = structuredClone(designs.saved[config.id]);
    update();
  }
};
$('#removeVariant').onclick = () => {
  const count = Object.values(links).filter((l) => [l.from, l.to].includes(config.id)).length;
  if (
    confirm('删除「' + config.name + '」、保存版本和关联的 ' + count + ' 个转场？此操作无法撤销。') &&
    Motion.remove(book, links, config.id)
  ) {
    Review.forget(config);
    delete designs.saved[config.id];
    update();
  }
};
let scope = 'all';
function edgeControls() {
  const root = $('#edges');
  root.replaceChildren();
  const slides = sequence(true),
    i = ids.indexOf(page);
  for (const n of [i - 1, i]) {
    const a = slides[n],
      b = slides[n + 1];
    if (!a || !b) continue;
    const box = node('div', '', root);
    box.className = 'edge';
    const key = Motion.pair(a, b),
      l = links[key],
      ok = Motion.compatible(a, b, l);
    node('strong', num(a.page) + ' ' + a.v.name + ' → ' + num(b.page) + ' ' + b.v.name, box);
    const info = node(
      'p',
      l ? (ok ? '专属转场 · 覆盖退场和入场' : '结构已变化 · 已回退通用转场') : '未绑定 · 使用通用转场',
      box,
    );
    info.className = 'hint';
    const options = node('div', '', box);
    options.className = 'chips';
    const kinds = {
      dissolve: '交叠',
      push: '接力上滑',
      ...(sourceTheme() === 'cosmos' && typeof CosmosMotion !== 'undefined' ? CosmosMotion.EDGE_KINDS : {}),
    };
    if (a.v.id === pageBook(a.page).defaultId && b.v.id === pageBook(b.page).defaultId)
      info.prepend('整套 · ');
    if (Motion.portal(a, b)) kinds.portal = '穿过屏幕';
    for (const [kind, name] of Object.entries(kinds)) {
      const btn = node('button', name, options);
      btn.setAttribute('aria-pressed', !!ok && l.kind === kind);
      btn.onclick = () => {
        if (ok && l.kind === kind) return;
        const defaultMs =
          kind === 'portal'
            ? 1900
            : kind === 'cosmos-veil'
              ? 1750
              : kind.startsWith('cosmos-')
                ? 1200
                : (l?.duration ?? 680);
        links[key] = Motion.binding(a, b, kind, defaultMs);
        persist();
        edgeControls();
      };
    }
    if (l) {
      node('button', '解除', options).onclick = () => {
        delete links[key];
        persist();
        edgeControls();
      };
      if (ok) {
        const label = node('label', '衔接时长 ', box),
          out = node('output', (l.duration / 1000).toFixed(2) + ' 秒', label);
        const speed = node('input', '', label);
        Object.assign(speed, { type: 'range', min: 100, max: 4000, step: 10, value: l.duration });
        speed.oninput = () => {
          l.duration = +speed.value;
          out.textContent = (l.duration / 1000).toFixed(2) + ' 秒';
          persist();
        };
      }
    }
    const others = [];
    for (const x of pageBook(a.page).variants)
      for (const y of pageBook(b.page).variants) {
        const k = x.id + '>' + y.id;
        if (k === key || !links[k]) continue;
        const active = x.id === pageBook(a.page).defaultId && y.id === pageBook(b.page).defaultId;
        const valid = Motion.compatible({ ...a, v: x }, { ...b, v: y }, links[k]);
        others.push(
          (active ? '整套 ' : '') +
            x.name +
            ' → ' +
            y.name +
            ' · ' +
            (valid ? kinds[links[k].kind] || '穿过屏幕' : '已回退'),
        );
      }
    if (a.theme === 'cosmos' && a.page === 'cover' && !kinds.portal)
      node('p', '「穿过屏幕」需要浅海或花窗封面，两页均使用原始背景和位置。', box).className = 'hint';
    if (others.length) node('p', '其他绑定 · ' + others.join('、'), box).className = 'hint';
  }
  if (config.id !== book.defaultId)
    node('p', '当前是非默认方案。这里的绑定只用于此组合的预览。', root).className = 'hint';
  node('p', '专属转场按方案组合自动保存，独立于方案存档。', root).className = 'hint';
}
function animationControls() {
  if ($('#cosmosAutoBox')) {
    const isCosmosTheme = sourceTheme() === 'cosmos';
    $('#cosmosAutoBox').hidden = !isCosmosTheme;
    $('#cosmosAuto').checked = designs.cosmosAuto !== false;
  }
  const group = $('#scope');
  group.replaceChildren();
  for (const [key, title] of Object.entries({ all: '完整', enter: '入场', idle: '待机', exit: '退场' })) {
    const btn = node('button', title, group);
    btn.setAttribute('aria-pressed', scope === key);
    btn.onclick = () => {
      scope = key;
      animationControls();
    };
  }
  $('#strength').value = config.strength ?? 5;
  $('#idleOptions').hidden = !config.idle;
  $('#target').parentElement.hidden = config.idle === 3 || (sourceTheme() !== 'cosmos' && !config.background);
  $('#cycles').value = config.cycles ?? 1;
  $('#delay').value = (config.delay ?? 0) / 1000;
  $('#exitControl').hidden = !config.exitStyle;
  $('#exitSpeed').value = config.exitMs || 440;
  $('#exitLabel').textContent = ($('#exitSpeed').value / 1000).toFixed(2) + ' 秒';
  edgeControls();
}
$('#delay').onchange = (e) => {
  config.delay = Math.round(1000 * Math.min(5, Math.max(+e.target.value, 0)));
  e.target.value = config.delay / 1000;
  persist();
};
$('#cycles').onchange = (e) => {
  config.cycles = Math.round(Math.min(20, Math.max(+e.target.value, 1)));
  e.target.value = config.cycles;
  persist();
};
$('#strength').oninput = (e) => {
  config.strength = +e.target.value;
  persist();
};
$('#exitSpeed').oninput = (e) => {
  config.exitMs = +e.target.value;
  $('#exitLabel').textContent = (config.exitMs / 1000).toFixed(2) + ' 秒';
  persist();
};
if ($('#cosmosAuto')) {
  $('#cosmosAuto').onchange = (e) => {
    designs.cosmosAuto = e.target.checked;
    persist();
  };
}
function switchTo(i) {
  book.index = i;
  update();
}
function chips() {
  const variants = $('#variant');
  variants.replaceChildren();
  book.variants.forEach((v, i) => {
    const wrap = node('span', '', variants);
    const select = node('button', (v.id === book.defaultId ? '★ ' : '') + labelOf(i), wrap);
    select.setAttribute('aria-pressed', i === book.index);
    select.onclick = () => switchTo(i);
    const pin = node('button', '', wrap);
    pin.className = 'tack';
    const fixed = book.pins.includes(i);
    pin.setAttribute('aria-pressed', fixed);
    pin.title = (fixed ? '取消固定' : '固定') + labelOf(i);
    pin.setAttribute('aria-label', pin.title);
    pin.onclick = () => {
      if (fixed) {
        book.pins = book.pins.filter((n) => n !== i);
        if (book.index === i && book.pins.length) book.index = book.pins[0];
      } else {
        book.pins.push(i);
        if (book.pins.length >= 2 && !book.pins.includes(book.index)) book.index = i;
      }
      update();
    };
  });
  $('#unpin').hidden = !book.pins.length;
  for (const [k, items] of Object.entries(choices)) {
    const group = $('#' + k);
    if (k === 'visual')
      group.parentElement.hidden = !visuals[page] || sourceTheme() !== 'cosmos' || !!config.background;
    group.replaceChildren();
    for (const [id, name] of Object.entries(items)) {
      if (k === 'visual' && !visuals[page]?.[id]) continue;
      if (k === 'idle' && id === '3' && !canRotate()) continue;
      const val = k === 'art' || k === 'visual' ? id : Number(id);
      const palette = k === 'color' && gardenColors[val];
      if (palette && (!palette[config.art] || config.background)) continue;
      const button = node('button', name, group);
      const initial = k === 'visual' ? Object.keys(visuals[page])[0] : 0;
      button.setAttribute('aria-pressed', (config[k] || initial) === val);
      if (k === 'color')
        button.style.setProperty(
          '--swatch',
          palette?.swatch ?? ['#7195f0', '#ed906d', '#64b8a7', '#aa89db', '#888'][id],
        );
      button.onclick = () => {
        if (k === 'art' && val !== config.art) {
          if (squareGarden(val) && !config.background) {
            if (!squareGarden(config.art) || (gardenColors[config.color] && !gardenColors[config.color][val]))
              config.color = dawnColor;
          } else if (gardenColors[config.color]) config.color = 0;
        }
        config[k] = k === 'visual' && val === initial ? '' : val;
        if (k === 'visual' && config.idle === 3 && !canRotate())
          config.idle = 0;
        if (k === 'exitStyle') config.exitMs = val ? config.exitMs || 440 : 0;
        update();
      };
    }
  }
}
$('#unpin').onclick = () => {
  book.pins = [];
  update();
};
function speedLabel() {
  $('#speedLabel').textContent = ($('#speed').value / 1000).toFixed(2) + ' 秒';
}
$('#speed').oninput = (e) => {
  config.duration = +e.target.value;
  speedLabel();
  persist();
};
function setupPage() {
  if (playback) stopPlay();
  book = pageBook(page);
  config = book.variants[book.index];
  $('#prefer').disabled = $('#removeVariant').disabled = config.id === book.defaultId;
  $('#removeVariant').title = config.id === book.defaultId ? '请先把另一个方案设为默认' : '删除当前方案';
  $('#revert').disabled = !designs.saved[config.id];
  animationControls();
  persist();
  chips();
  $('#speed').value = config.duration ?? 440;
  $('#speed').disabled = config.motion === 3;
  speedLabel();
  $('#entrance').checked = !!config.entrance;
  $('#seconds').value = config.seconds;

  $('#covers').hidden = page !== 'cover' || sourceTheme() !== 'cosmos';
  $('#layout').parentNode.hidden = !config.art;
  $('#gpu').hidden = sourceTheme() !== 'cosmos' || !!config.background;
  $('#removeBg').disabled = !config.background;
  $('#png').disabled = true;
  selected = null;
  drag = null;
  $('#props').hidden = true;
}
function update() {
  persist();
  refresh();
}
$('#duplicate').onclick = () => {
  Motion.duplicate(book, config);
  Review.clone(config, book.variants[book.index]);
  update();
};
$('#clear').onclick = () => {
  if (confirm('重置本方案的所有设计和批注？')) {
    book.variants[book.index] = { ...blank(), id: config.id, name: config.name };
    update();
  }
};
$('#seconds').onchange = (e) => {
  config.seconds = Math.max(1, Math.min(120, Number(e.target.value) || 5));
  e.target.value = config.seconds;
  persist();
};
$('#live').onchange = refresh;
$('#entrance').onchange = (e) => {
  config.entrance = e.target.checked;
  update();
};
// Bitmaps stay local and are shared by reference when duplicating a scheme.
const db = new Promise((resolve, reject) => {
  const req = indexedDB.open('cosmos-backgrounds', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('files');
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
async function bitmap(id, file) {
  const tx = (await db).transaction('files', file ? 'readwrite' : 'readonly');
  const files = tx.objectStore('files'),
    r = file ? files.put(file, id) : files.get(id);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(r.result);
    tx.onabort = () => reject(tx.error);
  });
}
$('#upload').onclick = () => $('#file').click();
$('#file').onchange = async (e) => {
  const file = e.target.files[0],
    target = config;
  e.target.value = '';
  if (!file) return;
  try {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
      throw Error('请选择 PNG、JPEG 或 WebP 图片');
    (await createImageBitmap(file)).close();
    const id = crypto.randomUUID();
    await bitmap(id, file);
    if (gardenColors[target.color]) target.color = 0;
    if (target.idle === 3) target.idle = 0;
    target.background = id;
    update();
  } catch (err) {
    alert(err.message);
  }
};
$('#removeBg').onclick = () => {
  delete config.background;
  update();
};
let playback = null;
function go(dir, auto = false) {
  if (!draft) return;
  if (!auto) stopPlay();
  const next = ids[ids.indexOf(page) + dir] || (auto ? ids[0] : null);
  if (!next) return;
  page = next;
  render();
  $('nav [aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
$('#play').onclick = () => start('deck');
$('#single').onclick = () => start('single');
$('#expand').addEventListener('click', () => {
  if (!document.body.classList.contains('full')) stopPlay();
});
let until = 0,
  total = 0;
$('section').addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || !e.deltaY) return;
    e.preventDefault();
    const t = performance.now();
    if (t < until) {
      until = t + 160;
      return;
    }
    total += e.deltaY * (e.deltaMode ? 35 : 1);
    if (Math.abs(total) >= 30) {
      go(Math.sign(total));
      total = 0;
      until = t + 300;
    }
  },
  { passive: false },
);
let touch;
stage.addEventListener('touchstart', (e) => {
  touch = e.touches[0].clientY;
});
stage.addEventListener('touchend', (e) => {
  const dy = touch - e.changedTouches[0].clientY;
  if (Math.abs(dy) > 55 && (tab !== 'objects' || document.body.classList.contains('full'))) go(Math.sign(dy));
});
window.addEventListener('keydown', (e) => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || !draft) return;
  if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    start(playback?.mode || 'deck');
  }
  if (!e.key.startsWith('Arrow')) return;
  e.preventDefault();
  if (playback && playback.mode === 'deck') {
    jumpSlide(['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1);
    return;
  }
  if (tab === 'objects' && selected && !document.body.classList.contains('full')) {
    const step = e.shiftKey ? 10 : 1,
      v = properties();
    v.x += { ArrowLeft: -step, ArrowRight: step }[e.key] || 0;
    v.y += { ArrowUp: -step, ArrowDown: step }[e.key] || 0;
    apply(selected, v);
    choose(selected);
    persist();
    syncViewer();
  } else go(['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1);
});
// The source art runs in a single WebGL context, reused while styling the same scene.
const scenesReady = new Promise((resolve) => {
  const script = node('script', '', document.head);
  script.onload = script.onerror = resolve;
  script.src = '/scenes.js';
});
function release() {
  if (renderer) {
    renderer.dispose();
    renderer.forceContextLoss();
    renderer = null;
  }
  lastScene = '';
}
function svgNode(tag, attrs, parent) {
  const el = document.createElementNS(ns, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  parent.append(el);
  return el;
}
const fontFamilies = [
  '',
  '"Songti SC",serif',
  '"Arial Black","PingFang SC",sans-serif',
  'Didot,"Songti SC",serif',
  'PosterGrotesk, PosterLight',
];
function cover(svg, config) {
  for (const el of [...svg.children]) if (!['defs', 'image'].includes(el.localName)) el.remove();
  if (config.layout === 2) return;
  const title = draft.cover.text.title[lang()],
    dark = ['loft', 'shore'].includes(config.art);
  function text(value, y, size, space = 0) {
    const el = svgNode(
      'text',
      {
        x: 540,
        y,
        'text-anchor': 'middle',
        'font-size': size,
        'letter-spacing': space,
        fill: dark ? '#102e45' : gardenPalette(config)?.text || '#fff6e4',
        'font-family': 'PosterGrotesk, PosterLight',
      },
      svg,
    );
    el.textContent = value;
    return el;
  }
  const dy = config.art === 'swell' ? 79 : 0;
  if (config.layout === 0 && title.includes('Agent')) {
    const headline = text('Agent', 208 + dy, 198, -5);
    headline.dataset.hero = '1';
    text(
      title.replace('Agent', '').replace(/\s+/g, ' ').trim().replace('我的 年度', '我的年度'),
      321 + dy,
      66,
      12,
    );
  } else text(title, 255 + dy, 91, 2);
  text('2026', 385 + dy, 29, 9);
  text('myagentyear2026', 1381, 22, 2);
}
const workspace = $('#workspace');
const bgUrls = [];
async function mount(markup, ticket) {
  for (const url of bgUrls) URL.revokeObjectURL(url);
  bgUrls.length = 0;
  workspace.querySelectorAll('.peer').forEach((el) => el.remove());
  const comparing = book.pins.length >= 2 && !document.body.classList.contains('full');
  const list = comparing ? [...new Set([...book.pins, book.index])].sort((a, b) => a - b) : [book.index];
  workspace.classList.toggle('comparing', comparing);
  const columns = Math.ceil(Math.sqrt(list.length));
  workspace.style.setProperty('--cols', columns);
  workspace.style.setProperty('--rows', Math.ceil(list.length / columns));
  stage.style.order = book.index;
  stage.dataset.name = labelOf(book.index);
  const mode = await mountSlide(markup, ticket, stage, Review.preview(config));
  if (ticket === serial) Review.renderChanges();
  for (const i of list) {
    if (ticket !== serial) return;
    if (i === book.index) continue;
    const peer = node('div', '', workspace);
    peer.tabIndex = 0;
    peer.setAttribute('role', 'button');
    peer.onkeydown = (e) => {
      if (e.key === 'Enter') switchTo(i);
    };
    peer.className = 'peer';
    peer.style.order = i;
    peer.dataset.name = labelOf(i);
    peer.setAttribute('aria-label', '编辑' + labelOf(i));
    peer.onclick = () => switchTo(i);
    // Isolate repeated SVG gradient, mask and clip-path IDs across slides.
    const root = peer.attachShadow({ mode: 'open' });
    node('style', 'svg{display:block;width:min(100cqw,75cqh);height:auto}', root);
    await mountSlide(markup, ticket, root, book.variants[i]);
  }
  return mode;
}
// The peak remains at the exact observed percentage, including 0 and 100.
function spectrumRail(rail) {
  const ratio = Number(rail.dataset.ratio);
  const y = Number(rail.dataset.y) + 9;
  const peak = 101 + ratio * 878;
  const inks = ['#4d77ff', '#32d3ff', '#a4faff', '#b69aff', '#ff92ab', '#ffb45a', '#fff2bc'];
  const groups = inks.map(() => '');
  for (let i = 0; i <= 146; i++) {
    const x = 101 + i * 878 / 146;
    const distance = Math.abs(x - peak);
    const envelope = Math.exp(-distance / 108);
    const height = 3 + (5 + 41 * envelope) * (.68 + .32 * Math.cos(i * .79 + y));
    const hue = Math.round(6 * i / 146);
    groups[hue] += `M${x.toFixed(1)} ${(y-height).toFixed(1)}v${(2*height).toFixed(1)}`;
  }
  rail.replaceChildren();
  groups.forEach((d, i) => svgNode('path', {
    d, stroke: inks[i], 'stroke-width': 3, 'stroke-linecap': 'round', opacity: .83,
  }, rail));
  svgNode('ellipse', {cx: peak, cy:y, rx:64, ry:59, fill:ratio<.5?'url(#ice)':'url(#sun)'},rail);
  svgNode('path', {d:`M${peak} ${y-45}v90`, stroke:'#fff', 'stroke-width':3},rail);
  svgNode('circle', {cx:peak,cy:y,r:8,fill:'#fff'},rail);
}

async function mountSlide(markup, ticket, target, config, slideId = page) {
  const primary = target === stage;
  const holder = document.createElement('div');
  holder.innerHTML = markup.svg;
  const svg = holder.querySelector('svg'),
    art = slideId === 'cover' && sourceTheme() === 'cosmos' ? config.art : '';
  const img = svg.querySelector('image'),
    src = img?.getAttribute('xlink:href');
  if (slideId === 'uses' && config.visual === 'galaxy') {
    svg.querySelectorAll('[data-task-icon]').forEach((icon, index) => {
      const rings = svgNode('g', { transform: `rotate(${index * 137})`, fill: 'none' }, icon);
      const ink = icon.querySelector('path').getAttribute('stroke');
      for (const [r, dash, width, opacity] of [[47, '1 3', 2, .78], [51, '68 8 12 18 3 53', 1.7, .84], [55, '1 6', 1.4, .53]]) {
        svgNode('circle', { r, stroke: ink, 'stroke-dasharray': dash, 'stroke-width': width, opacity }, rings);
      }
      svgNode('circle', {cx:51, cy:0, r:4, fill:'#fff'}, rings);
    });
  }
  const dialogue = slideId === 'courtesy' && config.visual === 'relay' && svg.querySelector('[data-dialogue]');
  const compact = dialogue && dialogue.dataset.dialogue === 'compact';
  if (dialogue) {
    // Leave headroom for two date windows or the annual rate.
    dialogue.setAttribute('transform', compact ? 'translate(0 -111)' : 'translate(0 -50)');
    for (const path of dialogue.querySelectorAll('path')) path.setAttribute('display', 'none');
    const lines = dialogue.querySelectorAll(':scope > g');
    lines[0]?.setAttribute('transform', 'translate(338 640)');
    lines[1]?.setAttribute('transform', compact ? 'translate(740 816)' : 'translate(740 832)');
  }
  if (slideId === 'style' && config.visual === 'polarity') {
    for (const rail of svg.querySelectorAll('[data-ratio]')) spectrumRail(rail);
  }
  if (slideId === 'rhythm' && config.visual === 'clearTheatre') {
    // Preserve path indices for layer edits when switching between the two views.
    for (const path of svg.querySelectorAll('[data-particles]')) path.setAttribute('display', 'none');
  }
  if (config.visual === 'ridge' && markup.ridge) {
    svg.querySelector('[data-part="hour-clock"]').outerHTML = markup.ridge;
    svg.querySelector('[data-part="peak-hour"]').setAttribute('y', 278);
    svg.querySelector('[data-part="peak-label"]').setAttribute('y', 342);
  }
  if (art) cover(svg, config);
  let mode = 'SVG';
  if (config.background) {
    const blob = await bitmap(config.background);
    if (ticket !== serial) return;
    if (!blob) throw Error('找不到本地图片，请重新导入');
    const bgUrl = URL.createObjectURL(blob);
    if (target.host?.classList.contains('frame')) target.host.blobURL = bgUrl;
    else bgUrls.push(bgUrl);
    const bg = img || svgNode('image', { width: 1080, height: 1440 }, svg);
    if (!img) {
      svg.prepend(bg);
      for (const r of svg.querySelectorAll(':scope > rect[width="1080"]')) r.setAttribute('opacity', '0');
    }
    bg.setAttribute('href', bgUrl);
    bg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    if (primary) release();
    mode = '位图 + SVG';
  } else if (src) {
    const custom = config.visual !== 'ridge' && visuals[slideId]?.[config.visual] ? config.visual : '';
    const sceneArt = custom || gardenPalette(config)?.[art] || art;
    const number = Number(src.match(/(\d+)\.jpg/)[1]);
    if (custom && custom !== 'checklist') img.setAttribute('href', '/optics/' + custom + '.jpg');
    if (art) {
      img.setAttribute('href', '/covers/' + sceneArt + '.jpg');
      img.addEventListener('error', () => {
        if (img.isConnected) $('#note').textContent = '本地没有这张封面底图，请启用 WebGL 或导入背景。';
      });
    }
    if ($('#live').checked) {
      await scenesReady;
      if (ticket !== serial) return;
      try {
        const key = sceneArt || String(number);
        if (primary && lastScene !== key) {
          release();
          renderer = window.liveScene(art ? 1 : number, sceneArt);
          lastScene = key;
        }
        const foreign = svgNode('foreignObject', { width: 1080, height: 1440 }, svg);
        img.replaceWith(foreign);
        let canvas;
        if (primary) canvas = renderer.domElement;
        else if (target.host?.classList.contains('frame')) {
          const scene = window.liveScene(art ? 1 : number, sceneArt);
          target.host.scene = scene;
          canvas = scene.domElement;
        } else {
          const scene = lastScene === key ? renderer : window.liveScene(art ? 1 : number, sceneArt);
          canvas = document.createElement('canvas');
          canvas.width = 1080;
          canvas.height = 1440;
          canvas.getContext('2d').drawImage(scene.domElement, 0, 0, 1080, 1440);
          if (scene !== renderer) {
            scene.dispose();
            scene.forceContextLoss();
          }
        }
        canvas.style.cssText = 'width:100%;height:100%;display:block;pointer-events:none';
        foreign.append(canvas);
        mode = 'WebGL + SVG';
      } catch (err) {
        console.warn(err);
        mode = '预渲染背景 + SVG';
      }
    } else {
      if (primary) release();
      mode = '预渲染背景 + SVG';
    }
  } else if (primary) release();
  if (compact && !config.background) {
    // Keep the footer on deep space when the artwork contracts vertically.
    const bg = svg.querySelector('foreignObject,image');
    const base = svgNode('rect', {width:1080, height:1440, fill:'#02040a'}, svg);
    bg.before(base);
    bg.setAttribute('transform', 'scale(1 .9)');
  }
  const family = config.font || (art ? (art === 'swell' ? 2 : squareGarden(art) ? 3 : 1) : 0);
  if (family)
    for (const t of svg.querySelectorAll('text')) {
      t.style.fontFamily = fontFamilies[family];
      t.style.fontWeight = family <= 2 ? '800' : '400';
      if (t.dataset.hero && [1, 3].includes(family)) t.style.fontStyle = 'italic';
    }
  svg.style.filter = filters[config.color] ?? 'none';
  svg.dataset.page = slideId;
  svg.dataset.variant = config.id;
  svg.querySelector('foreignObject,image')?.setAttribute('data-part', 'background');
  if (art) {
    const roles = svg.querySelector('[data-hero]')
      ? ['headline', 'subtitle', 'year', 'author']
      : ['headline', 'year', 'author'];
    svg.querySelectorAll('text').forEach((el, i) => (el.dataset.part = roles[i]));
  }
  if (primary) stage.replaceChildren(svg);
  else target.append(svg);
  if (family)
    for (const t of svg.querySelectorAll('text')) {
      const len = t.getComputedTextLength();
      if (len > 980) {
        t.setAttribute('textLength', 980);
        t.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      }
    }
  indexLayers(svg, config, primary, slideId);
  if (!primary) return mode;
  $('#png').disabled = false;

  return mode;
}
// Keep the original SVG transforms intact. Edits are in parent coordinates.
let nodes = [];
function indexLayers(svg, config, primary, slideId) {
  const layers = [
    ...svg.querySelectorAll(
      'g[data-part],text,image,foreignObject,path,circle,ellipse,rect,line,polyline,polygon,use',
    ),
  ].filter((el) => !el.closest('defs,clipPath,mask,pattern'));
  const counts = {};
  const unique = new Map();
  for (const el of layers)
    if (el.dataset.part) unique.set(el.dataset.part, 1 + (unique.get(el.dataset.part) || 0));
  const saved = designs.saved[config.id];
  const options = [new Option('点击画面或选择元素', '')];
  for (const el of layers) {
    const type = ['foreignObject', 'image'].includes(el.localName) ? 'background' : el.localName;
    const prefix = [lang(), slideId === 'cover' ? config.art + '-' + config.layout : '', ''].join('-');
    counts[type] = (counts[type] || 0) + 1;
    const legacy = prefix + type + '-' + counts[type];
    const role = el.dataset.part;
    const key = unique.get(role) === 1 && type !== 'background' ? prefix + 'part:' + role : legacy;
    if (key !== legacy) {
      for (const v of [config, saved].filter(Boolean)) {
        if (v.layers[legacy] && !v.layers[key]) {
          v.layers[key] = v.layers[legacy];
          delete v.layers[legacy];
          for (const k of Object.keys(v.intents || {}))
            if (k.startsWith(legacy + '.')) {
              v.intents[key + k.slice(legacy.length)] = v.intents[k];
              delete v.intents[k];
            }
        }
      }
    }
    el.dataset.layer = key;
    el.original = {
      transform: el.getAttribute('transform') || '',
      fill: el.getAttribute('fill'),
      stroke: el.getAttribute('stroke'),
    };
    el.label =
      { calendar: '日历热力图', 'week-chart': '星期分布图', 'hour-clock': '每日时段统计', 'hour-chart': '小时分布图', background: '背景' }[
        role
      ] ||
      (type === 'g' ? role : el.textContent?.trim().slice(0, 38)) ||
      (type === 'background' ? '背景' : type + ' ' + counts[type]);
    if (config.layers[key]) {
      if (primary && !Review.comparing) Review.capture(config, el);
      apply(el, config.layers[key]);
    }
    if (options.length < 350 || role || type === 'text' || config.layers[key])
      options.push(new Option(el.label, key));
  }
  if (!primary) return;
  nodes = layers;
  if (!Review.comparing && Object.keys(config.layers).length) persist();
  $('#layers').replaceChildren(...options);
  comments();
}
function apply(el, v) {
  const b = el.getBBox(),
    cx = b.x + b.width / 2,
    cy = b.y + b.height / 2;
  el.setAttribute(
    'transform',
    `translate(${v.x} ${v.y}) ${el.original.transform} translate(${cx} ${cy}) scale(${v.scale / 100}) translate(${-cx} ${-cy})`,
  );
  for (const attr of ['fill', 'stroke']) {
    const old = el.original[attr];
    if (v.ink && old !== 'none' && (attr === 'fill' || old)) el.setAttribute(attr, v.ink);
    else if (old === null) el.removeAttribute(attr);
    else el.setAttribute(attr, old);
  }
}
function properties() {
  Review.capture(config, selected);
  return (config.layers[selected.dataset.layer] ??= { x: 0, y: 0, scale: 100 });
}
function choose(el) {
  selected?.classList.remove('chosen');
  selected = el;
  $('#props').hidden = !el;
  if (!el) return;
  el.classList.add('chosen');
  const v = properties();
  const list = $('#layers');
  list.value = el.dataset.layer;
  if (!list.value) {
    list.add(new Option(el.label, el.dataset.layer));
    list.value = el.dataset.layer;
  }
  $('#dx').value = v.x;
  $('#dy').value = v.y;
  $('#scale').value = v.scale;
  $('#ink').disabled = ['foreignObject', 'image', 'g'].includes(el.localName);
  const rgb =
    getComputedStyle(el)[el.original.fill === 'none' ? 'stroke' : 'fill'].match(
      /^rgb\((\d+), (\d+), (\d+)\)/,
    );
  $('#ink').value =
    v.ink ||
    (rgb
      ? '#' +
        rgb
          .slice(1)
          .map((n) => Number(n).toString(16).padStart(2, '0'))
          .join('')
      : '#000000');
  $('#comment').value = v.comment || '';
}
function comments() {
  $('#comments').replaceChildren();
  for (const el of nodes) {
    const note = config.layers[el.dataset.layer]?.comment;
    if (note) node('button', el.label + ' · ' + note, $('#comments')).onclick = () => choose(el);
  }
}
$('#layers').onchange = (e) => choose(nodes.find((el) => el.dataset.layer === e.target.value));
for (const [id, key] of [
  ['dx', 'x'],
  ['dy', 'y'],
  ['scale', 'scale'],
  ['ink', 'ink'],
  ['comment', 'comment'],
]) {
  $('#' + id).oninput = (e) => {
    if (!selected) return;
    const v = properties();
    v[key] = ['ink', 'comment'].includes(key)
      ? e.target.value
      : key === 'scale'
        ? Math.max(1, Math.min(1000, +e.target.value))
        : +e.target.value;
    apply(selected, v);
    persist();
    comments();
    syncViewer();
  };
}
$('#restore').onclick = () => {
  if (!selected) return;
  delete config.layers[selected.dataset.layer];
  for (const field of Object.keys(config.intents || {}))
    if (field.startsWith(selected.dataset.layer + '.')) delete config.intents[field];
  apply(selected, properties());
  choose(selected);
  comments();
  persist();
  syncViewer();
};
stage.onpointerdown = (e) => {
  if (Review.comparing || e.button !== 0 || document.body.classList.contains('full') || !draft) return;
  const el = e.target.closest('[data-layer]');
  if (!el) return;
  if (tab !== 'objects' && el.localName !== 'text') return;
  panel('objects');
  choose(el);
  e.preventDefault();
  const inverse = el.parentNode.getScreenCTM().inverse();
  drag = { inverse, point: new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse), ...properties() };
  stage.setPointerCapture(e.pointerId);
};
stage.onpointermove = (e) => {
  if (!drag || !selected) return;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(drag.inverse),
    v = properties();
  $('#dx').value = v.x = Math.round(drag.x + p.x - drag.point.x);
  $('#dy').value = v.y = Math.round(drag.y + p.y - drag.point.y);
  apply(selected, v);
};
stage.onlostpointercapture = () => {
  if (drag) {
    drag = null;
    persist();
    syncViewer();
  }
};
function snapshot() {
  const svg = stage.querySelector('svg').cloneNode(true);
  svg.querySelector('.chosen')?.classList.remove('chosen');
  const foreign = svg.querySelector('foreignObject');
  if (foreign) {
    const image = svgNode(
      'image',
      {
        width: 1080,
        height: 1440,
        href: renderer.domElement.toDataURL(),
        transform: foreign.getAttribute('transform') || '',
      },
      svg,
    );
    foreign.replaceWith(image);
  }
  return svg;
}
function asData(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}
async function imageOfPage() {
  const svg = snapshot();
  for (const im of svg.querySelectorAll('image')) {
    const url = im.getAttribute('href') || im.getAttribute('xlink:href');
    im.removeAttributeNS('http://www.w3.org/1999/xlink', 'href');
    if (!url.startsWith('data:')) im.setAttribute('href', await asData(await (await fetch(url)).blob()));
  }
  const css = await Promise.all(
    ['PosterSC', 'PosterLight', 'PosterDisplay', 'PosterMono', 'PosterGrotesk']
      .filter((f) => svg.outerHTML.includes(f))
      .map(
        async (f) =>
          '@font-face{font-family:' +
          f +
          ';src:url(' +
          (await asData(await (await fetch('/' + f + '.ttf')).blob())) +
          ')}',
      ),
  );
  svgNode('style', {}, svg).textContent = css.join('');
  const im = new Image();
  im.src =
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await im.decode();
  return im;
}
$('#png').onclick = async () => {
  const name = theme() + '-' + num(page) + '-' + page + '-' + (book.index + 1);
  try {
    const im = await imageOfPage();
    const canvas = document.createElement('canvas');
    canvas.width = 2160;
    canvas.height = 2880;
    canvas.getContext('2d').drawImage(im, 0, 0, 2160, 2880);
    canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name + '.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    });
  } catch (err) {
    $('#note').textContent = '导出失败 · ' + err.message;
  }
};
