// Only the timeline advances time. Scene loading, seeking and pause do not
// consume clip time. Editor selection and pinned comparisons stay untouched.
const phaseNames = { enter: '入场', idle: '停留', exit: '退场' };
const kindNames = {
  portal: '穿过屏幕',
  dissolve: '交叠',
  push: '接力上滑',
  'cosmos-open': '星启开场',
  'cosmos-close': '星幕收尾',
  'cosmos-drift': '深空潜行',
  'cosmos-glide': '星轨上浮',
  'cosmos-iris': '星光绽放',
  'cosmos-veil': '光之帷幕',
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let playbackRate = 1;

function disposeFrame(f) {
  f.scene?.dispose();
  f.scene?.forceContextLoss();
  if (f.blobURL) URL.revokeObjectURL(f.blobURL);
  f.remove();
}
function stopPlay() {
  if (!playback) return;
  const s = playback;
  playback = null;
  playing = false;
  clearTimeout(s.preloadTimer);
  cancelAnimationFrame(s.raf);
  for (const item of s.frames.values()) disposeFrame(item.host);
  s.screen.remove();
  document.body.classList.remove('running', 'cosmos-theater');
  $('#timeline').hidden = true;
  $('#play').textContent = '▶ 整套播放';
  $('#single').textContent = '▶ 单张播放';
  if (s.opened && document.body.classList.contains('full')) $('#expand').click();
}
function controls(s) {
  const label = playing ? 'Ⅱ 暂停' : '▶ 继续';
  $(s.mode === 'deck' ? '#play' : '#single').textContent = label;
  $('#toggleTime').textContent = label;
}
function togglePlay() {
  const s = playback;
  if (!s) return;
  playing = !playing;
  s.last = null;
  controls(s);
  cancelAnimationFrame(s.raf);
  if (playing && !s.loading) s.raf = requestAnimationFrame(tick);
}
$('#toggleTime').onclick = togglePlay;

function activeChoreo() {
  return sourceTheme() === 'cosmos' && designs.cosmosAuto !== false && typeof CosmosMotion !== 'undefined'
    ? CosmosMotion
    : null;
}

function jumpSlide(dir) {
  const s = playback;
  if (!s) return;
  const idles = s.plan.clips.filter((c) => c.phase === 'idle');
  if (idles.length <= 1) return;
  const curIdx = s.clip ? idles.findIndex((c) => c.a === (s.clip.b || s.clip.a)) : 0;
  const nextIdx = Math.max(0, Math.min(idles.length - 1, curIdx + dir));
  const targetIdle = idles[nextIdx];
  const prevClip = s.plan.clips[s.plan.clips.indexOf(targetIdle) - 1];
  const jumpTo = prevClip && prevClip.b === targetIdle.a ? prevClip.start : targetIdle.start;
  s.time = jumpTo;
  s.last = null;
  cancelAnimationFrame(s.raf);
  showTime(s);
}
if ($('#prevSlide')) $('#prevSlide').onclick = () => jumpSlide(-1);
if ($('#nextSlide')) $('#nextSlide').onclick = () => jumpSlide(1);
if ($('#rate')) {
  $('#rate').onchange = (e) => {
    playbackRate = Number(e.target.value) || 1;
  };
}

function start(mode) {
  if (!draft || !config) return;
  if (playback?.mode === mode) return togglePlay();
  stopPlay();
  const index = mode === 'deck' ? -1 : ids.indexOf(page);
  const slides = sequence(index >= 0);
  const choreo = activeChoreo();
  const plan = Motion.timeline(slides, links, index, index < 0 ? 'all' : scope, choreo);
  if (!plan.total) {
    $('#note').textContent = '此阶段没有动画，请先设置时长或选择其他阶段。';
    return;
  }
  const opened = !document.body.classList.contains('full');
  if (opened) $('#expand').click();
  document.body.classList.add('running');
  if (choreo) document.body.classList.add('cosmos-theater');
  const screen = node('div', '', workspace);
  screen.id = 'screen';
  screen.onclick = () => {
    if (playback) togglePlay();
  };
  const s = (playback = {
    mode,
    plan,
    slides,
    opened,
    screen,
    choreo,
    frames: new Map(),
    time: 0,
    version: 0,
    last: null,
    preloadTimer: null,
  });
  playing = true;
  controls(s);
  $('#timeline').hidden = false;
  if ($('#prevSlide')) $('#prevSlide').hidden = mode !== 'deck';
  if ($('#nextSlide')) $('#nextSlide').hidden = mode !== 'deck';
  $('#seek').max = plan.total;
  const rail = $('#segments');
  rail.replaceChildren();
  for (const clip of plan.clips) {
    const label =
      index < 0
        ? clip.phase === 'idle'
          ? num(clip.a.page)
          : ''
        : phaseNames[clip.phase];
    const btn = node('button', label, rail);
    btn.className = clip.phase + (clip.auto ? ' auto' : '');
    btn.style.flex = clip.ms + ' 1 0%';
    btn.title = describe(clip);
    btn.setAttribute('aria-label', btn.title);
    btn.onclick = () => seek(clip.start);
  }
  showTime(s);
}
function describe(c) {
  const slideLabel = (x) => num(x.page) + ' ' + (names[x.page] || x.v.name);
  const kindLabel = kindNames[c.kind] || (c.a && c.b ? '衔接' : phaseNames[c.phase]);
  return [c.a, c.b].filter(Boolean).map(slideLabel).join(' → ') + ' · ' + kindLabel;
}
function seek(time) {
  if (!playback) return;
  if (playing) togglePlay();
  playback.time = Math.max(0, Math.min(playback.plan.total, time));
  showTime(playback);
}
$('#seek').oninput = (e) => seek(+e.target.value);
function tick(now) {
  const s = playback;
  if (!s || !playing) return;
  if (s.last != null) s.time += Math.max(0, now - s.last) * playbackRate;
  s.last = now;
  if (s.time >= s.plan.total) {
    if (!$('#loop').checked) return stopPlay();
    s.time = 0;
    s.clip = null;
    s.entered = null;
  }
  showTime(s);
}
function loadFrame(s, x) {
  if (!x || s !== playback) return null;
  if (s.frames.has(x)) return s.frames.get(x).ready;
  const host = node('div', '', s.screen);
  host.className = 'frame';
  const root = host.attachShadow({ mode: 'open' });
  node('style', 'svg{display:block;width:100%;height:100%;overflow:hidden}', root);
  const item = { host };
  s.frames.set(x, item);
  item.ready = (async () => {
    const response = await request('/preview', {
      presets: draft,
      theme: sourceTheme(),
      lang: $('#lang').value,
      page: x.page,
    });
    if (!host.isConnected) return null;
    await mountSlide(response, serial, root, x.v, x.page);
    if (!host.isConnected) {
      disposeFrame(host);
      return null;
    }
    const svg = root.querySelector('svg');
    const bg = svg.querySelector('[data-part="background"]');
    const url = bg?.getAttribute('href') || bg?.getAttribute('xlink:href');
    if (url) {
      const image = new Image();
      image.src = url;
      await image.decode();
    }
    const cosmos =
      typeof CosmosMotion !== 'undefined' && CosmosMotion.isCosmos(x)
        ? CosmosMotion.inspect(svg, x.page, x.v)
        : null;
    return {
      host,
      svg,
      bg,
      cosmos,
      texts: [...svg.querySelectorAll('text')],
      months: [...svg.querySelectorAll('[data-part^="month-"]')],
    };
  })();
  return item.ready;
}
async function prepare(s, c, version) {
  clearTimeout(s.preloadTimer);
  s.loading = true;
  s.last = null;
  const [left, right] = await Promise.all([loadFrame(s, c.a), loadFrame(s, c.b)]);
  if (playback !== s || version !== s.version) return;
  const subject = s.mode === 'single' ? s.slides[ids.indexOf(page)] : c.b || c.a;
  if (s.entered !== subject) {
    const i = s.slides.indexOf(subject),
      pending = [];
    const detail = {
      mode: s.mode,
      current: subject.page,
      variant: subject.v.id,
      previous: ids[i - 1] ?? null,
      next: ids[i + 1] ?? null,
      svg: (subject === c.b ? right : left).svg,
      duration: s.choreo ? s.choreo.enterMs(subject) : Motion.enterTime(subject.v),
      neighbour: async (dir) => {
        if (Math.abs(dir) !== 1) throw Error('仅支持相邻页面');
        return (await loadFrame(s, s.slides[i + dir]))?.svg ?? null;
      },
      waitUntil: (task) => pending.push(task),
    };
    stage.dispatchEvent(new CustomEvent('cosmos:enter', { detail }));
    await Promise.all(pending);
    if (playback !== s || version !== s.version) return;
    s.entered = subject;
  }
  const clipIdx = s.plan.clips.indexOf(c);
  const next = s.plan.clips[clipIdx + 1];
  const keep = new Set([c.a, c.b, next?.a, next?.b]);
  for (const [x, item] of s.frames) {
    item.host.style.visibility = 'hidden';
    if (!keep.has(x)) {
      disposeFrame(item.host);
      s.frames.delete(x);
    }
  }
  s.left = left;
  s.right = right;
  s.clip = c;
  s.loading = false;
  for (const f of [left, right])
    if (f) {
      f.host.style.cssText = 'visibility:visible;z-index:' + (f === right ? 2 : 1);
      if (f.rotated) {
        f.host.scene?.setYaw?.(0);
        f.rotated = false;
      }
      if (f.cosmos && typeof CosmosMotion !== 'undefined') CosmosMotion.reset(f);
      f.svg.style.scale = '';
      f.svg.style.opacity = '';
      if (f.bg) {
        f.bg.style.translate = '';
        f.bg.style.scale = '';
        f.bg.style.opacity = '';
      }
      for (const el of [...f.texts, ...f.months]) {
        el.style.opacity = '';
        el.style.translate = '';
      }
    }
  // Highlight active clip on the timeline rail.
  const segs = $('#segments').children;
  for (let i = 0; i < segs.length; i++) segs[i].setAttribute('aria-current', String(i === clipIdx));
  // Preload next slide slightly after idle begins so enter -> idle handoff never hiccups.
  if (c.phase === 'idle' && next) {
    const target = next.b || next.a;
    if (target && !s.frames.has(target)) {
      s.preloadTimer = setTimeout(() => {
        if (playback === s) loadFrame(s, target)?.catch(() => {});
      }, 220);
    }
  }
  showTime(s);
}
function showTime(s) {
  const { clip: c, t } = Motion.at(s.plan, s.time);
  $('#seek').value = s.time;
  $('#clock').textContent = (s.time / 1000).toFixed(2) + ' / ' + (s.plan.total / 1000).toFixed(2) + ' s';
  if (c !== s.clip || s.loading) {
    $('#phase').textContent = describe(c);
    const version = ++s.version;
    prepare(s, c, version).catch((err) => {
      if (s !== playback || version !== s.version) return;
      stopPlay();
      $('#note').textContent = '播放失败 · ' + err.message;
    });
    return;
  }
  paint(c, t, s.left, s.right);
  if (playing) s.raf = requestAnimationFrame(tick);
}
const clamp = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => 1 - (1 - clamp(t)) ** 3;
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const COSMOS_EDGE_KINDS = new Set([
  'cosmos-open',
  'cosmos-close',
  'cosmos-drift',
  'cosmos-glide',
  'cosmos-iris',
  'cosmos-veil',
]);

function paint(c, t, a, b) {
  const u = t / c.ms,
    p = smooth(u),
    still = reduced.matches;
  if (c.phase === 'idle') {
    const v = c.a.v;
    const target = v.target === 1 || !a.bg ? a.svg : a.bg;
    if (!still && v.idle) {
      const strength = (v.strength ?? 5) * Math.sin(Math.PI * u * (v.cycles || 1)) ** 2;
      if (v.idle === 3) {
        if (a.host.scene?.setYaw) {
          a.host.scene.setYaw(Math.sin(2 * Math.PI * u * (v.cycles || 1)) * (v.strength ?? 5) * 0.085);
          a.rotated = true;
        }
        if (c.auto && a.cosmos) CosmosMotion.paintIdle(a, u, t, c.ms, still);
      } else if (v.idle === 1) {
        target.style.transformOrigin = 'center';
        target.style.scale = 1 + 0.004 * strength;
      } else target.style.opacity = 1 - 0.017 * strength;
      return;
    }
    if (c.auto && a.cosmos && typeof CosmosMotion !== 'undefined') {
      CosmosMotion.paintIdle(a, u, t, c.ms, still);
    }
    return;
  }
  if (
    typeof CosmosMotion !== 'undefined' &&
    (COSMOS_EDGE_KINDS.has(c.kind) || (c.kind === 'portal' && (a?.cosmos || b?.cosmos)))
  ) {
    CosmosMotion.paintEdge(c.kind, a, b, u, still);
    return;
  }
  if (c.kind === 'portal' && !still && a.bg && b.bg && b.months.length === 12) {
    const [x, y] =
      a.bg.querySelector('canvas')?.dataset.screen?.split(',').map(Number) ||
      (c.a.v.art === 'loft' ? [0.506, 0.554] : [0.492, 0.56]);
    const zoom = smooth(u / 0.74);
    a.host.style.transformOrigin = x * 100 + '% ' + y * 100 + '%';
    a.host.style.transform =
      'translate(' +
      (0.5 - x) * zoom * 100 +
      '%,' +
      (0.5 - y) * zoom * 100 +
      '%) scale(' +
      Math.pow(14, zoom) +
      ')';
    b.host.style.backgroundColor = '#02040a';
    b.host.style.opacity = smooth((u - 0.32) / 0.36);
    b.bg.style.translate = '0 ' + 8 * (1 - smooth((u - 0.33) / 0.52)) + '%';
    for (const el of b.texts) el.style.opacity = smooth((u - 0.56) / 0.27);
    b.months.forEach((el, i) => (el.style.opacity = smooth((u - 0.62 - i * 0.021) / 0.149)));
    return;
  }
  if (c.kind !== 'basic' || still) {
    if (!still && c.kind === 'push') {
      a.host.style.transform = 'translateY(' + -p * 100 + '%)';
      b.host.style.transform = 'translateY(' + (1 - p) * 100 + '%)';
    } else {
      if (b) b.host.style.opacity = p;
      else a.host.style.opacity = 1 - p;
    }
    if (c.auto && b?.cosmos && typeof CosmosMotion !== 'undefined') {
      CosmosMotion.paintEnter(b, Math.max(0, Math.min(1, (u - 0.18) / 0.82)), still);
    }
    return;
  }
  if (a && c.a.v.exitStyle) {
    const out = smooth(t / c.a.v.exitMs);
    a.host.style.opacity = 1 - out;
    if (c.a.v.exitStyle === 2) a.host.style.transform = 'translateY(' + -out * 12 + '%)';
  }
  if (b) {
    const v = c.b.v;
    const elapsed = t - (v.delay || 0);
    const curve = [ease, smooth, clamp][v.curve || 0];
    const q = curve(elapsed / (v.duration ?? 440));
    if (v.motion === 0) b.host.style.transform = 'translateY(' + (1 - q) * 100 + '%)';
    if (v.motion === 1 || v.motion === 2) b.host.style.opacity = q;
    if (v.motion === 2) b.host.style.transform = 'scale(' + (0.9 + 0.1 * q) + ')';
    if (v.motion === 3 && c.a?.v.exitStyle) b.host.style.opacity = smooth(t / c.ms);
    if (v.entrance)
      b.texts.forEach((el, i) => {
        const k = curve((elapsed - Math.min(i, 14) * 52) / 410);
        el.style.opacity = k;
        el.style.translate = '0 ' + 20 * (1 - k) + 'px';
      });
  }
}
