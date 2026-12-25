const test = require('node:test');
const assert = require('node:assert/strict');
const Motion = require('../scripts/motion.js');
const press = require('../scripts/proof-motion.js');
const pages = Object.keys(require('../src/report/presets.json'));
const slides = pages.map((page, i) => ({
  theme: 'proof', page, v: { ...Motion.fresh(), id: page, seconds: i + 1 },
}));
const plan = (links = {}) => Motion.timeline(slides, links, -1, 'all', press);

test('proof runs a named entrance for each poster, keeps dwell times and clears the sheet', () => {
  const timeline = plan();
  assert.equal(timeline.clips.length, 33);
  slides.forEach((slide, i) => {
    const [edge, idle] = timeline.clips.slice(i * 2);
    assert.equal(edge.kind, 'press-' + slide.page);
    assert.ok(press.labels[edge.kind]);
    assert.equal(edge.ms, press.enterMs(slide));
    assert.equal(edge.a, slides[i - 1]);
    assert.equal(edge.b, slide);
    assert.equal(idle.ms, slide.v.seconds * 1000);
    assert.equal(Motion.at(timeline, edge.start + edge.ms).clip, idle);
  });
  const end = Motion.at(timeline, timeline.total);
  assert.equal(end.clip.kind, 'press-end');
  assert.equal(end.t, end.clip.ms);
});

test('manual links take precedence, and the press stays off for other templates', () => {
  const [a, b] = slides;
  const link = Motion.binding(a, b, 'dissolve', 725);
  const edge = plan({ [Motion.pair(a, b)]: link }).clips[2];
  assert.equal(edge.kind, 'dissolve');
  assert.equal(edge.ms, 725);
  const other = slides.map((s) => ({ ...s, theme: 'mint' }));
  assert.deepEqual(Motion.timeline(other, {}, -1, 'all', press), Motion.timeline(other, {}));
});
