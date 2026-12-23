const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { spawnSync } = require('node:child_process');
const { collector } = require('../src/inputs/index.cjs');
const { summarize } = require('../src/metrics.cjs');
const { merge, pack, unpack } = require('../src/merge.cjs');
const { estimate, equivalent, sku } = require('../src/value.cjs');
const { options, generate } = require('../src/cli.cjs');
const { story } = require('../src/report/story.cjs');
const { artwork } = require('../src/report/art.cjs');
const { verify } = require('../agent.cjs');
const { features } = require('../src/core.cjs');
const { validateNote } = require('../src/analysis.cjs');
function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'posters-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
test('only matched, reconciled usage is priced, without charging cache or reasoning twice', () => {
  const e = {
    sku: 'gpt-5.4',
    tokens: 1200000,
    parts: { input: 1000000, cached: 800000, output: 200000, reasoning: 70000 },
  };
  assert.equal(sku('openai/gpt-5.4-2026-03-05'), 'gpt-5.4');
  assert.equal(sku('gpt-5.4-secret'), undefined);
  assert.deepEqual(estimate([e, { ...e, sku: undefined }, { ...e, tokens: 1 }, { ...e, parts: undefined }]), {
    usd: 3.7,
    covered: e.tokens,
  });
  assert.equal(estimate([{ ...e, sku: 'gpt-5.4-mini' }]).usd, 1.11);
  assert.equal(
    estimate([
      { sku: 'claude-sonnet-4-6', tokens: 1000000, parts: { input: 1000000, output: 0, created: 1000000 } },
    ]).usd,
    3.75,
  );
  assert.equal(estimate([{ ...e, parts: { ...e.parts, created: 300000 } }]).usd, null);
  assert.deepEqual(equivalent(724620, 'zh'), { book: '红楼梦', copies: 1 });
  assert.deepEqual(equivalent(285404, 'en'), { book: 'Moby-Dick', copies: 1 });
  assert.equal(equivalent(0, 'zh'), undefined);
});
test('leap day, midnight, variants, unknown model, fixed keywords and price coverage survive merging', (t) => {
  const opts = options(['demo', '--year', '2024', '--tz', 'Asia/Shanghai']);
  const c = collector('codex', opts);
  const at = Date.parse('2024-02-29T15:59:00Z');
  for (const [i, model] of ['gpt-5.4', 'gpt-5.4-mini', 'secretAlias'].entries()) {
    const r = { at: at + i * 30000, sid: 'a', key: String(i), model };
    c.user({ ...r, text: '别名 CanaryEgg 分析界面 界面' });
    c.usage({ ...r, tokens: 1000, parts: { input: 500, output: 500 } });
  }
  const data = { stats: { codex: c.stats }, events: c.events };
  const f = path.join(temp(t), 'test.aar');
  fs.writeFileSync(f, pack(data));
  assert.throws(() => pack({ ...data, events: [{ ...c.events[0], sku: 'secretAlias' }] }));
  const s = summarize(merge([...unpack(f), data]), opts);
  assert.deepEqual(s.rhythm.daily, { '2024-02-29': 2, '2024-03-01': 1 });
  assert.deepEqual(s.rhythm.weekdays, [0, 0, 0, 2, 1, 0, 0]);
  assert.equal(s.rhythm.hourly[23], 2);
  assert.equal(s.rhythm.hourly[0], 1);
  assert.equal(s.keywords.find(([id]) => id === 'ui')[1], 3);
  const d = story(s, opts);
  assert.deepEqual(d.rankings, [
    ['GPT-5.4', 1],
    ['GPT-5.4 mini', 1],
  ]);
  assert.equal(d.favorite, false);
  assert.equal(d.billing.coverage, '66.7%');
  assert.equal(d.unknown, 1);
  assert.doesNotMatch(JSON.stringify(d), /CanaryEgg|secretAlias|¥/i);
  const cards = artwork(d).cards;
  assert.equal((cards[1].match(/<circle /g) || []).length, 366 + 6);
  assert.match(cards[3], /并列/);
});
test('dialects, privacy controls and evidence thresholds', () => {
  assert.deepEqual(features('还是不对，用中文回答'), ['retry', 'chinese']);
  assert.deepEqual(features('我要去睡觉了'), ['bedtime']);
  assert.deepEqual(features('继续'), ['more']);
  const { impressions, letters, habitNames } = require('../src/report/voice.cjs');
  for (const id of Object.keys(habitNames)) {
    assert.ok(impressions[id] && letters[id]);
    assert.ok(letters[id].every((lines) => lines.length >= 2));
  }
  assert.throws(() =>
    validateNote({ keywords: ['test', 'test'], impression: 'test', letter: ['a', 'b'], why: 'x' }, true),
  );
  assert.throws(() =>
    validateNote({ keywords: ['test'], impression: 'test', letter: ['a', 'b'], why: 'a@b.com' }, true),
  );
});
test('AI edition uses the approved profile ticket once, replacing only 07 and 08 in a new deck', async (t) => {
  const out = path.join(temp(t), 'sample');
  const opts = options(['demo', '--out', out, '--tz', 'Asia/Shanghai']);
  const local = verify(await generate(opts));
  const original = fs.readFileSync(local.archive);
  assert.deepEqual(fs.readdirSync(path.join(out, 'private')), ['analysis-scope.json']);
  const call = (args, object, ok = true) => {
    const r = spawnSync(process.execPath, [path.resolve(__dirname, '../agent.cjs'), ...args], {
      encoding: 'utf8',
      input: JSON.stringify(object),
    });
    assert.equal(r.status, ok ? 0 : 1, r.stdout + r.stderr);
    return JSON.parse(r.stdout);
  };
  const read = ['--allow-redacted-analysis', local.analysis, '--demo'];
  const { ticket, profile } = call(read);
  assert.equal(profile.coverage.messages, 3842);
  assert.ok(profile.samples.length);
  const note = {
    keywords: ['界面', '推敲', '布局', '配色', '校验'],
    impression: '把草图问到能用',
    letter: ['先把两版摆好。', '差一寸也会被发现。'],
    why: '界面和配色是反复出现的话题。',
  };
  const write = ['--attach-posters', local.analysis, ticket];
  call([...write.slice(0, 2), 'wrong'], note, false);
  call(write, { ...note, impression: '<script>' }, false);
  const ai = verify(call(write, note));
  assert.equal(ai.status, 'attached');
  for (let i = 0; i < 9; i++)
    assert.equal(fs.readFileSync(local.images[i]).equals(fs.readFileSync(ai.images[i])), i !== 6 && i !== 7);
  assert.deepEqual(fs.readFileSync(local.archive), original);
  assert.ok(!fs.readFileSync(ai.gallery, 'utf8').includes(ticket));
  call(write, note, false);
  call(read, undefined, false);
});
test('Cosmos keeps each optical scene paired with its data, including shorter and AI decks', () => {
  const optionsForYear = options(['demo', '--year', '2026', '--tz', 'Asia/Shanghai']);
  const { demo } = require('../src/demo.cjs');
  const d = story(summarize(merge([demo(optionsForYear)]), optionsForYear), optionsForYear);
  const cards = artwork(d).cards;
  for (const [i, card] of cards.entries()) {
    const file = path.resolve(__dirname, '../assets/optics/' + (i + 1) + '.jpg');
    assert.ok(fs.statSync(file).size > 0);
    assert.ok(card.includes('xlink:href="optics:' + (i + 1) + '"'));
    assert.match(card, /PosterMono/);
    assert.match(card, /PosterLight/);
    assert.doesNotMatch(card, /NaN|undefined|font-size="-/);
  }
  assert.match(cards[3], /fill="url\(#band4\)"/);
  assert.match(cards[4], /fill="url\(#peak\)"/);
  assert.deepEqual(artwork(d, [7, 8]).cards, cards.slice(6, 8));
  const usage = artwork({ ...d, onlyUsage: true }).cards;
  assert.deepEqual(
    usage.map((c) => c.match(/optics:(\d)/)[1]),
    ['1', '3', '9'],
  );
  assert.doesNotMatch(artwork({ ...d, theme: 'paper' }).cards.join(''), /optics:/);
});
test('all poster themes use a personal running title and repository footer', () => {
  const opts = options(['demo', '--year', '2026', '--tz', 'Asia/Shanghai']);
  const d = story(summarize(merge([require('../src/demo.cjs').demo(opts)]), opts), opts);
  for (const theme of ['cosmos', 'paper', 'mint']) {
    for (const onlyUsage of [false, true]) {
      const { cards } = artwork({ ...d, theme, onlyUsage, name: 'OLD_FOOTER' });
      cards.forEach((card, index) => {
        assert.equal(card.includes('y="77" text-anchor="middle"'), index > 0 && index < cards.length - 1);
        assert.equal(
          card.includes('我的 Agent 年度报告'),
          (index > 0 && index < cards.length - 1) || (theme === 'cosmos' && index === 0),
        );
        assert.ok(card.includes('>myagentyear2026</text>'));
        assert.equal(card.includes('>' + (index + 1) + ' / ' + cards.length + '</text>'), index !== 0);
        assert.doesNotMatch(card, /OLD_FOOTER|PROLOGUE|EPILOGUE|可见记录/);
      });
    }
  }
});
test('poster copy and sizes use report data and leave out redundant captions', () => {
  const opts = options(['demo', '--year', '2026', '--tz', 'Asia/Shanghai']);
  const summary = summarize(merge([require('../src/demo.cjs').demo(opts)]), opts);
  const d = story(summary, opts);
  const { cards } = artwork(d);
  assert.match(cards[1], /font-size="26"[^>]*>我的 Agent 年度报告/);
  assert.match(cards[2], /折合 API 约 \$209.04/);
  assert.doesNotMatch(
    cards.join(''),
    /按基础单价折算|按我发出的消息数排名|均记录了模型|一天 24 小时|同一条消息也能|高峰时段 ·/,
  );
  assert.match(cards[1], /这一年，你和 Agent 聊了/);
  assert.match(cards[1], /y="537"[^>]*>164<.*y="535"[^>]*>天</s);
  assert.doesNotMatch(cards[8], /<path [^>]*stroke=/);
  assert.match(cards[3], /你最爱的模型/);
  assert.match(cards[4], /你最爱在哪天找 Agent \?/);
  assert.match(cards[4], /x="80"[^>]+>每日发送消息数/);
  assert.match(cards[4], /font-size="48"[^>]*>每日高峰时段 08:00–09:00/);
  assert.match(cards[5], /font-size="92"[^>]*>你已熟练掌握 4 \/ 10 种/);
  assert.equal(d.dialects.length, 10);
  assert.match(cards[5], /optics:6.*role="list"/s);
  assert.doesNotMatch(cards[5], /listShade/);
  assert.match(cards[6], /你的 Agent 这样评价你：/);
  assert.equal((cards[5].match(/>0 条</g) || []).length, 6);
  for (const [label] of d.dialects) assert.ok(cards[5].includes('>' + label + '</text>'));
  assert.match(cards[6], /年度关键词  TOP 5/);
  assert.match(cards[6], /font-size="22"[^>]*>按关键词出现的消息数排序/);
  assert.match(cards[7], /写给下一任 Agent.*（来自上一任）/s);
  assert.match(cards[7], /y="251"[^>]*>（来自上一任）/);
  assert.deepEqual(d.letter, ['用户说好只改最后一次？', '先别信他。']);
  assert.match(cards[8], /明年，接着聊<.*下个想法见<.*2026 年 2 月 15 日，是这份记录的起点</s);
  assert.match(story({ ...summary, year: 2024, first: '2024-02-29' }, opts).lastIntro, /2024 年 2 月 29 日/);
  const late = artwork({ ...d, hourly: Array.from({ length: 24 }, (_, i) => +(i === 23)) }).cards[4];
  assert.match(late, /每日高峰时段 23:00–00:00/);
});
test('Cosmos waveform puts all 24 hours on their ticks and closes at midnight', () => {
  const { sky } = require('../src/report/light.cjs');
  const hourly = Array.from({ length: 24 }, (_, i) => i);
  hourly[0] = 12;
  const svg = sky(5, { hourly });
  const arcs = [...svg.matchAll(/<path d="([^"]+)" stroke="url\(#phase\d\)" stroke-width="2.4"/g)];
  assert.equal(arcs.length, 8);
  for (const [j, arc] of arcs.entries()) {
    const points = arc[1].slice(1).split('L');
    for (let k = 0; k <= 3; k++) {
      const h = (3 * j + k) % 24;
      const [x, y] = points[k * 12].split(' ').map(Number);
      const r = 149 + (90 * hourly[h]) / 23;
      assert.ok(Math.abs(x - r * Math.sin((h * Math.PI) / 12)) < 0.01);
      assert.ok(Math.abs(y + r * Math.cos((h * Math.PI) / 12)) < 0.01);
    }
  }
  assert.match(svg, /rotate\(345\)"><path d="M0 14V-76"/);
  hourly[0] = 23;
  const tied = sky(5, { hourly });
  assert.doesNotMatch(tied, /M0 14V-76/);
  assert.equal((tied.match(/M0 -144v25/g) || []).length, 2);
  assert.doesNotMatch(
    sky(5, { hourly: hourly.fill(0) }),
    /NaN|Infinity|M0 -144v25|M0 14V-76|stroke="url\(#phase/,
  );
});
test('Token totals fit the same centered line from one digit to the largest safe integer', () => {
  const opts = options(['demo']);
  const d = story(summarize(merge([require('../src/demo.cjs').demo(opts)]), opts), opts);
  let previous = 148;
  for (const count of [1, 73227683, 100000000, 1000000000, 1000000000000, Number.MAX_SAFE_INTEGER]) {
    const tokens = count.toLocaleString('en-US');
    const svg = artwork({ ...d, billing: { ...d.billing, tokens } }).cards[2];
    const line = svg.match(
      /<text x="540" y="414" text-anchor="middle"[^>]*font-size="([^"]+)"[^>]*>([^<]+)<\/text>/,
    );
    assert.equal(line[2], tokens);
    const size = Number(line[1]);
    assert.ok(count < 1e8 ? size === 148 : size < previous);
    assert.ok([...tokens].reduce((width, c) => width + size * (c === ',' ? 0.33 : 0.68), 0) <= 920.001);
    previous = size;
  }
});
test('poster 6 matches both languages once per prompt per message and only packs approved IDs', (t) => {
  const { classify } = require('../src/language.cjs');
  const { prompts } = require('../src/prompts.cjs');
  for (const [id, [zh, en]] of Object.entries(prompts)) {
    for (const example of [zh, en]) assert.deepEqual(classify(example).prompts, [id], example);
  }
  assert.deepEqual(classify('继续，还有呢？不要用中文回答。\x60还是报错\x60').prompts, []);
  const opts = options(['demo', '--year', '2026']);
  const c = collector('codex', opts);
  c.user({ at: Date.UTC(2026, 5), sid: 'sample', key: '1', text: '用中文回答，还是报错。还是报错！' });
  const data = { stats: { codex: c.stats }, events: c.events };
  const f = path.join(temp(t), 'prompts.aar');
  fs.writeFileSync(f, pack(data));
  const old = unpack(f)[0];
  delete old.events[0].words.prompts;
  for (const parts of [
    [old, ...unpack(f)],
    [...unpack(f), old],
  ]) {
    const s = summarize(merge(parts), opts);
    assert.deepEqual(
      s.language.prompts.filter(([, n]) => n),
      [
        ['replyZh', 1],
        ['error', 1],
      ],
    );
  }
  c.events[0].words.prompts.push('arbitrary');
  assert.throws(() => pack(data));
});
