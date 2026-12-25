// Deterministic Cosmos choreography engine. Every visual frame is a pure
// function of (clip, t) so timeline scrubbing, pause and resume stay exact.
const CosmosMotion = (() => {
  const clamp = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t);
  const mix = (a, b, t) => a + (b - a) * t;
  const sub = (t, start, dur) => (dur <= 0 ? (t >= start ? 1 : 0) : clamp((t - start) / dur));

  // Exact cubic-bezier solver (Newton-Raphson with bisection fallback).
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1,
      bx = 3 * (x2 - x1) - cx,
      ax = 1 - cx - bx;
    const cy = 3 * y1,
      by = 3 * (y2 - y1) - cy,
      ay = 1 - cy - by;
    const sampleX = (u) => ((ax * u + bx) * u + cx) * u;
    const sampleY = (u) => ((ay * u + by) * u + cy) * u;
    const slopeX = (u) => (3 * ax * u + 2 * bx) * u + cx;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let u = x;
      for (let i = 0; i < 6; i++) {
        const err = sampleX(u) - x;
        if (Math.abs(err) < 1e-5) return sampleY(u);
        const d = slopeX(u);
        if (Math.abs(d) < 1e-6) break;
        u -= err / d;
      }
      let lo = 0,
        hi = 1;
      u = x;
      for (let i = 0; i < 12; i++) {
        const val = sampleX(u);
        if (Math.abs(val - x) < 1e-5) break;
        if (val < x) lo = u;
        else hi = u;
        u = (lo + hi) * 0.5;
      }
      return sampleY(u);
    };
  }

  // Design-system curves matching Emil Kowalski's easing tokens.
  const easeOut = cubicBezier(0.23, 1, 0.32, 1);
  const easeInOut = cubicBezier(0.77, 0, 0.175, 1);
  const easeDrawer = cubicBezier(0.32, 0.72, 0, 1);

  const EDGE_KINDS = {
    'cosmos-drift': '深空潜行',
    'cosmos-glide': '星轨上浮',
    'cosmos-iris': '星光绽放',
    'cosmos-veil': '光之帷幕',
  };

  // Curated reading rhythm per page (ms). Balanced for immersive legibility.
  const PAGES = {
    cover: { enter: 1300, idle: 3200, drift: 0.024, origin: '50% 52%' },
    days: { enter: 1500, idle: 5000, drift: 0.022, origin: '72% 32%' },
    usage: { enter: 1350, idle: 4600, drift: 0.026, origin: '50% 56%' },
    models: { enter: 1600, idle: 5400, drift: 0.02, origin: '50% 34%' },
    work: { enter: 1400, idle: 4600, drift: 0.024, origin: '50% 42%' },
    rhythm: { enter: 1750, idle: 5800, drift: 0.02, origin: '50% 34%' },
    typing: { enter: 1400, idle: 4600, drift: 0.024, origin: '48% 45%' },
    thread: { enter: 1650, idle: 5200, drift: 0.022, origin: '50% 50%' },
    uses: { enter: 1500, idle: 5000, drift: 0.026, origin: '77% 19%' },
    direction: { enter: 1400, idle: 4600, drift: 0.024, origin: '50% 42%' },
    phrases: { enter: 1650, idle: 5400, drift: 0.022, origin: '50% 78%' },
    courtesy: { enter: 1650, idle: 5000, drift: 0.022, origin: '50% 48%' },
    style: { enter: 1550, idle: 5200, drift: 0.022, origin: '76% 18%' },
    impression: { enter: 1650, idle: 5400, drift: 0.026, origin: '76% 58%' },
    letter: { enter: 1850, idle: 6000, drift: 0.024, origin: '50% 66%' },
    closing: { enter: 1700, idle: 5400, drift: 0.052, origin: '50% 53%' },
  };

  // Curated transitions between adjacent chapters.
  const EDGES = {
    'cover>days': ['cosmos-iris', 1250],
    'days>usage': ['cosmos-drift', 1150],
    'usage>models': ['cosmos-glide', 1100],
    'models>work': ['cosmos-glide', 1100],
    'work>rhythm': ['cosmos-glide', 1150],
    'rhythm>typing': ['cosmos-glide', 1100],
    'typing>thread': ['cosmos-drift', 1250],
    'thread>uses': ['cosmos-iris', 1200],
    'uses>direction': ['cosmos-glide', 1100],
    'direction>phrases': ['cosmos-drift', 1150],
    'phrases>courtesy': ['cosmos-iris', 1200],
    'courtesy>style': ['cosmos-iris', 1150],
    'style>impression': ['cosmos-iris', 1250],
    'impression>letter': ['cosmos-drift', 1350],
    'letter>closing': ['cosmos-veil', 1750],
  };

  const SCREEN_COVERS = new Set(['loft', 'shore', 'bloom', 'bloomFlux', 'porthole']);

  function isCosmos(slide) {
    return !!slide && (slide.theme === 'cosmos' || String(slide.theme).startsWith('custom-'));
  }

  function hasPortal(a, b) {
    if (!a || !b || !isCosmos(a) || !isCosmos(b)) return false;
    if (a.page !== 'cover' || b.page !== 'days') return false;
    if (!SCREEN_COVERS.has(a.v.art)) return false;
    if (a.v.background || b.v.background) return false;
    return ![a, b].some((s) =>
      Object.entries(s.v.layers || {}).some(
        ([k, p]) => k.includes('-background-') && (p.x || p.y || p.scale !== 100),
      ),
    );
  }

  function portalAnchor(a, bg) {
    const projected = bg?.querySelector?.('canvas')?.dataset.screen?.split(',').map(Number);
    if (projected && projected.length === 2 && projected.every(Number.isFinite)) return projected;
    if (a?.v.art === 'loft') return [0.506, 0.554];
    if (a?.v.art === 'shore') return [0.492, 0.56];
    // Bloom / bloomFlux / porthole CRT & porthole window center is at (540, 752) in 1080x1440.
    return [0.5, 752 / 1440];
  }

  function enterMs(slide) {
    if (!isCosmos(slide)) return 440;
    return PAGES[slide.page]?.enter ?? 1350;
  }

  function idleMs(slide) {
    if (!isCosmos(slide)) return (slide?.v.seconds || 5) * 1000;
    // Respect explicit user customization away from the 5s default.
    if (slide.v.seconds && slide.v.seconds !== 5) return slide.v.seconds * 1000;
    return PAGES[slide.page]?.idle ?? 5000;
  }

  function exitMs(slide) {
    if (!isCosmos(slide)) return 0;
    return slide.page === 'closing' ? 1150 : 750;
  }

  function edgeSpec(a, b) {
    if (!a && b) return { kind: 'cosmos-open', ms: enterMs(b) };
    if (a && !b) return { kind: 'cosmos-close', ms: exitMs(a) };
    if (hasPortal(a, b)) return { kind: 'portal', ms: 1900 };
    const spec = EDGES[a.page + '>' + b.page];
    if (spec) return { kind: spec[0], ms: spec[1] };
    return { kind: 'cosmos-drift', ms: 1150 };
  }

  // Wrap an SVG node inside a clean <g data-anim-wrap> so CSS transforms NEVER
  // collide with existing SVG transform="..." attributes (including user edits).
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function wrapOuter(el, ox, oy) {
    if (!el || !el.parentNode) return null;
    const g = el.ownerDocument.createElementNS(SVG_NS, 'g');
    g.dataset.animWrap = '1';
    if (ox != null && oy != null) {
      g.style.transformBox = 'view-box';
      g.style.transformOrigin = `${ox}px ${oy}px`;
    }
    el.parentNode.insertBefore(g, el);
    g.appendChild(el);
    return g;
  }

  function wrap(el, ox, oy) {
    if (!el || !el.parentNode) return null;
    if (el.parentNode.dataset?.animWrap === '1') {
      const g = el.parentNode;
      if (ox != null && oy != null) {
        g.style.transformBox = 'view-box';
        g.style.transformOrigin = `${ox}px ${oy}px`;
      }
      return g;
    }
    return wrapOuter(el, ox, oy);
  }

  function setMotion(el, opacity, transform = '') {
    if (!el) return;
    el.style.opacity = String(opacity);
    el.style.transform = transform;
  }

  // Parse a pure or formatted integer from hero numbers (e.g. "164", "73,227,683", "7,681 次调用").
  function parseCounter(el) {
    if (!el) return null;
    const raw = el.textContent || '';
    const m = raw.match(/^(.*?)(\d[\d,]*)(.*)$/);
    if (!m) return null;
    const value = Number(m[2].replace(/,/g, ''));
    if (!Number.isFinite(value) || value < 5) return null;
    const commas = m[2].includes(',');
    return {
      el,
      raw,
      prefix: m[1],
      suffix: m[3],
      value,
      commas,
      // Start at 62% so digit count stays stable and never overlaps adjacent units.
      from: Math.max(1, Math.floor(value * 0.62)),
    };
  }

  function paintCounter(counter, p) {
    if (!counter) return;
    if (p >= 0.999) {
      if (counter.el.textContent !== counter.raw) counter.el.textContent = counter.raw;
      return;
    }
    const cur = Math.round(mix(counter.from, counter.value, p));
    const formatted = counter.commas ? cur.toLocaleString('en-US') : String(cur);
    const next = counter.prefix + formatted + counter.suffix;
    if (counter.el.textContent !== next) counter.el.textContent = next;
  }

  // Inspect a mounted playback SVG once and collect semantic animation actors.
  function inspect(svg, page, v) {
    const q = (sel) => svg.querySelector(sel);
    const qa = (sel) => [...svg.querySelectorAll(sel)];
    const animated = new Set();
    const track = (el, ox, oy) => {
      const w = wrap(el, ox, oy);
      if (w) animated.add(w);
      return w;
    };

    const bgEl = q('[data-part="background"]');
    const chromeEls = [
      q('[data-part="running-title"]'),
      q('[data-part="author"]'),
      q('[data-part="page-number"]'),
      ...qa('path[transform*="417 1357"]'),
    ].filter(Boolean);
    const chrome = chromeEls.map((el) => track(el, 540, 720)).filter(Boolean);
    const chromeSet = new Set(chromeEls);

    const headlineEl = q('[data-part="headline"]');
    const heroEl = q('[data-part="hero"]');
    const remarkLeadEl = q('[data-part="remark-lead"]');
    const remarkEl = q('[data-part="remark"]');

    const headline = headlineEl ? track(headlineEl, 540, Number(headlineEl.getAttribute('y')) || 192) : null;
    const hero = heroEl ? track(heroEl, 540, Number(heroEl.getAttribute('y')) || 336) : null;
    const remarks = [remarkLeadEl, remarkEl]
      .filter(Boolean)
      .map((el) => track(el, 540, Number(el.getAttribute('y')) || 1290))
      .filter(Boolean);

    const actor = {
      page,
      v,
      svg,
      bg: bgEl,
      chrome,
      headline,
      hero,
      remarks,
      counters: [],
      animated,
      extra: {},
      resetHooks: [],
    };

    const pageTexts = qa('text').filter(
      (el) =>
        !chromeSet.has(el) &&
        el !== headlineEl &&
        el !== heroEl &&
        el !== remarkLeadEl &&
        el !== remarkEl &&
        !el.closest('[data-part="calendar"],[data-part="hour-clock"],[data-part="week-chart"],[data-part="span"],[data-part="interval"],[data-dialogue],[role="list"]'),
    );

    // Helper: collect standard horizontal light-beams (work, direction, typing, style).
    function collectBeams(root = svg) {
      const bars = [...root.querySelectorAll('rect[fill^="url(#band)"]')];
      return bars.map((bar) => {
        const x = Number(bar.getAttribute('x')) || 0;
        const y = Number(bar.getAttribute('y')) || 0;
        const w = Number(bar.getAttribute('width')) || 0;
        const h = Number(bar.getAttribute('height')) || 14;
        const prev = bar.previousElementSibling;
        const trackRect = prev?.localName === 'rect' ? track(prev, x, y + h / 2) : null;
        const next = bar.nextElementSibling;
        const tipEl = next?.localName === 'ellipse' ? next : null;
        const tipCx = tipEl ? Number(tipEl.getAttribute('cx')) || x + w : x + w;
        const tipCy = tipEl ? Number(tipEl.getAttribute('cy')) || y + h / 2 : y + h / 2;
        const tip = tipEl ? track(tipEl, tipCx, tipCy) : null;
        const barWrap = track(bar, x, y + h / 2);
        return { x, y, w, h, track: trackRect, bar: barWrap, tip };
      });
    }

    switch (page) {
      case 'cover': {
        const yearEl = q('[data-part="year"]');
        const subEl = q('[data-part="subtitle"]');
        const texts = [headlineEl, subEl, yearEl, ...pageTexts]
          .filter((el, i, arr) => el && arr.indexOf(el) === i)
          .map((el) => track(el, Number(el.getAttribute('x')) || 540, Number(el.getAttribute('y')) || 280));
        actor.extra.coverTexts = texts;
        break;
      }
      case 'days': {
        const numEl = q('[data-part="hero-number"]');
        const unitEl = q('[data-part="hero-unit"]');
        actor.extra.heroNumber = numEl ? track(numEl, 240, 336) : null;
        actor.extra.heroUnit = unitEl ? track(unitEl, 420, 336) : null;
        const counter = parseCounter(numEl);
        if (counter) actor.counters.push(counter);
        actor.extra.months = qa('[data-part^="month-"]').map((el, i) => track(el, 540, 639 + i * 42));
        const cal = q('[data-part="calendar"]');
        if (cal) {
          actor.extra.calHeaders = [...cal.children]
            .filter((el) => el.localName === 'text')
            .map((el) => track(el, Number(el.getAttribute('x')) || 540, 591));
          const peakPaths = [...cal.querySelectorAll('path[stroke="#ffce92"]')];
          actor.extra.peakRings = peakPaths.map((el) => {
            const m = (el.getAttribute('d') || '').match(/^M([\d.-]+)\s+([\d.-]+)/);
            const cx = m ? Number(m[1]) + 13 : 540;
            const cy = m ? Number(m[2]) : 840;
            return track(el, cx, cy);
          });
          actor.extra.brightCells = [...cal.querySelectorAll('ellipse[fill="url(#cell5)"],ellipse[fill="url(#cell4)"]')]
            .slice(0, 48)
            .map((el) => track(el, Number(el.getAttribute('cx')) || 540, Number(el.getAttribute('cy')) || 840));
        }
        const footerEls = [
          ...pageTexts.filter((el) => el !== numEl && el !== unitEl),
          ...qa(':scope > circle[cy="1184"]'),
        ];
        actor.extra.footer = footerEls.map((el) => track(el, 540, 1220));
        break;
      }
      case 'usage': {
        const counter = parseCounter(heroEl);
        if (counter) actor.counters.push(counter);
        actor.extra.lines = pageTexts
          .sort((a, b) => (Number(a.getAttribute('y')) || 0) - (Number(b.getAttribute('y')) || 0))
          .map((el) => track(el, 540, Number(el.getAttribute('y')) || 720));
        break;
      }
      case 'models': {
        const shares = qa('[data-part="monthly-share"]').map((el) => {
          const m = (el.getAttribute('transform') || '').match(/translate\(([\d.-]+)\s+([\d.-]+)\)/);
          const cx = m ? Number(m[1]) : 540;
          const cy = m ? Number(m[2]) : 915;
          const monthIdx = Math.max(0, Math.min(11, Math.round((cx - 329) / 59)));
          return { el: track(el, cx, cy), monthIdx };
        });
        const leaders = qa('[data-part="monthly-leader"]').map((el) => {
          const cx = Number(el.getAttribute('cx')) || 540;
          const cy = Number(el.getAttribute('cy')) || 915;
          const monthIdx = Math.max(0, Math.min(11, Math.round((cx - 329) / 59)));
          return { el: track(el, cx, cy), monthIdx };
        });
        const gridPaths = qa(':scope > path[stroke="#afcaf9"], :scope > circle[fill="#36425c"]').map((el) =>
          track(el, 540, 915),
        );
        const headerTexts = pageTexts.filter((el) => Number(el.getAttribute('x')) >= 300);
        const rowTexts = pageTexts.filter((el) => Number(el.getAttribute('x')) < 300);
        actor.extra.grid = gridPaths;
        actor.extra.rowTexts = rowTexts.map((el) => track(el, 160, Number(el.getAttribute('y')) || 915));
        actor.extra.monthHeaders = headerTexts.map((el) => {
          const x = Number(el.getAttribute('x')) || 329;
          const monthIdx = Math.max(0, Math.min(11, Math.round((x - 329) / 59)));
          return { el: track(el, x, Number(el.getAttribute('y')) || 640), monthIdx };
        });
        actor.extra.shares = shares;
        actor.extra.leaders = leaders;
        // Single-month fallback bars if present.
        actor.extra.beams = collectBeams();
        break;
      }
      case 'work':
      case 'direction': {
        const counter = parseCounter(heroEl);
        if (counter && page === 'work') actor.counters.push(counter);
        const beams = collectBeams();
        const rows = beams.map((beam) => {
          const rowTexts = pageTexts
            .filter((el) => Math.abs((Number(el.getAttribute('y')) || 0) - (beam.y - 28)) < 26)
            .map((el) => track(el, 540, beam.y - 28));
          return { ...beam, texts: rowTexts };
        });
        const used = new Set(
          beams.flatMap((b) =>
            pageTexts.filter((el) => Math.abs((Number(el.getAttribute('y')) || 0) - (b.y - 28)) < 26),
          ),
        );
        actor.extra.rows = rows;
        actor.extra.rest = pageTexts.filter((el) => !used.has(el)).map((el) => track(el, 540, 1080));
        break;
      }
      case 'rhythm': {
        const hourTitleEl = q('[data-part="hour-title"]');
        const clockEl = q('[data-part="hour-clock"]');
        const peakHourEl = q('[data-part="peak-hour"]');
        const peakLabelEl = q('[data-part="peak-label"]');
        const weekEl = q('[data-part="week-chart"]');
        actor.extra.hourTitle = hourTitleEl ? track(hourTitleEl, 240, 192) : null;
        actor.extra.peakHour = peakHourEl ? track(peakHourEl, 540, 489) : null;
        actor.extra.peakLabel = peakLabelEl ? track(peakLabelEl, 540, 557) : null;
        actor.extra.wave = clockEl?.dataset.wave || 'theatre';
        if (clockEl && actor.extra.wave === 'theatre') {
          const sectors = [...clockEl.querySelectorAll('[data-hour]')].map((el) => ({
            hour: Number(el.dataset.hour),
            peak: el.hasAttribute('data-peak'),
            el: track(el, 0, 0),
          }));
          sectors.sort((a, b) => a.hour - b.hour);
          actor.extra.sectors = sectors;
        } else if (clockEl) {
          actor.extra.clockWrap = track(clockEl, 540, 598);
        }
        if (weekEl) {
          const gridLines = [...weekEl.querySelectorAll(':scope > path')].map((el) => track(el, 540, 1080));
          const cols = [...weekEl.querySelectorAll('[data-part^="weekday-"]')].map((el) => {
            const idx = Number(el.dataset.part.split('-')[1]) || 0;
            const x = 80 + (920 / 7) * (idx + 0.5);
            const peak = !!el.querySelector('path[stroke="#ffefad"]');
            const glowEl = el.querySelector('ellipse[fill="url(#sun)"],ellipse[fill="url(#ice)"]');
            return {
              idx,
              peak,
              el: track(el, x, 1164),
              glow: glowEl ? track(glowEl, Number(glowEl.getAttribute('cx')) || x, Number(glowEl.getAttribute('cy')) || 1020) : null,
            };
          });
          const weekTexts = [...weekEl.querySelectorAll(':scope > text')].map((el) => {
            const tx = Number(el.getAttribute('x')) || 540;
            const ty = Number(el.getAttribute('y')) || 1100;
            const dayIdx = Math.max(0, Math.min(6, Math.round((tx - 80) / (920 / 7) - 0.5)));
            return { el: track(el, tx, ty), dayIdx };
          });
          actor.extra.weekGrid = gridLines;
          actor.extra.weekdays = cols;
          actor.extra.weekTexts = weekTexts;
        }
        break;
      }
      case 'typing': {
        const counter = parseCounter(heroEl);
        if (counter) actor.counters.push(counter);
        const beams = collectBeams();
        const used = new Set();
        const bins = beams.map((beam) => {
          const near = pageTexts.filter(
            (el) => Math.abs((Number(el.getAttribute('x')) || 0) - beam.x) < 40 && Number(el.getAttribute('y')) > 1000,
          );
          near.forEach((el) => used.add(el));
          return { ...beam, texts: near.map((el) => track(el, beam.x + 100, beam.y)) };
        });
        actor.extra.longest = pageTexts
          .filter((el) => !used.has(el))
          .map((el) => track(el, 540, Number(el.getAttribute('y')) || 939));
        actor.extra.bins = bins;
        break;
      }
      case 'thread': {
        const spanEl = q('[data-part="span"]');
        const orbitEl = q('[data-part="year-orbit"]');
        const intervalEl = q('[data-part="interval"]');
        actor.extra.span = spanEl ? track(spanEl, 240, 336) : null;
        if (spanEl) {
          const bigNum = [...spanEl.querySelectorAll('text')].find((t) => Number(t.getAttribute('font-size')) > 90);
          const counter = parseCounter(bigNum);
          if (counter) actor.counters.push(counter);
        }
        actor.extra.interval = intervalEl ? track(intervalEl, 540, 1151) : null;
        if (orbitEl) {
          const days = Number(orbitEl.dataset.days) || 180;
          const yearDays = Number(orbitEl.dataset.yearDays) || 365;
          const baseRing = orbitEl.querySelector('circle[stroke="#385174"]');
          const arcs = [...orbitEl.querySelectorAll('path[stroke], circle[stroke="#3086ff"], circle[stroke="#48bfff"], circle[stroke="#7ce3ff"]')].map(
            (el) => {
              const len = typeof el.getTotalLength === 'function' ? el.getTotalLength() : 1400;
              return { el, len };
            },
          );
          const glowEl = orbitEl.querySelector('ellipse[fill="url(#cell3)"]');
          const earthEl = orbitEl.querySelector('[data-part="earth"]');
          const gx = glowEl ? Number(glowEl.getAttribute('cx')) : 540;
          const gy = glowEl ? Number(glowEl.getAttribute('cy')) : 402;
          const endAngle = Math.atan2(gx - 540, 726 - gy);
          const sweepRad = (days / yearDays) * Math.PI * 2;
          const glowWrap = glowEl ? track(glowEl, gx, gy) : null;
          const earthWrap = earthEl ? track(earthEl, gx, gy) : null;
          const earthOrbitWrap = earthWrap ? wrapOuter(earthWrap, 540, 726) : null;
          const glowOrbitWrap = glowWrap ? wrapOuter(glowWrap, 540, 726) : null;
          if (earthOrbitWrap) animated.add(earthOrbitWrap);
          if (glowOrbitWrap) animated.add(glowOrbitWrap);
          actor.extra.orbit = {
            baseRing: baseRing ? track(baseRing, 540, 726) : null,
            arcs,
            glowWrap,
            earthWrap,
            earthOrbitWrap,
            glowOrbitWrap,
            sweepDeg: (sweepRad * 180) / Math.PI,
            endAngle,
          };
          actor.resetHooks.push(() => {
            for (const a of arcs) {
              a.el.style.strokeDasharray = '';
              a.el.style.strokeDashoffset = '';
              a.el.style.opacity = '';
            }
          });
        }
        break;
      }
      case 'uses': {
        const icons = qa('[data-task-icon]').map((iconEl) => {
          const m = (iconEl.getAttribute('transform') || '').match(/translate\(([\d.-]+)\s+([\d.-]+)\)/);
          const cx = m ? Number(m[1]) : 119;
          const cy = m ? Number(m[2]) : 807;
          const rings = iconEl.querySelector(':scope > g');
          const glowEl = iconEl.querySelector(':scope > ellipse');
          const nearTexts = pageTexts.filter((t) => {
            const tx = Number(t.getAttribute('x')) || 0;
            const ty = Number(t.getAttribute('y')) || 0;
            return Math.abs(ty - cy) < 62 && tx > cx && tx - cx < 430;
          });
          return {
            icon: track(iconEl, cx, cy),
            rings: rings ? track(rings, 0, 0) : null,
            glow: glowEl ? track(glowEl, 0, 0) : null,
            texts: nearTexts.map((t) => track(t, cx + 180, cy)),
          };
        });
        actor.extra.tasks = icons;
        break;
      }
      case 'phrases': {
        actor.extra.items = qa('[role="listitem"]').map((el) => track(el, 540, 620));
        actor.extra.thanks = pageTexts.map((el) => track(el, 540, Number(el.getAttribute('y')) || 1030));
        break;
      }
      case 'courtesy': {
        const quoteEl = pageTexts.find((el) => Number(el.getAttribute('font-size')) > 95);
        actor.extra.quote = quoteEl ? track(quoteEl, 420, 368) : null;
        const dlg = q('[data-dialogue]');
        if (dlg) {
          const bubbles = [...dlg.querySelectorAll(':scope > g')].map((el, idx) => {
            const m = (el.getAttribute('transform') || '').match(/translate\(([\d.-]+)\s+([\d.-]+)\)/);
            const cx = m ? Number(m[1]) : idx === 0 ? 366 : 719;
            const cy = m ? Number(m[2]) : idx === 0 ? 640 : 857;
            return track(el, cx, cy);
          });
          const stars = [...dlg.querySelectorAll(':scope > path')].map((el) => {
            const m = (el.getAttribute('transform') || '').match(/translate\(([\d.-]+)\s+([\d.-]+)\)/);
            return track(el, m ? Number(m[1]) : 540, m ? Number(m[2]) : 720);
          });
          actor.extra.bubbles = bubbles;
          actor.extra.stars = stars;
        }
        actor.extra.rateTexts = pageTexts
          .filter((el) => el !== quoteEl)
          .map((el) => track(el, Number(el.getAttribute('x')) || 540, Number(el.getAttribute('y')) || 1160));
        break;
      }
      case 'style': {
        const rails = qa('[data-ratio]').map((rail) => {
          const y = Number(rail.dataset.y) || 557;
          const ratio = Number(rail.dataset.ratio) || 0.5;
          const peakX = 101 + ratio * 878;
          const rowTexts = pageTexts
            .filter((el) => Math.abs((Number(el.getAttribute('y')) || 0) - (y - 62)) < 26)
            .map((el) => track(el, 540, y - 62));
          const bars = [...rail.querySelectorAll('path[stroke-linecap="round"]')].map((el) =>
            track(el, 540, y + 9),
          );
          const halo = rail.querySelector('ellipse');
          const needle = rail.querySelector('path[stroke="#fff"]');
          const dot = rail.querySelector('circle[fill="#fff"]');
          const beams = collectBeams(rail);
          return {
            y,
            ratio,
            peakX,
            texts: rowTexts,
            bars,
            halo: halo ? track(halo, peakX, y + 9) : null,
            needle: needle ? track(needle, peakX, y + 9) : null,
            dot: dot ? track(dot, peakX, y + 9) : null,
            beam: beams[0] || null,
          };
        });
        actor.extra.rails = rails;
        break;
      }
      case 'impression': {
        const sorted = [...pageTexts].sort(
          (a, b) => (Number(a.getAttribute('y')) || 0) - (Number(b.getAttribute('y')) || 0),
        );
        const topMeta = sorted.filter((el) => (Number(el.getAttribute('y')) || 0) < 620);
        const kwEls = sorted.filter((el) => (Number(el.getAttribute('y')) || 0) >= 620);
        // Group keywords by baseline y (index number + word share same y).
        const byY = new Map();
        for (const el of kwEls) {
          const y = Math.round(Number(el.getAttribute('y')) || 680);
          if (!byY.has(y)) byY.set(y, []);
          byY.get(y).push(track(el, 320, y));
        }
        actor.extra.meta = topMeta.map((el) => track(el, 320, Number(el.getAttribute('y')) || 520));
        actor.extra.keywords = [...byY.values()];
        break;
      }
      case 'letter': {
        const quoteMark = q('g[aria-hidden="true"]');
        actor.extra.quoteMark = quoteMark ? track(quoteMark, 150, 320) : null;
        const sorted = [...pageTexts].sort(
          (a, b) => (Number(a.getAttribute('y')) || 0) - (Number(b.getAttribute('y')) || 0),
        );
        const sigEl = sorted.find((el) => el.getAttribute('text-anchor') === 'end');
        const bodyEls = sorted.filter((el) => el !== sigEl);
        actor.extra.lines = bodyEls.map((el) => track(el, 540, Number(el.getAttribute('y')) || 440));
        actor.extra.signature = sigEl ? track(sigEl, 900, Number(sigEl.getAttribute('y')) || 700) : null;
        break;
      }
      case 'closing': {
        const lineEl = q('[data-part="closing-line"]');
        const introEl = q('[data-part="closing-intro"]');
        const figEl = q('g[transform*="540 1146"]');
        actor.extra.closingLine = lineEl ? track(lineEl, 540, 354) : null;
        actor.extra.closingIntro = introEl ? track(introEl, 540, 1290) : null;
        actor.extra.figure = figEl ? track(figEl, 540, 1080) : null;
        break;
      }
    }

    return actor;
  }

  function reset(frame) {
    const actor = frame?.cosmos;
    if (!actor) return;
    for (const el of actor.animated) {
      el.style.opacity = '';
      el.style.transform = '';
    }
    for (const c of actor.counters) {
      if (c.el.textContent !== c.raw) c.el.textContent = c.raw;
    }
    for (const fn of actor.resetHooks) fn();
    if (actor.bg) {
      actor.bg.style.transform = '';
      actor.bg.style.transformOrigin = '';
      actor.bg.style.opacity = '';
    }
    frame.host.style.transform = '';
    frame.host.style.transformOrigin = '';
    frame.host.style.opacity = '';
    frame.host.style.backgroundColor = '';
  }

  function enterBeam(beam, p) {
    if (!beam) return;
    if (beam.track) setMotion(beam.track, Math.min(1, p * 1.4));
    if (beam.bar) {
      const sx = mix(0.02, 1, p);
      setMotion(beam.bar, Math.min(1, p * 1.6), `scale(${sx}, 1)`);
    }
    if (beam.tip) {
      const dx = -beam.w * (1 - p);
      setMotion(beam.tip, Math.min(1, p * 1.4), `translate(${dx.toFixed(2)}px, 0px) scale(${mix(0.6, 1, p)})`);
    }
  }

  function pulseBeamTip(beam, wave) {
    if (!beam?.tip) return;
    const s = 1 + 0.08 * wave;
    setMotion(beam.tip, 0.8 + 0.2 * wave, `scale(${s.toFixed(4)})`);
  }

  // Deterministic staged entrance for each Cosmos page. u in [0, 1].
  function paintEnter(frame, u, reduced) {
    const actor = frame?.cosmos;
    if (!actor) return;
    const p = clamp(u);
    if (reduced) {
      const a = easeOut(p);
      for (const el of actor.animated) setMotion(el, a);
      for (const c of actor.counters) paintCounter(c, 1);
      return;
    }

    const step = (start, len, dy = 16, sc = 1) => {
      const k = easeOut(sub(p, start, len));
      const tr =
        (dy ? `translate(0px, ${(dy * (1 - k)).toFixed(2)}px) ` : '') +
        (sc !== 1 ? `scale(${mix(sc, 1, k).toFixed(4)})` : '');
      return [k, tr.trim()];
    };

    // Subtle chrome arrival.
    const chromeA = easeOut(sub(p, 0.02, 0.34));
    for (const el of actor.chrome) setMotion(el, chromeA);

    // Gentle background focal settle (never scale(0), subtle 1.035 -> 1).
    if (actor.bg) {
      const bgK = easeOut(sub(p, 0, 0.65));
      const cfg = PAGES[actor.page] || {};
      actor.bg.style.transformBox = 'view-box';
      actor.bg.style.transformOrigin = cfg.origin || '50% 50%';
      actor.bg.style.transform = `scale(${mix(1.032, 1, bgK).toFixed(4)})`;
    }

    // Standard headline / hero / remark timing (pages can refine below).
    if (actor.headline && actor.page !== 'cover' && actor.page !== 'rhythm' && actor.page !== 'closing') {
      setMotion(actor.headline, ...step(0.06, 0.3, 14));
    }
    if (actor.hero && actor.page !== 'cover') {
      setMotion(actor.hero, ...step(0.14, 0.36, 18, 0.972));
    }
    actor.remarks.forEach((el, i) => {
      setMotion(el, ...step(0.68 + i * 0.1, 0.26, 12));
    });

    const ex = actor.extra;
    switch (actor.page) {
      case 'cover': {
        (ex.coverTexts || []).forEach((el, i) => {
          setMotion(el, ...step(0.12 + i * 0.14, 0.42, i === 0 ? 22 : 14, i === 0 ? 0.965 : 1));
        });
        break;
      }
      case 'days': {
        setMotion(ex.heroNumber, ...step(0.12, 0.34, 18, 0.97));
        setMotion(ex.heroUnit, ...step(0.18, 0.3, 14));
        if (actor.counters[0]) paintCounter(actor.counters[0], easeOut(sub(p, 0.14, 0.48)));
        (ex.calHeaders || []).forEach((el) => setMotion(el, easeOut(sub(p, 0.22, 0.22))));
        (ex.months || []).forEach((el, i) => {
          setMotion(el, ...step(0.24 + i * 0.036, 0.26, 10));
        });
        (ex.peakRings || []).forEach((el) => {
          const k = easeOut(sub(p, 0.62, 0.28));
          setMotion(el, k, `scale(${mix(0.76, 1, k).toFixed(4)})`);
        });
        (ex.footer || []).forEach((el, i) => setMotion(el, ...step(0.66 + Math.min(i, 4) * 0.03, 0.26, 10)));
        break;
      }
      case 'usage': {
        if (actor.counters[0]) paintCounter(actor.counters[0], easeOut(sub(p, 0.16, 0.48)));
        (ex.lines || []).forEach((el, i) => setMotion(el, ...step(0.32 + i * 0.16, 0.34, 14)));
        break;
      }
      case 'models': {
        const gK = easeOut(sub(p, 0.2, 0.28));
        (ex.grid || []).forEach((el) => setMotion(el, gK));
        (ex.rowTexts || []).forEach((el, i) => {
          const k = easeOut(sub(p, 0.2 + i * 0.045, 0.26));
          setMotion(el, k, `translate(${(-12 * (1 - k)).toFixed(2)}px, 0px)`);
        });
        (ex.monthHeaders || []).forEach(({ el, monthIdx }) => {
          setMotion(el, ...step(0.24 + monthIdx * 0.032, 0.2, 8));
        });
        (ex.shares || []).forEach(({ el, monthIdx }) => {
          const k = easeOut(sub(p, 0.28 + monthIdx * 0.034, 0.24));
          setMotion(el, k, `scale(${mix(0.68, 1, k).toFixed(4)})`);
        });
        (ex.leaders || []).forEach(({ el, monthIdx }) => {
          const k = easeOut(sub(p, 0.34 + monthIdx * 0.034, 0.26));
          setMotion(el, k, `scale(${mix(0.8, 1, k).toFixed(4)})`);
        });
        (ex.beams || []).forEach((beam, i) => enterBeam(beam, easeOut(sub(p, 0.32 + i * 0.09, 0.36))));
        break;
      }
      case 'work':
      case 'direction': {
        if (actor.counters[0]) paintCounter(actor.counters[0], easeOut(sub(p, 0.16, 0.46)));
        (ex.rows || []).forEach((row, i) => {
          const start = 0.28 + i * 0.12;
          const tk = easeOut(sub(p, start, 0.28));
          for (const t of row.texts) setMotion(t, tk, `translate(0px, ${(12 * (1 - tk)).toFixed(2)}px)`);
          enterBeam(row, easeOut(sub(p, start + 0.05, 0.36)));
        });
        (ex.rest || []).forEach((el, i) => setMotion(el, ...step(0.45 + i * 0.08, 0.28, 12)));
        break;
      }
      case 'rhythm': {
        setMotion(ex.hourTitle, ...step(0.05, 0.24, 12));
        if (ex.sectors) {
          ex.sectors.forEach(({ el, hour }) => {
            const k = easeOut(sub(p, 0.1 + hour * 0.014, 0.22));
            setMotion(el, k, `scale(${mix(0.92, 1, k).toFixed(4)})`);
          });
        } else if (ex.clockWrap) {
          setMotion(ex.clockWrap, ...step(0.12, 0.38, 16, 0.96));
        }
        setMotion(ex.peakHour, ...step(0.28, 0.32, 14, 0.96));
        setMotion(ex.peakLabel, ...step(0.36, 0.26, 10));
        setMotion(actor.headline, ...step(0.46, 0.24, 12));
        const wgK = easeOut(sub(p, 0.5, 0.2));
        (ex.weekGrid || []).forEach((el) => setMotion(el, wgK));
        (ex.weekdays || []).forEach(({ el, idx }) => {
          const k = easeOut(sub(p, 0.52 + idx * 0.038, 0.28));
          setMotion(el, Math.min(1, k * 1.4), `scale(1, ${mix(0.06, 1, k).toFixed(4)})`);
        });
        (ex.weekTexts || []).forEach(({ el, dayIdx }) => {
          setMotion(el, ...step(0.54 + dayIdx * 0.038, 0.24, 8));
        });
        break;
      }
      case 'typing': {
        if (actor.counters[0]) paintCounter(actor.counters[0], easeOut(sub(p, 0.16, 0.44)));
        (ex.longest || []).forEach((el) => setMotion(el, ...step(0.28, 0.28, 12)));
        (ex.bins || []).forEach((bin, i) => {
          const start = 0.34 + i * 0.085;
          const tk = easeOut(sub(p, start, 0.26));
          for (const t of bin.texts) setMotion(t, tk, `translate(0px, ${(10 * (1 - tk)).toFixed(2)}px)`);
          enterBeam(bin, easeOut(sub(p, start + 0.04, 0.32)));
        });
        break;
      }
      case 'thread': {
        setMotion(ex.span, ...step(0.12, 0.34, 16, 0.97));
        if (actor.counters[0]) paintCounter(actor.counters[0], easeOut(sub(p, 0.14, 0.44)));
        const orb = ex.orbit;
        if (orb) {
          setMotion(orb.baseRing, easeOut(sub(p, 0.16, 0.26)));
          const sweep = easeInOut(sub(p, 0.22, 0.52));
          for (const a of orb.arcs) {
            a.el.style.strokeDasharray = `${a.len}`;
            a.el.style.strokeDashoffset = `${(a.len * (1 - sweep)).toFixed(2)}`;
            a.el.style.opacity = String(Math.min(1, sweep * 2.5));
          }
          // Orbit the Earth particle globe smoothly along the exact year arc to its final date!
          const rot = -orb.sweepDeg * (1 - sweep);
          const globeAlpha = easeOut(sub(p, 0.2, 0.22));
          if (orb.earthOrbitWrap) setMotion(orb.earthOrbitWrap, globeAlpha, `rotate(${rot.toFixed(3)}deg)`);
          if (orb.glowOrbitWrap) setMotion(orb.glowOrbitWrap, globeAlpha * (0.5 + 0.5 * sweep), `rotate(${rot.toFixed(3)}deg)`);
        }
        setMotion(ex.interval, ...step(0.62, 0.28, 12));
        break;
      }
      case 'uses': {
        (ex.tasks || []).forEach((task, i) => {
          const start = 0.24 + i * 0.068;
          const k = easeOut(sub(p, start, 0.3));
          setMotion(task.icon, k, `scale(${mix(0.84, 1, k).toFixed(4)}) rotate(${(-10 * (1 - k)).toFixed(2)}deg)`);
          for (const t of task.texts) {
            const tk = easeOut(sub(p, start + 0.04, 0.28));
            setMotion(t, tk, `translate(${(-10 * (1 - tk)).toFixed(2)}px, 0px)`);
          }
        });
        break;
      }
      case 'phrases': {
        const items = ex.items || [];
        const stepGap = items.length > 10 ? 0.022 : 0.05;
        items.forEach((el, i) => {
          const k = easeOut(sub(p, 0.22 + Math.min(i, 20) * stepGap, 0.24));
          setMotion(el, k, `translate(${(-12 * (1 - k)).toFixed(2)}px, 0px)`);
        });
        (ex.thanks || []).forEach((el) => setMotion(el, ...step(0.7, 0.26, 12)));
        break;
      }
      case 'courtesy': {
        setMotion(ex.quote, ...step(0.14, 0.34, 18, 0.965));
        (ex.bubbles || []).forEach((el, i) => {
          const k = easeOut(sub(p, 0.32 + i * 0.16, 0.32));
          const dx = (i === 0 ? -16 : 16) * (1 - k);
          const dy = 14 * (1 - k);
          setMotion(el, k, `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${mix(0.95, 1, k).toFixed(4)})`);
        });
        (ex.stars || []).forEach((el, i) => {
          const k = easeOut(sub(p, 0.48 + i * 0.04, 0.26));
          setMotion(el, k, `scale(${mix(0.65, 1, k).toFixed(4)})`);
        });
        (ex.rateTexts || []).forEach((el, i) => setMotion(el, ...step(0.68 + i * 0.04, 0.26, 10)));
        break;
      }
      case 'style': {
        (ex.rails || []).forEach((rail, i) => {
          const start = 0.24 + i * 0.11;
          const tk = easeOut(sub(p, start, 0.26));
          for (const t of rail.texts) setMotion(t, tk, `translate(0px, ${(10 * (1 - tk)).toFixed(2)}px)`);
          if (rail.bars.length) {
            const bk = easeOut(sub(p, start + 0.04, 0.32));
            for (const b of rail.bars) setMotion(b, bk, `scale(1, ${mix(0.35, 1, bk).toFixed(4)})`);
            const nk = easeInOut(sub(p, start + 0.08, 0.34));
            const slideX = (540 - rail.peakX) * (1 - nk) * 0.45;
            if (rail.halo) setMotion(rail.halo, nk, `translate(${slideX.toFixed(2)}px, 0px) scale(${mix(0.7, 1, nk).toFixed(4)})`);
            if (rail.needle) setMotion(rail.needle, nk, `translate(${slideX.toFixed(2)}px, 0px)`);
            if (rail.dot) setMotion(rail.dot, nk, `translate(${slideX.toFixed(2)}px, 0px) scale(${mix(0.7, 1, nk).toFixed(4)})`);
          } else if (rail.beam) {
            enterBeam(rail.beam, easeOut(sub(p, start + 0.04, 0.34)));
          }
        });
        break;
      }
      case 'impression': {
        (ex.meta || []).forEach((el, i) => setMotion(el, ...step(0.28 + i * 0.08, 0.26, 10)));
        (ex.keywords || []).forEach((pair, i) => {
          const k = easeOut(sub(p, 0.36 + i * 0.095, 0.28));
          const tr = `translate(${(-16 * (1 - k)).toFixed(2)}px, 0px)`;
          for (const el of pair) setMotion(el, k, tr);
        });
        break;
      }
      case 'letter': {
        setMotion(ex.quoteMark, ...step(0.14, 0.3, 12, 0.94));
        const lines = ex.lines || [];
        lines.forEach((el, i) => {
          const last = i === lines.length - 1;
          const start = 0.2 + i * 0.18 + (last && lines.length > 1 ? 0.06 : 0);
          setMotion(el, ...step(start, 0.34, 15, last ? 0.975 : 1));
        });
        setMotion(ex.signature, ...step(0.74, 0.24, 10));
        break;
      }
      case 'closing': {
        setMotion(ex.figure, ...step(0.08, 0.45, 16, 0.97));
        setMotion(actor.headline, ...step(0.24, 0.42, 20, 0.965));
        setMotion(ex.closingLine, ...step(0.46, 0.36, 14));
        setMotion(ex.closingIntro, ...step(0.68, 0.3, 10));
        break;
      }
    }
  }

  // Subtle, restrained ambient idle motion on the visual centerpiece only.
  // Readable text stays completely still so reading never fatigues the eye.
  function paintIdle(frame, u, t, ms, reduced) {
    const actor = frame?.cosmos;
    if (!actor || reduced) return;
    const p = clamp(u);
    const breath = 0.5 - 0.5 * Math.cos(Math.PI * 2 * p); // smooth 0 -> 1 -> 0
    const sway = Math.sin(Math.PI * 2 * p); // smooth 0 -> 1 -> 0 -> -1 -> 0
    const cfg = PAGES[actor.page] || { drift: 0.024, origin: '50% 50%' };

    // 1. Living observatory depth drift on the optical background.
    if (actor.bg) {
      actor.bg.style.transformBox = 'view-box';
      actor.bg.style.transformOrigin = cfg.origin;
      if (actor.page === 'closing') {
        // Serene continuous push-in toward the light gate.
        const z = 1 + cfg.drift * easeInOut(p);
        actor.bg.style.transform = `scale(${z.toFixed(4)})`;
      } else if (actor.page === 'cover' && !actor.v?.art) {
        // Paper plane gently glides along its ascent axis.
        const z = 1 + cfg.drift * breath;
        actor.bg.style.transform = `translate(${(4 * sway).toFixed(2)}px, ${(-5 * breath).toFixed(2)}px) scale(${z.toFixed(4)})`;
      } else {
        const z = 1 + cfg.drift * breath;
        const dy = (actor.page === 'usage' || actor.page === 'typing' || actor.page === 'letter' ? -3.5 : -2) * sway;
        actor.bg.style.transform = `translate(0px, ${dy.toFixed(2)}px) scale(${z.toFixed(4)})`;
      }
    }

    // 2. Page-specific visual centerpiece idle life.
    const ex = actor.extra;
    switch (actor.page) {
      case 'days': {
        (ex.peakRings || []).forEach((el) => {
          const pulse = 0.5 - 0.5 * Math.cos(Math.PI * 4 * p);
          setMotion(el, 0.78 + 0.22 * pulse, `scale(${(1 + 0.09 * pulse).toFixed(4)})`);
        });
        (ex.brightCells || []).forEach((el, i) => {
          const w = 0.5 + 0.5 * Math.sin(Math.PI * 4 * p + i * 0.55);
          setMotion(el, 0.72 + 0.28 * w);
        });
        break;
      }
      case 'models': {
        (ex.leaders || []).forEach(({ el, monthIdx }) => {
          const w = 0.5 + 0.5 * Math.sin(Math.PI * 4 * p - monthIdx * 0.5);
          setMotion(el, 0.78 + 0.22 * w, `scale(${(1 + 0.065 * w).toFixed(4)})`);
        });
        break;
      }
      case 'work':
      case 'direction': {
        (ex.rows || []).forEach((row, i) => {
          const w = 0.5 + 0.5 * Math.sin(Math.PI * 4 * p - i * 1.1);
          pulseBeamTip(row, w);
        });
        break;
      }
      case 'rhythm': {
        (ex.sectors || []).forEach(({ el, peak }) => {
          if (!peak) return;
          const w = 0.5 + 0.5 * Math.sin(Math.PI * 4 * p);
          setMotion(el, 0.86 + 0.14 * w);
        });
        (ex.weekdays || []).forEach(({ glow, peak }) => {
          if (!glow) return;
          const w = 0.5 + 0.5 * Math.sin(Math.PI * 4 * p);
          setMotion(glow, (peak ? 0.75 : 0.85) + (peak ? 0.25 : 0.15) * w, `scale(${(1 + (peak ? 0.1 : 0.04) * w).toFixed(4)})`);
        });
        break;
      }
      case 'typing': {
        (ex.bins || []).forEach((bin, i) => {
          const w = 0.5 + 0.5 * Math.sin(Math.PI * 4 * p - i * 0.9);
          pulseBeamTip(bin, w);
        });
        break;
      }
      case 'thread': {
        const orb = ex.orbit;
        if (orb?.earthWrap) {
          setMotion(orb.earthWrap, 1, `scale(${(1 + 0.032 * breath).toFixed(4)})`);
        }
        if (orb?.glowWrap) {
          setMotion(orb.glowWrap, 0.78 + 0.22 * breath, `scale(${(1 + 0.09 * breath).toFixed(4)})`);
        }
        break;
      }
      case 'uses': {
        (ex.tasks || []).forEach((task, i) => {
          if (task.rings) {
            const dir = i % 2 ? -1 : 1;
            const deg = dir * (18 + (i % 3) * 6) * p;
            setMotion(task.rings, 1, `rotate(${deg.toFixed(2)}deg)`);
          }
          if (task.glow) {
            const w = 0.5 + 0.5 * Math.sin(Math.PI * 4 * p + i * 0.85);
            setMotion(task.glow, 0.76 + 0.24 * w, `scale(${(1 + 0.07 * w).toFixed(4)})`);
          }
        });
        break;
      }
      case 'courtesy': {
        (ex.bubbles || []).forEach((el, i) => {
          const dy = (i === 0 ? -3.5 : 3.5) * Math.sin(Math.PI * 2 * p + i * 0.9);
          setMotion(el, 1, `translate(0px, ${dy.toFixed(2)}px)`);
        });
        (ex.stars || []).forEach((el, i) => {
          const w = 0.5 + 0.5 * Math.sin(Math.PI * 4 * p + i * 1.15);
          setMotion(el, 0.42 + 0.58 * w, `scale(${(0.84 + 0.28 * w).toFixed(4)})`);
        });
        break;
      }
      case 'style': {
        (ex.rails || []).forEach((rail, i) => {
          const w = 0.5 + 0.5 * Math.sin(Math.PI * 4 * p - i * 0.85);
          if (rail.halo) setMotion(rail.halo, 0.72 + 0.28 * w, `scale(${(0.96 + 0.09 * w).toFixed(4)})`);
          if (rail.dot) setMotion(rail.dot, 0.85 + 0.15 * w, `scale(${(1 + 0.08 * w).toFixed(4)})`);
          if (rail.beam) pulseBeamTip(rail.beam, w);
        });
        break;
      }
      case 'closing': {
        if (ex.figure) {
          setMotion(ex.figure, 1, `scale(${(1 + 0.015 * easeInOut(p)).toFixed(4)})`);
        }
        break;
      }
    }
  }

  // Optical cross-page transitions (compositor-only transform + opacity).
  function paintEdge(kind, a, b, u, reduced) {
    const p = clamp(u);

    if (reduced) {
      if (a) a.host.style.opacity = String(1 - easeOut(p));
      if (b) {
        b.host.style.opacity = String(easeOut(p));
        paintEnter(b, 1, true);
      }
      return;
    }

    // Keep outgoing slide seamlessly anchored at its end-of-idle pose.
    if (a && a.cosmos) paintIdle(a, 1, 0, 1, false);

    if (kind === 'cosmos-open' && b) {
      b.host.style.opacity = String(easeOut(sub(p, 0, 0.42)));
      paintEnter(b, p, false);
      return;
    }

    if (kind === 'cosmos-close' && a) {
      const out = easeInOut(p);
      a.host.style.opacity = String(1 - out);
      a.host.style.transformOrigin = '50% 53%';
      a.host.style.transform = `scale(${mix(1, 1.03, out).toFixed(4)})`;
      return;
    }

    if (kind === 'portal' && a && b && a.bg && b.bg) {
      const [x, y] = portalAnchor(a.cosmos ? { v: a.cosmos.v } : null, a.bg);
      const isGarden = ['bloom', 'bloomFlux', 'porthole'].includes(a.cosmos?.v?.art);
      const zoom = easeDrawer(sub(p, 0, 0.72));
      const maxScale = isGarden ? 9.5 : 13.5;
      a.host.style.transformOrigin = `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`;
      a.host.style.transform = `translate(${((0.5 - x) * zoom * 100).toFixed(3)}%, ${((0.5 - y) * zoom * 100).toFixed(3)}%) scale(${Math.pow(maxScale, zoom).toFixed(4)})`;
      a.host.style.opacity = String(1 - easeOut(sub(p, 0.48, 0.26)));
      // Gently lift cover title out before the camera passes the bezel.
      if (a.cosmos?.extra.coverTexts) {
        const tOut = 1 - easeOut(sub(p, 0.02, 0.24));
        for (const el of a.cosmos.extra.coverTexts) {
          setMotion(el, tOut, `translate(0px, ${(-18 * (1 - tOut)).toFixed(2)}px)`);
        }
      }
      b.host.style.backgroundColor = '#02040a';
      b.host.style.opacity = String(easeOut(sub(p, 0.36, 0.3)));
      const enterU = sub(p, 0.4, 0.6);
      paintEnter(b, enterU, false);
      return;
    }

    if (kind === 'cosmos-glide' && a && b) {
      const out = easeInOut(sub(p, 0, 0.56));
      a.host.style.opacity = String(1 - out);
      a.host.style.transformOrigin = '50% 50%';
      a.host.style.transform = `translate3d(0, ${(-7.5 * out).toFixed(3)}%, 0) scale(${mix(1, 0.972, out).toFixed(4)})`;

      const inHost = easeOut(sub(p, 0.16, 0.48));
      b.host.style.opacity = String(inHost);
      b.host.style.transformOrigin = '50% 50%';
      b.host.style.transform = `translate3d(0, ${(5.5 * (1 - inHost)).toFixed(3)}%, 0)`;
      paintEnter(b, sub(p, 0.24, 0.76), false);
      return;
    }

    if (kind === 'cosmos-iris' && a && b) {
      const out = easeInOut(sub(p, 0, 0.52));
      a.host.style.opacity = String(1 - out);
      a.host.style.transformOrigin = '50% 50%';
      a.host.style.transform = `scale(${mix(1, 0.945, out).toFixed(4)})`;

      const inHost = easeOut(sub(p, 0.18, 0.46));
      b.host.style.opacity = String(inHost);
      b.host.style.transformOrigin = '50% 50%';
      b.host.style.transform = `scale(${mix(1.045, 1, inHost).toFixed(4)})`;
      paintEnter(b, sub(p, 0.26, 0.74), false);
      return;
    }

    if (kind === 'cosmos-veil' && a && b) {
      // Grand poetic bridge from Letter -> Closing.
      const out = easeInOut(sub(p, 0, 0.54));
      a.host.style.opacity = String(1 - out);
      a.host.style.transformOrigin = '50% 60%';
      a.host.style.transform = `translate3d(0, ${(-3 * out).toFixed(3)}%, 0) scale(${mix(1, 1.03, out).toFixed(4)})`;

      const inHost = easeOut(sub(p, 0.3, 0.48));
      b.host.style.opacity = String(inHost);
      b.host.style.transformOrigin = '50% 53%';
      b.host.style.transform = `scale(${mix(1.055, 1, inHost).toFixed(4)})`;
      paintEnter(b, sub(p, 0.36, 0.64), false);
      return;
    }

    // Default: 'cosmos-drift' (serene deep-space depth dissolve).
    if (a) {
      const out = easeInOut(sub(p, 0, 0.56));
      a.host.style.opacity = String(1 - out);
      a.host.style.transformOrigin = '50% 50%';
      a.host.style.transform = `scale(${mix(1, 1.038, out).toFixed(4)})`;
    }
    if (b) {
      const inHost = easeOut(sub(p, 0.18, 0.48));
      b.host.style.opacity = String(inHost);
      b.host.style.transformOrigin = '50% 50%';
      b.host.style.transform = `scale(${mix(0.968, 1, inHost).toFixed(4)})`;
      paintEnter(b, sub(p, 0.24, 0.76), false);
    }
  }

  return {
    EDGE_KINDS,
    PAGES,
    EDGES,
    easeOut,
    easeInOut,
    easeDrawer,
    isCosmos,
    hasPortal,
    portalAnchor,
    enterMs,
    idleMs,
    exitMs,
    edgeSpec,
    inspect,
    reset,
    paintEnter,
    paintIdle,
    paintEdge,
  };
})();
if (typeof module !== 'undefined') module.exports = CosmosMotion;
