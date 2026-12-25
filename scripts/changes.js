// Keep source review separate from preset saving and named design checkpoints.
const Review = (() => {
  const defaults = {
    ...Motion.fresh(),
    visual: '',
    duration: 440,
    delay: 0,
    curve: 0,
    entrance: false,
    idle: 0,
    target: 0,
    cycles: 1,
    strength: 5,
    exitStyle: 0,
    exitMs: 0,
    background: null,
  };
  const origin = { x: 0, y: 0, scale: 100, ink: null, comment: '' };
  const titles = {
    x: 'X 偏移',
    y: 'Y 偏移',
    scale: '缩放 %',
    ink: '颜色',
    comment: '批注',
    art: '封面场景',
    visual: '主视觉',
    layout: '标题排版',
    font: '字体',
    color: '配色',
    background: '背景图',
    duration: '入场毫秒',
    motion: '入场',
    delay: '延迟毫秒',
    curve: '缓动',
    entrance: '文字入场',
    idle: '待机',
    target: '范围',
    cycles: '周期',
    strength: '强度',
    seconds: '停留秒数',
    exitStyle: '退场',
    exitMs: '退场毫秒',
  };
  const intents = ['方向参考', '精确采用', '待讨论', '仅实验'];
  designs.review ??= { id: crypto.randomUUID(), baselines: {}, metadata: {}, consumed: [] };
  const state = designs.review;
  let revision,
    timer,
    writing = false,
    last = '',
    stale = false,
    before = null,
    error = '';
  function baseOf(v) {
    return { ...defaults, ...state.baselines[v.id] };
  }
  function changes(v) {
    const list = [];
    function add(layer, k, old, value) {
      if (old === value) return;
      const field = layer ? layer + '.' + k : k;
      const item = {
        field,
        layer,
        property: k,
        title: titles[k],
        from: old,
        to: value,
        intent: v.intents?.[field] ?? intents[0],
      };
      if (layer) {
        item.language = layer.startsWith('1-') ? 'en' : 'zh';
        item.element = state.metadata[layerId(v, layer)] ?? { label: layer, review: true };
        const attrs = item.element.original;
        if (attrs?.[k] != null && ['x', 'y'].includes(k) && !attrs.transform && Number.isFinite(+attrs[k])) {
          item.position = { from: +attrs[k], to: +attrs[k] + value };
        }
      }
      list.push(item);
    }
    const base = baseOf(v);
    for (const k of Object.keys(defaults)) if (k !== 'layers') add(null, k, base[k], v[k] ?? defaults[k]);
    for (const [key, props] of Object.entries(v.layers))
      for (const [k, value] of Object.entries(origin)) add(key, k, value, props[k] ?? value);
    return list;
  }
  const layerId = (v, key) => v.id + '/' + key;
  function capture(v, el) {
    const key = el.dataset.layer;
    const attrs = {};
    for (const k of ['x', 'y', 'cx', 'cy', 'width', 'height', 'font-size', 'text-anchor', 'r']) {
      if (el.hasAttribute(k)) attrs[k] = el.getAttribute(k);
    }
    state.metadata[layerId(v, key)] ??= {
      label: el.label,
      part: el.dataset.part || null,
      tag: el.localName,
      review: !key.includes('-part:') && el.dataset.part !== 'background',
      original: { ...attrs, ...el.original },
    };
  }
  function reset(v, item) {
    const { layer, field, property: k } = item;
    if (layer) {
      const props = v.layers[layer];
      if (props) {
        if (origin[k] === null || k === 'comment') delete props[k];
        else props[k] = origin[k];
        if (Object.keys(origin).every((p) => (props[p] ?? origin[p]) === origin[p])) delete v.layers[layer];
      }
    } else {
      const value = baseOf(v)[k];
      if (value === null) delete v[k];
      else v[k] = value;
    }
    if (v.intents) delete v.intents[field];
  }
  function consume(receipts) {
    for (const receipt of receipts) {
      if (state.consumed.includes(receipt.id)) continue;
      const v = Object.values(designs.pages)
        .flatMap((b) => b.variants)
        .find((x) => x.id === receipt.variant);
      if (v)
        for (const item of receipt.changes) {
          for (const target of [v, designs.saved[v.id]].filter(Boolean)) {
            const current = changes(target).find((x) => x.field === item.field);
            if (current && current.to === item.to && current.from === item.from) reset(target, item);
          }
          if (item.layer) delete state.metadata[layerId(v, item.layer)];
        }
      state.consumed.push(receipt.id);
    }
  }
  function records() {
    const result = { templates: designs.themes, transitions: links };
    for (const [key, b] of Object.entries(designs.pages)) {
      const [template, page] = key.split('/');
      for (const v of b.variants)
        result[v.id] = {
          template,
          page,
          name: v.name,
          default: b.defaultId === v.id,
          changes: changes(v),
          settings: Object.fromEntries(
            Object.keys(defaults)
              .filter((k) => k !== 'layers')
              .map((k) => [k, v[k] ?? defaults[k]]),
          ),
        };
    }
    return result;
  }
  function status(text, bad = false) {
    $('#journalState').textContent = text;
    $('#journalState').classList.toggle('error', bad);
    $('#retrySync').hidden = !bad || stale;
  }
  async function connect() {
    try {
      const data = await request('/journal', { id: state.id });
      revision = data.revision;
      consume(data.receipts);
      error = '';
    } catch (e) {
      error = e.message;
      status('仅浏览器暂存 · ' + error, true);
    }
  }
  async function init() {
    for (const [key, b] of Object.entries(designs.pages)) {
      Motion.normalize(b);
      seed(b);
      // A previously edited default can now be the shipped design. Advance
      // only matching fields, keeping the artwork, checkpoints and other edits.
      const [template, pageId] = key.split('/');
      const initial = template === 'cosmos' && CosmosDesign.defaults[pageId];
      if (!initial) continue;
      const v = Motion.preferred(b);
      const baseline = state.baselines[v.id];
      for (const [field, value] of Object.entries(initial)) {
        if (v[field] === value && (baseline[field] ?? defaults[field]) === defaults[field])
          baseline[field] = value;
      }
    }
    localStorage.setItem(storeKey, JSON.stringify(designs));
    await connect();
  }
  function seed(b, initial = {}) {
    for (const [i, v] of b.variants.entries()) {
      state.baselines[v.id] ??= i === 1 ? { font: 1, color: 3, motion: 1 } : i === 0 ? { ...initial } : {};
    }
  }
  function clone(v, copy) {
    state.baselines[copy.id] = structuredClone(state.baselines[v.id] || {});
    for (const key of Object.keys(v.layers)) {
      const info = state.metadata[layerId(v, key)];
      if (info) state.metadata[layerId(copy, key)] = structuredClone(info);
    }
  }
  function forget(v) {
    delete state.baselines[v.id];
    for (const key of Object.keys(state.metadata)) if (key.startsWith(v.id + '/')) delete state.metadata[key];
  }
  async function flush() {
    clearTimeout(timer);
    if (stale || writing || revision == null) return;
    const data = records(),
      encoded = JSON.stringify(data);
    if (last === encoded && !error) return status('已同步到 .studio · v' + revision);
    writing = true;
    try {
      const result = await request('/journal', { id: state.id, revision, records: data });
      revision = result.revision;
      last = encoded;
      error = '';
      status('已同步到 .studio · v' + revision);
    } catch (e) {
      error = e.message;
      status('仅浏览器暂存 · ' + error, true);
    } finally {
      writing = false;
    }
    if (stale) status('其他窗口已修改设计，请刷新后再编辑', true);
    else if (!error && JSON.stringify(records()) !== last) flush();
  }
  function queue() {
    if (stale) return;
    if (config) renderChanges();
    if (revision == null) return;
    clearTimeout(timer);
    timer = setTimeout(flush, 300);
    status('正在同步设计…');
  }
  function describe(item, value) {
    if (item.property === 'visual' && !value)
      return { work: '粒子芯片', rhythm: '光谱剧场', direction: '共振双弦', phrases: '星尘回声', impression: '平面星树' }[page] || '原版';
    if (value == null) return item.property === 'ink' ? item.element.original?.fill || '原色' : '无';
    if (item.property === 'background') return '本机图片';
    if (typeof value === 'boolean') return value ? '开启' : '关闭';
    return choices[item.property]?.[value] ?? String(value === '' ? '空' : value);
  }
  function renderChanges() {
    const items = changes(config);
    $('#changesTab').textContent = '变更' + (items.length ? ' ' + items.length : '');
    for (const id of ids) {
      const b = designs.pages[theme() + '/' + id];
      const mark = $('#mark-' + id)?.parentNode;
      if (mark) mark.classList.toggle('modified', !!b?.variants.some((v) => changes(v).length));
    }
    if (tab !== 'changes') return;
    $('#compareBase').textContent = before ? '返回修改后' : '查看修改前';
    $('#compareBase').disabled = !items.length && !before;
    $('#undoAll').disabled = !items.length || !!before;
    const root = $('#changeList');
    root.replaceChildren();
    if (!items.length) node('p', '当前方案没有待整合的修改。', root).className = 'hint';
    for (const item of items) {
      const row = node('div', '', root);
      row.className = 'change';
      const name = item.layer
        ? (item.language === 'zh' ? '中' : '英') + ' · ' + item.element.label
        : '方案设置';
      const title = node('strong', name, row);
      if (item.element?.review) title.append(' · 需复核');
      const line = node('p', item.title + '　', row);
      node('del', describe(item, item.from), line);
      line.append(' → ');
      node('b', describe(item, item.to), line);
      if (item.position)
        node(
          'small',
          '　' + item.property.toUpperCase() + ' ' + item.position.from + ' → ' + item.position.to,
          line,
        );
      const buttons = node('div', '', row);
      buttons.className = 'chips';
      for (const intent of intents) {
        const btn = node('button', intent, buttons);
        btn.setAttribute('aria-pressed', intent === item.intent);
        btn.onclick = () => {
          (config.intents ??= {})[item.field] = intent;
          persist();
        };
      }
      const undo = node('button', '撤销', buttons);
      undo.disabled = !!before;
      undo.onclick = () => {
        reset(config, item);
        update();
      };
      if (item.layer) {
        const el = nodes.find((x) => x.dataset.layer === item.layer);
        if (el && !before)
          node('button', '定位', buttons).onclick = () => {
            panel('objects');
            choose(el);
          };
      }
    }
  }
  $('#retrySync').onclick = async () => {
    if (revision == null) {
      await connect();
      if (revision != null) refresh();
    } else flush();
  };
  $('#undoAll').onclick = () => {
    if (!confirm('撤销当前方案两个语言的所有设计修改、页内动画和批注？保存版本和跨页绑定保留。')) return;
    for (const item of changes(config)) reset(config, item);
    update();
  };
  $('#compareBase').onclick = () => {
    before = before ? null : config.id;
    refresh();
  };
  function stopCompare() {
    if (before) {
      before = null;
      refresh();
    }
  }
  function preview(v) {
    if (before !== v.id) {
      before = null;
      return v;
    }
    const copy = structuredClone(v);
    for (const item of changes(v)) reset(copy, item);
    return copy;
  }
  window.addEventListener('storage', (e) => {
    if (e.key === storeKey && e.newValue !== JSON.stringify(designs)) {
      stale = true;
      clearTimeout(timer);
      status('其他窗口已修改设计，请刷新后再编辑', true);
    }
  });
  if (!theater) window.addEventListener('pagehide', () => {
    if (!draft || stale || writing || revision == null) return;
    const data = records();
    if (JSON.stringify(data) !== last)
      fetch('/journal', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: state.id, revision, records: data }),
      }).catch(() => {});
  });
  if (!theater) document.addEventListener('visibilitychange', () => {
    if (document.hidden && draft) flush();
  });
  return {
    init,
    seed,
    clone,
    forget,
    queue,
    capture,
    preview,
    stopCompare,
    renderChanges,
    get stale() {
      return stale;
    },
    get comparing() {
      return !!before;
    },
  };
})();
