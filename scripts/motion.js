// Shared between the local editor and the deterministic player. Times in ms.
const Motion = (() => {
  const fresh = () => ({ seconds: 5, motion: 0, color: 0, font: 0, art: '', layout: 0, layers: {} });
  const label = (i) => '方案 ' + (i < 26 ? String.fromCharCode(65 + i) : i + 1);
  function normalize(b = { index: 0, variants: [fresh(), { ...fresh(), color: 3, font: 1, motion: 1 }] }) {
    b.pins ??= [];
    b.variants.forEach((v, i) => {
      v.id ??= crypto.randomUUID();
      v.name ??= label(i);
    });
    b.defaultId ??= b.variants[b.index].id;
    return b;
  }
  const preferred = (b) => b.variants.find((v) => v.id === b.defaultId);
  function duplicate(b, v) {
    let n = b.variants.length;
    while (b.variants.some((x) => x.name === label(n))) n++;
    b.index = b.variants.push({ ...structuredClone(v), id: crypto.randomUUID(), name: label(n) }) - 1;
  }
  function remove(b, links, id) {
    const index = b.variants.findIndex((v) => v.id === id);
    if (index < 0 || id === b.defaultId || b.variants.length === 1) return false;
    b.variants.splice(index, 1);
    b.pins = b.pins.filter((i) => i !== index).map((i) => (i > index ? i - 1 : i));
    b.index = b.variants.indexOf(preferred(b));
    for (const [key, l] of Object.entries(links)) if (l.from === id || l.to === id) delete links[key];
    return true;
  }
  const pair = (a, b) => a.v.id + '>' + b.v.id;
  // Only structural inputs are dependencies. Names, copy and palette may change.
  function signature(s) {
    const { art, layout, background, layers } = s.v;
    const transforms = Object.entries(layers)
      .filter(([key, p]) => key.includes('-background-') && (p.x || p.y || p.scale !== 100))
      .map(([key, p]) => [key, p.x, p.y, p.scale])
      .sort();
    return JSON.stringify([
      s.theme,
      s.page,
      art,
      layout,
      background,
      transforms,
      // Before the duet became the default, an empty direction visual meant compass.
      ...(s.v.visual ? [s.v.visual] : s.page === 'direction' && s.theme === 'cosmos' ? ['checklist'] : []),
    ]);
  }
  function binding(a, b, kind, duration) {
    return { from: a.v.id, to: b.v.id, kind, duration, source: signature(a), target: signature(b) };
  }
  const OPTICAL_KINDS = new Set(['dissolve', 'push', 'cosmos-morph', 'cosmos-drift', 'cosmos-glide', 'cosmos-iris', 'cosmos-veil']);
  function compatible(a, b, l) {
    return (
      !!l &&
      l.from === a.v.id &&
      l.to === b.v.id &&
      l.source === signature(a) &&
      l.target === signature(b) &&
      (OPTICAL_KINDS.has(l.kind) || (l.kind === 'portal' && portal(a, b)))
    );
  }
  function portal(a, b) {
    return (
      (a.theme === 'cosmos' || String(a.theme).startsWith('custom-')) &&
      b.theme === a.theme &&
      a.page === 'cover' &&
      b.page === 'days' &&
      ['loft', 'shore', 'bloom', 'bloomFlux', 'porthole'].includes(a.v.art) &&
      !a.v.background &&
      !b.v.background &&
      ![a, b].some((s) =>
        Object.entries(s.v.layers).some(
          ([k, p]) => k.includes('-background-') && (p.x || p.y || p.scale !== 100),
        ),
      )
    );
  }
  function enterTime(v) {
    const ms = Math.max(v.motion === 3 ? 0 : (v.duration ?? 440), v.entrance ? 1138 : 0);
    return ms ? ms + (v.delay || 0) : 0;
  }
  function timeline(slides, links, index = -1, scope = 'all', choreo = null) {
    const clips = [];
    let total = 0;
    function add(phase, a, b, ms, kind, auto = false) {
      if (!ms || (scope !== 'all' && scope !== phase)) return;
      clips.push({ phase, a, b, ms, kind, auto, start: total });
      total += ms;
    }
    const supports = (slide) => !!(slide && choreo && (choreo.supports ? choreo.supports(slide) : choreo.isCosmos(slide)));
    function edge(i, phase) {
      const a = slides[i - 1],
        b = slides[i];
      const l = a && b && links[pair(a, b)];
      const bound = compatible(a, b, l);
      if (bound) {
        add(phase, a, b, l.duration, l.kind, !!choreo);
        return;
      }
      if (supports(a) || supports(b)) {
        const spec = choreo.edgeSpec(a, b);
        add(phase, a, b, spec.ms, spec.kind, true);
        return;
      }
      add(phase, a, b, Math.max(a?.v.exitMs ?? 0, b ? enterTime(b.v) : 0), 'basic', false);
    }
    const first = index < 0 ? 0 : index,
      last = index < 0 ? slides.length - 1 : index;
    for (let i = first; i <= last; i++) {
      edge(i, 'enter');
      const idleMs = supports(slides[i]) ? choreo.idleMs(slides[i]) : slides[i].v.seconds * 1000;
      add('idle', slides[i], null, idleMs, 'idle', supports(slides[i]));
    }
    edge(last + 1, 'exit');
    return { clips, total };
  }
  function at(plan, time) {
    const clip = plan.clips.find((c) => time < c.start + c.ms) ?? plan.clips.at(-1);
    return { clip, t: Math.max(0, Math.min(clip.ms, time - clip.start)) };
  }
  return {
    fresh,
    normalize,
    preferred,
    duplicate,
    remove,
    pair,
    binding,
    compatible,
    portal,
    timeline,
    at,
    enterTime,
  };
})();
if (typeof module !== 'undefined') module.exports = Motion;
