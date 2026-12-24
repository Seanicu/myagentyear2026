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
  assert.equal((await fetch(origin + "/?theme=proof")).status, 200);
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
