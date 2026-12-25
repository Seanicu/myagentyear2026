// The press has one sheet. Only its ink changes between impressions.
// All tracks are sampled from clip time (including reverse seeks), never wall time.
const ProofMotion = (() => {
  const score = {
    cover: ['四色落版', 1600],
    days: ['圆点排成四季', 1400],
    usage: ['中缝展卷', 1400],
    models: ['书脊升起四色圆', 1200],
    work: ['色块落柱', 1200],
    rhythm: ['一周七拍', 1200],
    typing: ['逐键敲入', 1200],
    thread: ['双日连线', 1400],
    uses: ['圆弧接力', 1200],
    direction: ['同心套准', 1200],
    phrases: ['打孔排字', 1200],
    courtesy: ['杠杆落稳', 1400],
    style: ['左右分栏', 1200],
    impression: ['睁眼', 1200],
    letter: ['逐行印信', 1600],
    closing: ['四色日落', 1600],
    end: ['收版', 1200],
  };
  const labels = Object.fromEntries(Object.entries(score).map(([id, [name]]) => ['press-' + id, name]));
  const enterMs = (s) => score[s.page][1];
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => x * x * (3 - 2 * x);
  const out = (x) => 1 - (1 - x) ** 3;

  function compile(left, right) {
    const tracks = [], originals = new Map();
    if (right) originals.set(right, right.getAttribute('style'));
    function track(el, start, end, draw) {
      if (!el) return;
      if (!originals.has(el)) originals.set(el, el.getAttribute('style'));
      tracks.push((u) => draw(el.style, clamp((u - start) / (end - start))));
    }
    function reset() {
      for (const [el, style] of originals)
        if (style === null) el.removeAttribute('style');
        else el.setAttribute('style', style);
    }
    function plate(svg, incoming) {
      const part = (id) => svg.querySelector('[data-part="' + id + '"]');
      const both = left && right;
      const start = incoming && both ? 0.32 : 0;
      const end = !incoming && both ? 0.55 : 1;
      // Local time always runs from bare paper to finished ink.
      function ink(el, a, b, draw) {
        const time = (x) => start + (end - start) * (incoming ? x : 1 - x);
        track(el, time(a), time(b), draw);
      }
      function series(group, selector, a, b, spread, draw) {
        const els = part(group)?.querySelectorAll(selector) || [];
        els.forEach((el, i) => {
          const delay = spread * i / Math.max(1, els.length - 1);
          ink(el, a + delay, b - spread + delay, (s, t) => draw(s, t, i, el));
        });
      }
      const fade = (s, t) => { s.opacity = smooth(t); };
      const lift = (s, t) => {
        fade(s, t);
        s.translate = '0 ' + (incoming ? 32 : -24) * (1 - out(t)) + 'px';
      };
      const scale = (s, x, y = x, origin = 'center') => {
        s.transformBox = 'fill-box';
        s.transformOrigin = origin;
        s.scale = x + ' ' + y;
      };
      const stamp = (s, t) => {
        scale(s, 0.15 + 0.85 * out(t));
        s.opacity = clamp(t * 5);
      };
      const rise = (s, t) => scale(s, 1, out(t), 'center bottom');
      const wipe = (s, t) => { s.clipPath = 'inset(0 ' + 100 * (1 - smooth(t)) + '% 0 0) fill-box'; };
      const labelsIn = (id) => series(id, 'text', 0.52, 1, 0.16, fade);
      if (both && incoming) {
        for (const id of ['paper-stock', 'paper-fibers', 'spot-swatch-bar'])
          ink(part(id), 0, 1, (s) => { s.opacity = 0; });
      }
      for (const el of svg.children) {
        const id = el.dataset.part || '';
        if (id === 'spot-swatch-bar' && !both) ink(el, 0, 0.25, fade);
        if (id === 'repo-imprint' || id === 'running-title') {
          if (both && !!left.querySelector('[data-part="running-title"]') ===
              !!right.querySelector('[data-part="running-title"]')) {
            if (incoming) ink(el, 0, 1, (s) => { s.opacity = 0; });
          } else ink(el, 0.35, 0.78, fade);
        } else if (el.localName === 'text') {
          const head = /^(hero-|year|title|kicker|closing-)/.test(id);
          const a = head ? (incoming ? (id === 'kicker' ? 0 : 0.08) : 0.32) : 0.55;
          ink(el, a, a + (head ? 0.32 : 0.42), head ? lift : fade);
        }
      }

      // The cover's four ink discs contract into the matching calendar quarters.
      series('spectral-horizon', 'circle', 0, 1, 0.33, (s, t, i) => {
        const q = 1 - smooth(t);
        const x = 252 + i * 192;
        const dx = (incoming ? 540 : 198) - x;
        const dy = incoming ? 0 : 505 + (3 - i) * 165 - 836;
        s.translate = dx * q + 'px ' + dy * q + 'px';
        scale(s, 1 - q * (incoming ? 0.8 : 0.95));
        s.opacity = clamp(t * 6);
      });
      ink(part('calendar-punch-bars'), 0, 0.94, (s, t) => {
        if (incoming) wipe(s, t);
        else {
          const d = (1 - smooth(t)) * 50;
          s.clipPath = 'inset(0 ' + d + '%) fill-box';
        }
      });
      ink(part('calendar-legend'), 0.65, 1, fade);
      ink(part('plotter-open-book'), 0, 1, (s, t) => {
        scale(s, smooth(t), 1);
        s.opacity = clamp(t * 8);
      });
      series('winding-ascending-orbits', 'circle', 0, 1, 0.38, (s, t, i, el) => {
        const q = 1 - smooth(t);
        s.translate = ((incoming ? 540 : 180 + 240 * i) - el.cx.baseVal.value) * q + 'px ' +
          ((incoming ? 740 : 1080) - el.cy.baseVal.value) * q + 'px';
        stamp(s, t);
      });
      ink(part('model-names-minimal'), 0.5, 1, lift);
      for (const id of ['solid-color-columns', 'subagent-token-columns', 'direction-columns']) {
        series(id, 'rect', 0.08, 0.84, 0.26, rise);
        labelsIn(id);
      }
      series('weekday-proportional-discs', 'circle', 0, 0.78, 0.4, stamp);
      labelsIn('weekday-proportional-discs');
      ink(part('hourly-daynight-spectrum'), 0.25, 1, wipe);
      series('olivetti-key-matrix', 'rect', incoming ? 0.17 : 0.22, 1, 0.55, (s, t) => {
        lift(s, t);
        scale(s, 1, 0.6 + out(t) * 0.4, 'center bottom');
      });

      // Draw actual variable-length pen strokes, including sparse data variants.
      for (const [id, selector] of [['two-suns-bridge', 'path'], ['swiss-quarter-arcs', 'path']]) {
        const paths = part(id)?.querySelectorAll(selector) || [];
        paths.forEach((el, i) => {
          const length = el.getTotalLength() + 1;
          const delay = 0.28 * i / paths.length;
          ink(el, 0.08 + delay, 0.72 + delay, (s, t) => {
            s.strokeDasharray = String(length);
            s.strokeDashoffset = length * (1 - smooth(t));
            s.opacity = clamp(t * 10);
          });
        });
      }
      ink(part('start-sun'), 0, 0.42, stamp);
      ink(part('end-sun'), 0.44, 0.92, stamp);
      series('two-suns-bridge', 'circle:not([data-part])', 0.3, 1, 0.34, stamp);
      labelsIn('two-suns-bridge');
      ink(part('swiss-arc-labels'), 0.45, 1, lift);
      series('pop-target-medallion', 'circle', 0, 0.87, 0.38, stamp);
      for (const id of ['carbon-punch-matrix', 'quote-carbon-bars']) {
        ink(part(id), 0, 0.82, wipe);
      }
      ink(part('mastered-phrases-list'), 0.4, 1, lift);
      for (const id of ['bauhaus-trend-scale', 'bauhaus-tilted-scale']) {
        ink(part(id), 0, 0.42, fade);
        const beam = part(id)?.querySelector('g');
        if (!beam) continue;
        // Append rotation in beam coordinates. Its SVG translation already puts
        // the local origin on the fulcrum, including any editor adjustments.
        const base = getComputedStyle(beam).transform;
        ink(beam, 0, 1, (s, t) => {
          const angle = (incoming ? -1 : 1) * 22 * (1 - t) ** 2 * Math.cos(2 * Math.PI * t);
          s.transform = base + ' rotate(' + angle + 'deg)';
        });
        labelsIn(id);
      }
      ink(part('system1974-balance-slabs'), incoming ? 0.16 : 0.22, 1, (s, t) => {
        s.clipPath = 'inset(0 ' + 50 * (1 - out(t)) + '%) fill-box';
      });
      ink(part('bauhaus-classic-eye'), incoming ? 0.12 : 0, 0.82, (s, t) => {
        const d = 50 * (1 - smooth(t));
        s.clipPath = 'inset(' + d + '% 0) fill-box';
      });
      ink(part('impression-keywords'), 0.4, 1, lift);
      series('letter-lines', 'text', 0, 0.86, 0.46, wipe);
      ink(part('abstract-page-turn'), 0.26, 1, (s, t) => {
        s.clipPath = 'inset(' + 100 * (1 - smooth(t)) + '% 0 0) fill-box';
      });
      series('spectral-sunset-suns', 'path', 0, 0.9, 0.26, (s, t) => {
        s.translate = '0 ' + (1 - smooth(t)) * (incoming ? -84 : 162) + 'px';
        s.clipPath = 'inset(0 0 ' + 100 * (1 - smooth(t)) + '% 0) fill-box';
      });
      series('horizon-carbon-reflections', 'rect', 0.28, 1, 0.32, (s, t) => scale(s, out(t), 1));
    }
    if (left) plate(left, false);
    if (right) plate(right, true);
    let reduced = false;
    return {
      reset,
      draw(u, still) {
        if (still !== reduced) reset();
        reduced = still;
        if (still) {
          if (right) right.style.opacity = left ? (u < 0.5 ? 0 : 1) : 1;
          return;
        }
        for (const sample of tracks) sample(u);
      },
    };
  }
  return {
    labels, compile, enterMs, paper: '#F6F2E7',
    supports: (s) => s.theme === 'proof' && Object.hasOwn(score, s.page),
    idleMs: (s) => s.v.seconds * 1000,
    edgeSpec(a, b) {
      const id = b?.page || 'end';
      return { kind: 'press-' + id, ms: score[id][1] };
    },
  };
})();
if (typeof module !== 'undefined') module.exports = ProofMotion;
