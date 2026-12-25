const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../scripts/motion.js');
const slide = (page) => ({ theme: 'cosmos', page, v: M.preferred(M.normalize()) });
test('legacy selection becomes a stable default and pins survive deletion', () => {
  const b = M.normalize({ index: 1, pins: [0, 1], variants: [M.fresh(), M.fresh()] });
  const v = M.preferred(b);
  assert.equal(v, b.variants[1]);
  b.index = 0;
  assert.equal(M.preferred(M.normalize(b)), v);
  assert.equal(M.remove(b, {}, v.id), false);
  M.duplicate(b, v);
  const copy = b.variants[b.index];
  assert.notEqual(copy.id, v.id);
  assert.notEqual(copy.layers, v.layers);
  const links = { a: { from: b.variants[0].id, to: v.id }, b: { from: v.id, to: copy.id } };
  assert.ok(M.remove(b, links, b.variants[0].id));
  assert.equal(M.preferred(b), v);
  assert.deepEqual(b.pins, [0]);
  assert.deepEqual(Object.keys(links), ['b']);
});
test('the portal belongs to one ordered pair with compatible artwork and background anchors', () => {
  const a = slide('cover'),
    b = slide('days');
  a.v.art = 'loft';
  const link = M.binding(a, b, 'portal', 1800);
  a.v.name = '晨光';
  a.v.color = 3;
  assert.ok(M.compatible(a, b, link));
  assert.ok(!M.compatible(b, a, link));
  assert.ok(!M.compatible(a, slide('days'), link));
  b.v.layers['0--background-1'] = { x: 30, y: 0, scale: 100 };
  assert.ok(!M.compatible(a, b, link));
  b.v.layers = {};
  a.v.art = 'shore';
  assert.ok(!M.compatible(a, b, link));
  a.v.art = 'loft';
  b.v.background = 'image';
  assert.ok(!M.compatible(a, b, link));
  delete b.v.background;
  assert.ok(M.compatible(a, b, link));
});
test('single and deck share one boundary, with seekable idle and no double-counted edges', () => {
  const a = slide('cover'),
    b = slide('days'),
    c = slide('usage');
  const slides = [a, b, c];
  const links = { [M.pair(a, b)]: M.binding(a, b, 'push', 1300) };
  b.v.exitMs = 1200;
  c.v.duration = 900;
  c.v.delay = 500;
  const deck = M.timeline(slides, links);
  assert.deepEqual(
    deck.clips.map((x) => x.ms),
    [440, 5000, 1300, 5000, 1400, 5000],
  );
  assert.equal(M.at(deck, 5440).clip.kind, 'push');
  assert.equal(M.at(deck, deck.total).t, 5000);
  assert.equal(M.at(deck, 5440 + 650).t, 650);
  assert.equal(M.timeline(slides, links, 0, 'exit').total, 1300);
  assert.equal(M.timeline(slides, links, 1, 'enter').total, 1300);
  assert.equal(M.timeline(slides, links, 1, 'idle').total, 5000);
  assert.equal(M.timeline(slides, links, 1).total, 7700);
  assert.equal(M.timeline(slides, links, 2, 'exit').total, 0);
  b.v.id = crypto.randomUUID();
  assert.equal(M.timeline(slides, links, 1, 'enter').total, 440);
});
test('Cosmos choreography plans all 16 pages with tailored pacing, portal covers and explicit link priority', () => {
  const CM = require('../scripts/cosmos-motion.js');
  const pages = [
    'cover', 'days', 'usage', 'models', 'work', 'rhythm', 'typing', 'thread',
    'uses', 'direction', 'phrases', 'courtesy', 'style', 'impression', 'letter', 'closing',
  ];
  const slides = pages.map((page) => ({ theme: 'cosmos', page, v: M.preferred(M.normalize()) }));
  slides[0].v.art = 'bloomFlux';
  assert.ok(M.portal(slides[0], slides[1]));
  assert.ok(CM.hasPortal(slides[0], slides[1]));
  assert.deepEqual(CM.portalAnchor(slides[0]), [0.5, 872 / 1680]);
  assert.deepEqual(CM.portalAnchor({v:{art:'bloomFlux', color:5}}), [0.5, 992 / 1680]);
  assert.equal(require('../scripts/cosmos-fx.js').H, 1680);
  // Explicit seconds override is respected while default 5s uses curated reading time.
  slides[2].v.seconds = 8;
  const links = { [M.pair(slides[2], slides[3])]: M.binding(slides[2], slides[3], 'cosmos-iris', 1400) };
  assert.ok(M.compatible(slides[2], slides[3], links[M.pair(slides[2], slides[3])]));
  const deck = M.timeline(slides, links, -1, 'all', CM);
  assert.equal(deck.clips[0].kind, 'cosmos-open');
  assert.equal(deck.clips[2].kind, 'portal');
  assert.equal(deck.clips[2].ms, 1950);
  const morphEdge = deck.clips.find((c) => c.a?.page === 'days' && c.b?.page === 'usage');
  assert.equal(morphEdge.kind, 'cosmos-morph');
  const usageIdle = deck.clips.find((c) => c.phase === 'idle' && c.a.page === 'usage');
  assert.equal(usageIdle.ms, 8000);
  const customEdge = deck.clips.find((c) => c.a?.page === 'usage' && c.b?.page === 'models');
  assert.equal(customEdge.kind, 'cosmos-iris');
  assert.equal(customEdge.ms, 1400);
  const finaleEdge = deck.clips.find((c) => c.a?.page === 'letter' && c.b?.page === 'closing');
  assert.equal(finaleEdge.kind, 'cosmos-veil');
  assert.equal(deck.clips.at(-1).kind, 'cosmos-close');
  // CosmosFX shape sampler covers all 16 pages cleanly with finite coordinates.
  const FX = require('../scripts/cosmos-fx.js');
  for (const page of pages) {
    const pt = FX.sampleShape(page, {}, 12, 100);
    assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y) && pt.color, page);
  }
  // Cubic-bezier endpoints and monotonicity checks.
  for (const fn of [CM.easeOut, CM.easeInOut, CM.easeDrawer]) {
    assert.equal(fn(0), 0);
    assert.equal(fn(1), 1);
    assert.ok(fn(0.25) < fn(0.5) && fn(0.5) < fn(0.75));
  }
});

test('Cosmos defers bottom remarks by 500 ms without retiming page content or line spacing', () => {
  const { paintReveal } = require('../scripts/cosmos-motion.js');
  const element = () => ({ style: {} });
  for (const [page, oldStart] of Object.entries({
    usage: 3400, models: 3650, work: 3550, direction: 3550, rhythm: 4150,
    typing: 3700, thread: 3800, uses: 3550,
  })) {
    const remarks = page === 'thread' ? [element(), element()] : [element()];
    const frame = { cosmos: { page, chrome: [], counters: [], remarks, extra: {} } };
    remarks.forEach((el, i) => {
      const start = oldStart + 500 + 520 * i;
      paintReveal(frame, start, false);
      assert.equal(+el.style.opacity, 0, page);
      paintReveal(frame, start + 1, false);
      assert.ok(+el.style.opacity > 0, page);
      paintReveal(frame, start + 840, false);
      assert.equal(+el.style.opacity, 1, page);
    });
  }
  const [legend, summary, rate] = [element(), element(), element()];
  const frame = { cosmos: { page: 'days', chrome: [], counters: [], remarks: [],
    extra: { footer: [legend, summary], summary } } };
  paintReveal(frame, 3950, false);
  assert.ok(+legend.style.opacity > 0);
  assert.equal(+summary.style.opacity, 0);
  paintReveal(frame, 3951, false);
  assert.ok(+summary.style.opacity > 0);
  frame.cosmos.page = 'courtesy';
  frame.cosmos.extra = { rateTexts: [rate] };
  paintReveal(frame, 4120, false);
  assert.equal(+rate.style.opacity, 0);
  paintReveal(frame, 4121, false);
  assert.ok(+rate.style.opacity > 0);
});
