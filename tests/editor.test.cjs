const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { once } = require('node:events');
const { editor, validate } = require('../scripts/editor.cjs');
const { preview } = require('../scripts/editor-preview.cjs');
const { catalog } = require('../src/report/presets.cjs');
const { tasks, directions } = require('../src/signals.cjs');

test('editable dictionaries cover the signal IDs and leave the paper defaults alone', () => {
  const data = structuredClone(catalog());
  for (const [dict, ref] of [
    [data.uses.tasks, tasks],
    [data.direction.labels, directions],
    [data.direction.reminders, directions],
    [data.impression.keywords, require('../src/keywords.cjs').concepts],
    [data.phrases.prompts, require('../src/prompts.cjs').prompts],
    [data.work.tools, require('../src/tools.cjs').tools],
  ]) {
    assert.deepEqual(Object.keys(dict).sort(), Object.keys(ref).sort());
  }
  data.direction.reminders.plan[0] = 'other';
  assert.notEqual(catalog('paper', data).direction.reminders.plan[0], 'other');
  assert.deepEqual(catalog('paper').style.poles.return[0], ['另开一聊', '旧聊续杯']);
});

test('each editable value can be previewed in a poster or its summary, including rare branches', () => {
  const presets = structuredClone(catalog());
  for (const [page, groups] of Object.entries(presets))
    for (const [group, items] of Object.entries(groups))
      for (const [key, pair] of Object.entries(items))
        for (const [i, lang] of ['zh', 'en'].entries()) {
          if (page === 'courtesy' && key === 'prefix' && i) continue;
          const original = pair[i];
          for (const [index, value] of [original].flat().entries()) {
            if (Array.isArray(original)) pair[i][index] = 'CHECK' + value;
            else pair[i] = 'CHECK' + value;
            const shown = ['cosmos', 'proof', 'mint'].some((theme) => {
              const { svg, note } = preview({ theme, lang, page, presets, field: [group, key, index] });
              assert.doesNotMatch(svg, /undefined|NaN/);
              return svg.includes('CHECK') || note.includes('CHECK');
            });
            assert.ok(shown, [page, group, key, lang, index].join('.'));
            if (Array.isArray(original)) pair[i][index] = value;
            else pair[i] = value;
          }
        }
});

test('local editor checks version, origin, shape and placeholders before saving', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aar-editor-'));
  const target = path.join(dir, 'presets.json');
  fs.writeFileSync(target, JSON.stringify(catalog()));
  const server = editor(target).listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  assert.equal((await fetch(origin + '/?theme=proof')).status, 200);
  const html = await (await fetch(origin + '/')).text();
  assert.match(html, /id="openPlayer"/);
  assert.equal((await fetch(origin + '/player?theme=cosmos')).status, 200);
  const data = await (await fetch(origin + '/data')).json();
  const save = (from = origin) =>
    fetch(origin + '/save', {
      method: 'POST',
      headers: { origin: from, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  assert.equal((await save('https://example.org')).status, 403);
  assert.equal((await fetch(origin + '/src/report/presets.json')).status, 404);
  assert.throws(() => validate({ ...data.presets, unknown: true }));
  const before = data.presets.days.text.summary[0];
  data.presets.days.text.summary[0] = 'broken';
  assert.equal((await save()).status, 400);
  data.presets.days.text.summary[0] = before;
  data.presets.impression.scenes['code>learn'][0] = '<新印象>';
  assert.equal((await save()).status, 200);
  assert.equal((await save()).status, 409);
  assert.deepEqual(JSON.parse(fs.readFileSync(target)), data.presets);
  for (const theme of ['cosmos', 'proof', 'mint']) {
    const { svg } = preview({
      ...data,
      theme,
      lang: 'zh',
      page: 'impression',
      field: ['scenes', 'code>learn'],
    });
    assert.match(svg, /&lt;新印象&gt;/);
  }
});

test('70s proof previews all cards and updates both scale labels without changing Cosmos', () => {
  const presets = structuredClone(catalog());
  for (const lang of ['zh', 'en']) {
    for (const page of Object.keys(presets)) {
      const { svg } = preview({ theme: 'proof', presets, lang, page });
      assert.match(svg, /data-theme="proof"/);
      assert.doesNotMatch(svg, /undefined|NaN|optics:/);
    }
    for (const key of ['proofMessages', 'proofThanks']) {
      presets.courtesy.text[key][+(lang === 'en')] = key + ' <{count}>';
      const args = { presets, lang, page: 'courtesy', field: ['text', key, 0] };
      assert.match(preview({ ...args, theme: 'proof' }).svg, new RegExp(key + ' &lt;[0-9,]+&gt;'));
      assert.ok(!preview({ ...args, theme: 'cosmos' }).svg.includes(key));
    }
  }
});

test('studio exposes editable SVG layers for all 48 template pages and serves only named editor assets', async (t) => {
  const server = editor().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  for (const file of ['studio.css', 'studio.js', 'motion.js', 'cosmos-motion.js', 'cosmos-fx.js', 'proof-motion.js', 'player.js', 'video.js', 'changes.js', 'scenes.js']) {
    const response = await fetch(origin + '/' + file);
    assert.equal(response.status, 200);
    if (file.endsWith('.js')) {
      const source = await response.text();
      assert.doesNotThrow(() => new (require('node:vm').Script)(source));
    }
  }
  assert.equal((await fetch(origin + '/covers/unknown.jpg')).status, 404);
  for (const theme of ['mint', 'proof', 'cosmos']) {
    for (const page of Object.keys(catalog())) {
      const { svg } = preview({ theme, page, lang: 'zh', presets: catalog() });
      assert.match(svg, /<text\b/);
      if (theme === 'cosmos') assert.match(svg, /\/optics\/\d+\.jpg/);
    }
  }
});

test('studio journals isolate workspaces, retain deltas and acknowledge only reviewed fields', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
  const server = editor(undefined, dir).listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const post = (input, from = origin) =>
    fetch(origin + '/journal', {
      method: 'POST',
      headers: { origin: from, 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  const id = crypto.randomUUID(),
    variant = crypto.randomUUID();
  assert.equal((await post({ id }, 'http://example.com')).status, 403);
  assert.equal((await post({ id: '../test' })).status, 400);
  const changes = [
    { field: '0--part:hero-number.y', from: 0, to: -24 },
    { field: '0--part:hero-number.scale', from: 100, to: 120 },
  ];
  const records = { [variant]: { template: 'cosmos', page: 'days', changes } };
  assert.deepEqual(await (await post({ id, revision: 0, records })).json(), { revision: 1 });
  assert.equal((await post({ id, revision: 0, records: {} })).status, 409);
  assert.equal((await (await post({ id: crypto.randomUUID() })).json()).revision, 0);
  const { accept } = require('../scripts/studio-store.cjs');
  assert.throws(() => accept(dir, id, 0, variant, [changes[0].field]));
  assert.throws(() => accept(dir, id, 1, variant, ['bad']));
  accept(dir, id, 1, variant, [changes[0].field]);
  const result = await (await post({ id })).json();
  assert.deepEqual(result.receipts[0].changes, [changes[0]]);
  assert.equal((await post({ id, revision: 1, records: {} })).status, 200);
  const load = (file) => JSON.parse(fs.readFileSync(path.join(dir, id, file), 'utf8'));
  assert.deepEqual(load('revision-000001.json').changed, records);
  assert.equal(load('revision-000002.json').changed[variant], null);
  assert.deepEqual(load('current.json').records, {});
});
test('Cosmos exposes semantic anchors in both languages for layout review', () => {
  for (const lang of ['zh', 'en']) {
    for (const [page, parts] of Object.entries({
      days: ['headline', 'hero-number', 'hero-unit', 'calendar'],
      rhythm: ['headline', 'hour-title', 'week-chart', 'hour-clock', 'peak-hour', 'peak-label'],
    })) {
      const { svg } = preview({ theme: 'cosmos', lang, page, presets: catalog() });
      for (const part of parts) assert.equal(svg.split('data-part="' + part + '"').length, 2);
    }
  }
});
