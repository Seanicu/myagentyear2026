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
  assert.equal(s.estimate.covered, 2000);
  assert.ok(!('coverage' in d.billing));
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
test('AI edition uses the approved profile ticket once, replacing only the impression and letter in a new deck', async (t) => {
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
  assert.equal(ai.posters, 16);
  for (let i = 0; i < 16; i++)
    assert.equal(
      fs.readFileSync(local.images[i]).equals(fs.readFileSync(ai.images[i])),
      i !== 13 && i !== 14,
    );
  assert.deepEqual(fs.readFileSync(local.archive), original);
  assert.ok(!fs.readFileSync(ai.gallery, 'utf8').includes(ticket));
  for (const deck of [local, ai]) {
    const html = fs.readFileSync(deck.player, 'utf8');
    assert.match(html, /const movie = {"ids":.*?"theme":"cosmos"/);
    assert.match(html, /const CosmosFX/);
    assert.match(html, /id="downloadVideo">下载视频/);
    assert.match(html, /"videoFonts":\["@font-face/);
    assert.match(html, /new VideoEncoder/);
    assert.match(html, /window.liveScene=function/);
    assert.match(html, /renderer.setTime =/);
    assert.match(html, /"scenes":\[1,2,3,4,10,5,11,12,13,14,6,15,16,7,8,9\]/);
    assert.doesNotMatch(html, /<script src=|href="optics:|analysis-scope/);
    assert.ok(!html.includes(ticket) && !html.includes(note.why));
    assert.equal(html.includes(note.impression), deck === ai);
  }
  call(write, note, false);
  call(read, undefined, false);
});
test('Cosmos keeps each optical scene paired with its data, including shorter and AI decks', () => {
  const optionsForYear = options(['demo', '--year', '2026', '--tz', 'Asia/Shanghai']);
  const { demo } = require('../src/demo.cjs');
  const d = story(summarize(merge([demo(optionsForYear)]), optionsForYear), optionsForYear);
  const cards = artwork(d).cards;
  const scenes = [1, 2, 3, 4, 10, 5, 11, 12, 13, 14, 6, 15, 16, 7, 8, 9];
  const { background } = require('../src/report/deck.cjs');
  assert.deepEqual(scenes.map(background), [
    'bloomFluxDawn', 'particleDawn', 3, 4, 10, 'clearTheatre', 11, 12,
    'galaxy', 14, 6, 'relay', 'polarity', 'likeness', 8, 9,
  ]);
  assert.match(cards[0], /data-part="subtitle"/);
  assert.doesNotMatch(cards[5], /data-particles/);
  assert.match(cards[8], /stroke-dasharray="68 8 12 18 3 53"/);
  assert.match(cards[11], /translate\(338 640\)/);
  assert.match(cards[12], /stroke="#4d77ff"/);
  assert.equal(cards.length, scenes.length);
  for (const [i, card] of cards.entries()) {
    const file = path.resolve(__dirname, '../assets/optics/' + background(scenes[i]) + '.jpg');
    assert.ok(fs.statSync(file).size > 0);
    assert.ok(card.includes('xlink:href="optics:' + scenes[i] + '"'));
    assert.match(card, /PosterMono/);
    assert.match(card, /PosterLight/);
    assert.doesNotMatch(card, /NaN|undefined|font-size="-/);
  }
  assert.doesNotMatch(cards[3], /接过了|排第一的都是/);
  const columns = [...cards[5].matchAll(/data-part="weekday-(\d)" data-height="([\d.]+)">([\s\S]*?)<\/g>/g)];
  const maximum = Math.max(...d.weekdays);
  assert.equal(columns.length, 7);
  for (const [, day, height, lights] of columns) {
    assert.equal(+height, (d.weekdays[day] / maximum) * 174);
    assert.equal(lights.includes('stroke="#ffefad"'), d.weekdays[day] === maximum);
  }
  const earth = cards[7].split('data-part="earth"')[1].split('</g>')[0];
  assert.match(earth, /stroke="#168aff"/);
  assert.match(earth, /stroke="#40ec87"/);
  assert.doesNotMatch(earth, /<circle|<image/);
  assert.deepEqual(artwork(d, ['impression', 'letter']).cards, cards.slice(13, 15));
  const usage = artwork({
    ...d,
    plan: d.plan.filter((p) => ['cover', 'usage', 'closing'].includes(p.id)),
  }).cards;
  assert.deepEqual(
    usage.map((c) => c.match(/optics:(\d)/)[1]),
    ['1', '3', '9'],
  );
  assert.doesNotMatch(artwork({ ...d, theme: 'paper' }).cards.join(''), /optics:/);
});
test('all poster themes use a personal running title and repository footer', () => {
  const opts = options(['demo', '--year', '2026', '--tz', 'Asia/Shanghai']);
  const d = story(summarize(merge([require('../src/demo.cjs').demo(opts)]), opts), opts);
  for (const theme of ['cosmos', 'paper', 'mint', 'proof']) {
    for (const onlyUsage of [false, true]) {
      const { cards } = artwork({
        ...d,
        theme,
        plan: onlyUsage ? d.plan.filter((p) => ['cover', 'usage', 'closing'].includes(p.id)) : d.plan,
        name: 'OLD_FOOTER',
      });
      cards.forEach((card, index) => {
        const height = theme === 'cosmos' ? 1680 : 1440;
        assert.ok(card.includes(`viewBox="0 0 1080 ${height}"`));
        assert.equal(card.includes(`y="${theme === 'cosmos' ? 94 : 77}" text-anchor="middle"`), index > 0 && index < cards.length - 1);
        if (theme === 'cosmos' && !index) assert.match(card, /<image width="1080" height="1680"/);
        assert.equal(
          card.includes('我的 Agent 年度报告'),
          (index > 0 && index < cards.length - 1) || ((theme === 'cosmos' || theme === 'proof') && index === 0),
        );
        assert.ok(card.includes('>myagentyear2026</text>'));
        assert.equal(card.includes('>' + (index + 1) + ' / ' + cards.length + '</text>'), index !== 0 && (theme === 'paper' || index < cards.length - 1));
        assert.doesNotMatch(card, /OLD_FOOTER|PROLOGUE|EPILOGUE|可见记录/);
      });
    }
  }
});
test('the model matrix leaves empty months blank and marks only confirmed leaders', () => {
  const { spectrum } = require('../src/report/spectrum.cjs');
  const months = [
    { month: 1, total: 16, values: [16], leader: 'a' },
    { month: 2, total: 0, values: [0] },
    { month: 3, total: 4, values: [1], other: 3 },
    { month: 4, total: 24, values: [0], other: 24, leader: 'b' },
  ];
  const svg = spectrum(
    { months, legend: ['a'], changes: [] },
    [['a', 0], ['Other', 4]],
    ['#abcdef', null, null, null, '#f85db3'],
    (x, y, name) => '[' + name + ']',
    () => '',
  );
  assert.match(svg, /\[02\]/);
  const shares = [...svg.matchAll(/data-part="monthly-share" data-radius="([\d.]+)" transform="translate\((\d+) [^"]+"[^>]*><path fill="([^"]+)"/g)];
  assert.deepEqual(shares.map(([,r,x,c])=>[+x,+r,c]), [
    [329, 24, '#abcdef'],
    [447, 12, '#abcdef'],
    [447, 20.78, '#f85db3'],
    [506, 24, '#f85db3'],
  ]);
  assert.doesNotMatch(svg, /radialGradient|url\(#(?:planet|aura)/);
  assert.equal((svg.match(/data-part="monthly-leader"/g) || []).length, 2);
  assert.doesNotMatch(svg, /NaN|Infinity|undefined/);
});

test('poster copy and sizes use report data and leave out redundant captions', () => {
  const opts = options(['demo', '--year', '2026', '--tz', 'Asia/Shanghai']);
  const summary = summarize(merge([require('../src/demo.cjs').demo(opts)]), opts);
  const d = story(summary, opts);
  const { cards, titles } = artwork(d);
  assert.equal(titles[3], '最爱模型');
  assert.match(cards[1], /font-size="26"[^>]*>我的 Agent 年度报告/);
  assert.match(cards[2], /折合 API \$207.03/);
  assert.doesNotMatch(
    cards.join(''),
    /按基础单价折算|按我发出的消息数排名|均记录了模型|一天 24 小时|同一条消息也能|高峰时段 ·/,
  );
  assert.match(cards[1], /这一年，你和 Agent 聊了/);
  assert.match(cards[1], /y="276"[^>]*>164<.*y="276"[^>]*>天</s);
  assert.doesNotMatch(cards[15], /<path [^>]*stroke=/);
  assert.match(cards[1], /最忙的一天 04\.29\s+·\s+66 条消息/);
  assert.match(cards[1], /你一共发了 3,842 条消息</);
  assert.match(cards[3], /今年，你最爱的模型是：/);
  assert.match(cards[3], /data-part="monthly-share"/);
  assert.match(cards[3], />Claude<.*>Sonnet 4\.6</s);
  assert.doesNotMatch(cards[3], /clipPath id="stream/);
  assert.match(cards[4], /这一年，你的 Agent 动手进行了/);
  assert.match(cards[7], /时间跨度最长的一场对话/);
  assert.match(cards[8], /这一年，你最常吩咐 Agent.*做这 6 种事/s);
  assert.doesNotMatch(cards[1], /最长连/);
  assert.match(cards[2], /73,227,683.*折合 API.*红楼梦.*“天才就是 1% 的灵感加上 99% 的 tokens”/s);
  assert.doesNotMatch(cards[11], /工具|年度礼貌指数/);
  for (const word of ['能再帮个忙吗？', 'One more favor?', '乐意之至。', 'My pleasure.']) assert.ok(cards[11].includes('>' + word + '<'));
  assert.match(cards[11], /你的 Agent 想对你说：<.*font-size="132"[^>]*>“不客气。”<.*>今年，你有<.*>的消息用了礼貌用语。/s);
  assert.doesNotMatch(
    cards.join(''),
    /每柱为|圆点标出|含重试|按每条消息的字符数|好几种用法|听得最多|短句最多|右侧占比|按关键词出现|我试过|提了 27 次收尾/,
  );
  assert.match(cards[5], /你最爱在哪天找 Agent？/);
  assert.match(cards[5], /data-wave="theatre"/);
  assert.match(cards[5], /每日时段统计.*08:00–09:00.*>最忙</s);
  assert.match(cards[10], /你已熟练掌握 4 \/ 20 种/);
  assert.equal(d.dialects.length, 20);
  assert.match(cards[10], /optics:6.*role="list"/s);
  assert.doesNotMatch(cards[10], /listShade/);
  assert.match(cards[13], /你的 Agent 眼中的你/);
  assert.equal((cards[10].match(/>0 条</g) || []).length, 16);
  for (const [label] of d.dialects) assert.ok(cards[10].includes('>' + label + '</text>'));
  assert.match(cards[13], /年度关键词  TOP 5/);
  assert.equal((cards[10].match(/role="listitem"/g) || []).length, 20);
  assert.match(cards[14], /写给下一任 Agent.*aria-hidden="true".*最后改一次.*我上次就信了.*上一任 Agent/s);
  assert.doesNotMatch(cards[6], /至少一半/);
  assert.deepEqual(d.letter, ['听到「最后改一次」，', '先别急着下班。', '我上次就信了。']);
  assert.match(cards[15], /明年，接着聊<.*下个想法见<.*2026 年 2 月 15 日 - 12 月 \d+ 日</s);
  assert.match(story({ ...summary, year: 2024, first: '2024-02-29' }, opts).lastIntro, /2024 年 2 月 29 日/);
  const late = artwork({ ...d, hourly: Array.from({ length: 24 }, (_, i) => +(i === 23)) }).cards[5];
  assert.match(late, /每日时段统计.*23:00–00:00.*>最忙</s);
});
test('Cosmos hourly light fields map all hours and retain tied and midnight peaks', () => {
  const { clock } = require('../src/report/light.cjs');
  for (const ridge of [false, true]) {
    const hourly = Array.from({ length: 24 }, (_, i) => i);
    hourly[0] = 12;
    const svg = clock(hourly, ridge);
    if (ridge) {
      const points = svg.match(/<path d="M([^"]+)" stroke="url\(#ridge-light\)" stroke-width="2.2"/)[1].split('L');
      assert.equal(points.length, 23 * 8 + 1);
      for (let h = 0; h < 24; h++) {
        const [x, y] = points[h * 8].split(' ').map(Number);
        assert.equal(x, -207 + h * 18);
        assert.ok(Math.abs(y - (30 - 163 * hourly[h] / 23)) < .051);
      }
    } else {
      const sectors = [...svg.matchAll(/data-hour="(\d+)" data-count="(\d+)"/g)];
      assert.equal(sectors.length, 24);
      assert.deepEqual(sectors.sort((a,b)=>a[1]-b[1]).map(m=>+m[2]), hourly);
      assert.equal(clock(hourly), svg);
    }
    assert.deepEqual([...svg.matchAll(/data-peak="(\d+)"/g)].map(m=>m[1]), ['23']);
    hourly[0] = 23;
    assert.deepEqual([...clock(hourly,ridge).matchAll(/data-peak="(\d+)"/g)].map(m=>m[1]), ['0','23']);
    assert.doesNotMatch(clock(hourly.fill(0),ridge), /NaN|Infinity|data-peak|stroke="url/);
  }
});
test('Token totals fit the shared hero line from one digit to the largest safe integer', () => {
  const opts = options(['demo']);
  const d = story(summarize(merge([require('../src/demo.cjs').demo(opts)]), opts), opts);
  let previous = 132;
  for (const count of [1, 73227683, 100000000, 1000000000, 1000000000000, Number.MAX_SAFE_INTEGER]) {
    const tokens = count.toLocaleString('en-US');
    const svg = artwork({ ...d, billing: { ...d.billing, tokens } }).cards[2];
    const line = svg.match(
      /<text x="80" y="276" text-anchor="start"[^>]*font-size="([^"]+)"[^>]*>([^<]+)<\/text>/,
    );
    assert.equal(line[2], tokens);
    const size = Number(line[1]);
    assert.ok(count < 1e9 ? size === 132 : size < previous);
    assert.ok([...tokens].reduce((width, c) => width + size * (c === ',' ? 0.33 : 0.68), 0) <= 920.001);
    previous = size;
  }
});
test('the 20 phrases match both languages once per prompt per message and only packs approved IDs', (t) => {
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

test('all themes bind artwork and numbers to the same ordered plan', () => {
  for (const lang of ['zh', 'en']) {
    const opts = options(['demo', '--year', '2026', '--lang', lang, '--tz', 'Asia/Shanghai']);
    const data = merge([require('../src/demo.cjs').demo(opts)]);
    for (const theme of ['cosmos', 'paper', 'mint', 'proof']) {
      const config = { ...opts, theme };
      const s = summarize(data, config);
      const d = story(s, config);
      const text = s.posterPlan.find((x) => x.id === 'typing');
      assert.equal(text.characters, s.yearbook.typing.total);
      const { cards, titles } = artwork(d);
      assert.equal(titles.length, 16);
      assert.doesNotMatch(cards.join(''), /NaN|undefined|Infinity/);
      if (lang === 'en') assert.doesNotMatch(cards.join(''), /\p{Script=Han}/u);
      const card = (id) => artwork(d, [id]).cards[0];
      for (const page of d.plan) assert.equal(card(page.id), cards[page.number - 1]);
      assert.ok(card('typing').includes(text.characters.toLocaleString('en-US')));
      assert.match(card('days'), /04\.29/);
      assert.match(card('work'), /7,681/);
      assert.match(card('thread'), />304</);
      assert.match(card('courtesy'), theme === 'paper' ? /7,681.*3,842.*(不客气|welcome)/s : /“(不客气|You(?:’|&#39;)re welcome).*”<.*%/s);
      if (theme === 'cosmos') assert.match(card('style'), lang === 'zh' ? /隐藏成就/ : /hidden achievement/);
      else assert.match(card('style'), lang === 'zh' ? /&gt;99\.9%/ : /85\.2%/);
      assert.doesNotMatch(card('models'), /占全部消息/);
      if (theme !== 'paper') {
        assert.doesNotMatch(card('models'), /接过了|排第一的都是|take over from|led from/);
        assert.doesNotMatch(card('typing'), /至少一半|At least half/);
        assert.doesNotMatch(card('closing'), /y="1381"/);
        assert.match(card('letter'), /aria-hidden="true"/);
      }
    }
  }
});

test('unpriced monthly usage, tool-only and one-day messages omit unrelated cards', () => {
  const opts = options(['demo', '--year', '2026', '--tz', 'UTC']);
  const at = Date.UTC(2026, 2, 15);
  const render = (c) => {
    const s = summarize(merge([{ stats: { codex: c.stats }, events: c.events }]), opts);
    const view = story(s, opts);
    const { cards } = artwork(view);
    const ids = view.plan.map((x) => x.id);
    assert.doesNotMatch(cards.join(''), /NaN|undefined|Infinity|资料不足/);
    return { ids, get: (id) => cards[ids.indexOf(id)] };
  };
  const c = collector('codex', opts);
  c.usage({ at, sid: 's', key: 'u1', model: 'gpt-5.4', tokens: 111, role: 'subagent' });
  const a = render(c);
  assert.deepEqual(a.ids, ['cover', 'usage', 'models', 'work', 'closing']);
  assert.doesNotMatch(a.get('usage'), /API/);
  assert.match(a.get('models'), /03 月.*Token 用量.*GPT-5.4.*100%/s);
  assert.match(a.get('work'), /子 Agent.*100%/s);
  const b = collector('codex', opts);
  b.tool({ at, sid: 's', key: 'call', name: 'exec_command' });
  assert.deepEqual(render(b).ids, ['cover', 'work', 'closing']);
  const f = collector('codex', opts);
  for (let j = 0; j < 2; j++) f.user({ at: at + j * 3600000, sid: 's', key: 'm' + j, text: '打开窗户' });
  const one = render(f);
  assert.match(one.get('thread'), /03\.15.*00:00.*01:00/s);
  assert.doesNotMatch(one.get('days'), /最忙/);
  assert.ok(!one.ids.includes('models') && !one.ids.includes('usage'));
});

test('Cosmos keeps one courtesy punchline and shows the annual rate even for trends', () => {
  const opts = options(['demo', '--year', '2026', '--tz', 'UTC']);
  for (const [before, after, mode] of [
    [0, 12, 'rise'],
    [12, 0, 'fall'],
    [0, 0, 'dry'],
    [12, 12, 'warm'],
    [24, 24, 'warm'],
    [3, 3, 'habit'],
  ]) {
    const c = collector('codex', opts);
    [before, after].forEach((n, i) => {
      for (let j = 0; j < 24; j++)
        c.user({
          at: Date.UTC(2026, i * 6, 1, 0, j),
          sid: 't' + i,
          key: i + '-' + j,
          text: j < n ? '谢谢你' : '修改这段代码',
        });
    });
    const s = summarize(merge([{ stats: { codex: c.stats }, events: c.events }]), opts);
    assert.equal(s.posterPlan.find((x) => x.id === 'courtesy').mode, mode);
    const card = artwork(story(s, opts), ['courtesy']).cards[0];
    assert.match(card, /“不客气。”/);
    assert.ok(card.includes('>' + ((before + after) * 100 / 48) + '%<'));
    assert.doesNotMatch(card, /01\.01.*01\.30.*06\.02.*07\.01/s);
  }
});

test('adding AI copy to a sparse deck renumbers a separate gallery and retains originals', async (t) => {
  const dir = temp(t),
    out = path.join(dir, 'short'),
    input = path.join(dir, 'data.jsonl');
  fs.writeFileSync(
    input,
    JSON.stringify({
      kind: 'user',
      session: 's',
      id: 'u1',
      time: '2026-03-01T08:00:00Z',
      text: '天气晴朗，适合出门。',
    }),
  );
  const opts = options([
    'run',
    '--source',
    'other=' + input,
    '--year',
    '2026',
    '--theme',
    'mint',
    '--out',
    out,
  ]);
  const local = verify(await generate(opts));
  assert.equal(local.posters, 4);
  const original = fs.readFileSync(local.archive);
  const meta = JSON.parse(fs.readFileSync(local.analysis));
  assert.ok(!JSON.stringify(meta).includes('天气晴朗'));
  const copy = validateNote(
    {
      keywords: ['示例'],
      impression: '出门前先看看天',
      letter: ['带好伞。', '我可撑不了。'],
      why: '这是一条模拟测试。',
    },
    false,
  );
  const ai = verify(await require('../src/report/render.cjs').personalized(out, meta, copy));
  assert.equal(ai.posters, 6);
  assert.match(fs.readFileSync(ai.gallery, 'utf8'), /const scenes=\[1,2,5,7,8,9\]/);
  assert.ok(!fs.readFileSync(local.images[1]).equals(fs.readFileSync(ai.images[1])));
  assert.deepEqual(fs.readFileSync(local.archive), original);
});

test('phrase families accept paraphrases, spacing and word-order variants without counting a message twice', () => {
  const { classify } = require('../src/language.cjs');
  const variants = {
    runnable: ['把整份能跑的脚本发来', 'Please send the complete script'],
    replyZh: [
      '以后中文回复我',
      '请切回中文',
      '用中文就行',
      '麻烦你用简体中文来解释',
      '中 文 回 答。用中文回复。',
      'Can you reply in simplified Chinese?',
    ],
    reuse: ['现有的接口继续用', 'Stick with the current endpoint'],
    todos: ['麻烦把 TODO 都清掉', 'Remove all placeholders'],
    dependency: ['不需要额外的依赖', 'Avoid additional packages'],
    repeat: ['你上次也是这个错误', 'You keep making the same mistake'],
    optimize: ['别擅自重构', 'Avoid unnecessary optimizations'],
    missingApi: ['根本就没有这个接口', 'That is a fake API'],
    error: ['运行之后依旧出错', 'Still failing'],
    comments: ['实现和注释完全不符', 'Comments are out of sync'],
    scopeOnly: ['只改这一处，其他都别动', 'Change nothing else'],
    noAny: ['不要使用 `any` 类型', 'Avoid using any as a type'],
    runFirst: ['能不能先把程序跑通', 'First get it running'],
    compile: ['这一版构建失败', 'Build failed'],
    example: ['参照上面的样例来写', 'Match the provided template'],
    naming: ['不要把命名规范改掉', 'Keep the original naming convention'],
    wrongFeature: ['功能理解错了', 'That is not what I wanted'],
    coreOnly: ['关键代码就够了', 'Just show the essential implementation'],
    inventedLib: ['这个库是编的吧', 'You used a nonexistent package'],
    memory: ['刚才说过的就忘了', 'Did you forget what we discussed?'],
  };
  for (const [id, phrases] of Object.entries(variants)) {
    for (const phrase of phrases) assert.deepEqual(classify(phrase).prompts, [id], phrase);
  }
  assert.deepEqual(classify('请用中文回答，别改别的，只改这里，先跑通').prompts, [
    'replyZh',
    'scopeOnly',
    'runFirst',
  ]);
});
test('phrase counts skip quoted examples, negated requests, conditional errors and unrelated technical discussions', () => {
  const { classify } = require('../src/language.cjs');
  for (const phrase of [
    '翻译这句话：用中文回答',
    '“用中文回答”是什么意思',
    '示例：不要用 any',
    '请不要用中文回复',
    '不要复用旧接口',
    '这次不用给完整代码',
    '中文输入法报错',
    '检查中文文档',
    '别只改这里',
    '不用删除 TODO',
    '不要卸载已有依赖',
    '如果编译不过就回滚',
    '现在不会再报错',
    '这个 API 没有问题',
    '这次没有使用接口',
    '你可别忘了',
    'I do not need a Chinese translation',
    'Do not use any external files',
    'Still no errors',
    '> 还是报错',
    '`先跑起来再说`',
  ])
    assert.deepEqual(classify(phrase).prompts, [], phrase);
});

test('Cosmos uses shared heading and hero baselines in both languages', () => {
  for (const lang of ['zh', 'en']) {
    const opts = options(['demo', '--lang', lang]);
    const d = story(summarize(merge([require('../src/demo.cjs').demo(opts)]), opts), opts);
    const { cards } = artwork(d);
    for (const [i, { id }] of d.plan.entries()) {
      if (['cover', 'closing'].includes(id)) continue;
      if (id === 'rhythm') {
        assert.match(cards[i], /<text x="80" y="108"[^>]*data-part="hour-title".*data-part="peak-hour".*data-part="peak-label".*data-part="headline".*data-part="week-chart"/s);
        assert.doesNotMatch(cards[i], /data-part="hero"/);
        continue;
      }
      assert.match(cards[i], /<text x="80" y="108"/, id);
      if (id === 'courtesy' && d.plan[i].mode === 'dry')
        assert.match(cards[i], /<text [^>]*x="80" y="313"[^>]*>“/);
      else if (!['thread', 'letter'].includes(id)) assert.match(cards[i], /<text x="80" y="276"/, id);
    }
    const model = cards[d.plan.findIndex(p => p.id === 'models')];
    assert.doesNotMatch(model, />(未知|Unknown)</);
    assert.match(model, />(其他|Other)</);
    if (lang === 'zh') {
      assert.match(cards.join(''), /你给 Agent 立的规矩/);
      assert.match(cards.join(''), /一心多用.*追问到底.*闪电切屏.*旧帖挖掘机/s);
    }
  }
});

test('shared posters omit methodology and coverage footnotes for every theme and language', () => {
  for (const lang of ['zh', 'en']) {
    const opts = options(['demo', '--lang', lang]);
    const d = story(summarize(merge([require('../src/demo.cjs').demo(opts)]), opts), opts);
    for (const theme of ['cosmos', 'mint', 'paper', 'proof']) {
      for (const ai of [false, true]) {
        const view = { ...d, theme, ai, why: 'PRIVATE_REASON', billing: { ...d.billing, coverage: '83.9%' } };
        const svg = artwork(view).cards.join('');
        assert.doesNotMatch(svg, /83\.9%|仅涵盖|Covers .*? of tokens|同一会话内|labeled threads|含粘贴|pasted text|PRIVATE_REASON|按关键词出现|Ranked by messages|AI 深度解读|AI interpretation|同一段对话，可以|One thread can count|听得最多|Your recurring requests across|数字为右侧占比|Percentages show the right side|含重试|including retries/);
        assert.ok(svg.includes(d.billing.money));
      }
    }
  }
});

test('an unlabeled second device leaves annual rates and identified leaders intact at 20% coverage', (t) => {
  const opts = options(['demo', '--year', '2026', '--tz', 'UTC']);
  const local = collector('codex', opts);
  const remote = collector('codex', { ...opts, local: false });
  for (let i = 0; i < 150; i++) {
    (i < 30 ? local : remote).user({
      at: Date.UTC(2026, 0, 1) + i, sid: 's' + i, key: String(i),
      text: i === 0 ? '请继续' : '继续', model: i < 16 ? 'gpt-5.4' : i < 30 ? 'gpt-5.5' : '',
    });
  }
  const segment = (c) => ({ stats: { codex: c.stats }, events: c.events });
  const file = path.join(temp(t), 'unlabeled.aar');
  fs.writeFileSync(file, pack(segment(remote)));
  const data = merge([segment(local), ...unpack(file)]);
  for (const theme of ['cosmos', 'mint', 'proof']) for (const lang of ['zh', 'en']) {
    const config = { ...opts, theme, lang };
    const s = summarize(data, config);
    const page = (id) => s.posterPlan.find((p) => p.id === id);
    assert.equal(s.users, 150);
    assert.equal(s.winner, true);
    assert.equal(page('models').lead, 'GPT-5.4');
    assert.equal(s.yearbook.models.annual.leader, 'GPT-5.4');
    assert.deepEqual(s.yearbook.axes.find((a) => a.id === 'loyal'), { id: 'loyal', hits: 16, n: 30 });
    const a = page('courtesy').annual;
    assert.deepEqual([a.n, a.hits, a.rate], [30, 1, 1 / 30]);
    const d = story(s, config);
    assert.equal(d.favorite, true);
    assert.match(artwork(d, ['courtesy']).cards[0], /3\.3%/);
    assert.doesNotMatch(artwork(d).cards.join(''), /NaN|undefined|Infinity/);
  }
  const paper = summarize(data, { ...opts, theme: 'paper' });
  assert.equal(paper.yearbook.models.annual.status, 'uncertain');
  assert.ok(!paper.posterPlan.some((p) => p.id === 'courtesy'));
});

test('proof theme renders pure 2D SVG posters for full, sparse, single-day and Resvg fallback decks', async (t) => {
  const out = path.join(temp(t), 'proof-demo');
  const opts = options(['demo', '--theme', 'proof', '--out', out, '--tz', 'Asia/Shanghai']);
  const result = verify(await generate(opts));
  assert.equal(result.posters, 16);
  const galleryHtml = fs.readFileSync(result.gallery, 'utf8');
  assert.match(galleryHtml, /if\(true\)\{document\.body\.style\.background="#e6e1d5"/);

  // Verify pure-2D SVG invariants and Resvg WASM rasterization on a sparse/single-day/subagent fixture
  const utc = options(['demo', '--year', '2026', '--tz', 'UTC', '--theme', 'proof']);
  const at = Date.UTC(2026, 2, 15);
  const c = collector('codex', utc);
  c.usage({ at, sid: 's', key: 'u1', model: 'gpt-5.4', tokens: 111, role: 'subagent' });
  const s = summarize(merge([{ stats: { codex: c.stats }, events: c.events }]), utc);
  const d = story(s, utc);
  const { cards } = artwork(d);
  assert.equal(cards.length, 5);
  for (const svg of cards) {
    assert.ok(svg.includes('data-theme="proof"'));
    assert.doesNotMatch(svg, /optics:|NaN|undefined|Infinity/);
  }
  assert.match(cards[2], /03 月.*Token 用量.*GPT-5\.4.*100%/s);
  assert.match(cards[3], /子 Agent.*100%/s);

  const prevRenderer = process.env.AAR_RENDERER;
  process.env.AAR_RENDERER = 'svg';
  try {
    const wasmOut = path.join(temp(t), 'proof-wasm');
    const wasm = verify(await generate(options(['demo', '--theme', 'proof', '--lang', 'en', '--out', wasmOut])));
    assert.equal(wasm.posters, 16);
  } finally {
    if (prevRenderer === undefined) delete process.env.AAR_RENDERER;
    else process.env.AAR_RENDERER = prevRenderer;
  }
});

test('Cosmos uses a calendar year for the orbital span and one hourly chart',()=>{
 const opts=options(['demo','--year','2024']);
 const d=story(summarize(merge([require('../src/demo.cjs').demo(opts)]),opts),opts);
 const thread=(year,span,first,last)=>artwork({...d,year,thread:{...d.thread,first,last,span,days:[first,last]}},['thread']).cards[0];
 const quarter=thread(2024,91,'2024-01-01','2024-03-31');
 assert.match(quarter,/data-days="91" data-year-days="366"/);
 assert.ok(quarter.includes('A324 324 0 0 1'));
 assert.doesNotMatch(quarter.split('data-part="year-orbit"')[1].split('data-part="earth"')[0], /#edfcff|#ffda91/);
 assert.match(thread(2025,304,'2025-02-15','2025-12-15'),/data-days="304" data-year-days="365".*?A324 324 0 1 1/s);
 assert.match(quarter,/地球绕太阳走了约 0.25 圈.*从冬天，一路聊到春天/s);
 assert.doesNotMatch(thread(2025,60,'2025-06-01','2025-07-30'),/夏天|月球/);
 assert.match(thread(2025,61,'2025-06-01','2025-07-31'),/大半个夏天/);
 assert.match(thread(2025,304,'2025-02-15','2025-12-15'),/又是冬天/);
 assert.match(thread(2025,304,'2025-02-15','2025-12-15'),/地球绕太阳走了约 0.83 圈/);
 const whole=thread(2024,366,'2024-01-01','2024-12-31');
 assert.doesNotMatch(whole,/A324 324|NaN|undefined/);
 assert.match(whole,/r="324" fill="none" stroke="#7ce3ff"/);
 const time=artwork(d,['rhythm']).cards[0];
 assert.match(time,/data-part="hour-clock"/);
 assert.match(time,/data-part="week-chart"/);
 assert.doesNotMatch(time,/data-part="hour-chart"/);
});


test('Cosmos monthly matrix quotes the leading family and stays silent on ties', () => {
  const opts = options(['demo', '--year', '2026']);
  const d = story(summarize(merge([require('../src/demo.cjs').demo(opts)]), opts), opts);
  const item = d.plan.find((x) => x.id === 'models');
  const examples = [
    ['GPT-5.4', '我会稳稳地接住你'],
    ['o3', '我会稳稳地接住你'],
    ['Gemini 3 Flash', '这是一个极其深刻、极其敏锐的洞察！'],
    ['Claude Sonnet 4.6', 'Your account has been disabled'],
    ['DeepSeek V3', '卧槽！用户彻底怒了'],
    ['Doubao', '我用最直白最不绕弯子的方式回答你'],
    ['Seed', '我用最直白最不绕弯子的方式回答你'],
    ['Qwen', '震惊瘫坐，仿佛看见原子弹爆炸'],
  ];
  for (const [name, line] of examples) {
    item.lead = name;
    assert.ok(artwork(d, ['models']).cards[0].includes('“' + line + '”'), name);
  }
  delete item.lead;
  d.models.annual.status = 'tie';
  assert.doesNotMatch(artwork(d, ['models']).cards[0], /“/);
  assert.equal(require('../src/core.cjs').modelName('bytedance/seed-1.8'), 'Seed');
});

test('Cosmos footers follow tool counts, quiet weekdays and message length shares', () => {
  const opts = options(['demo', '--year', '2026', '--tz', 'Asia/Shanghai']);
  const d = story(summarize(merge([require('../src/demo.cjs').demo(opts)]), opts), opts);
  const render = (id) => artwork(d, [id]).cards[0];
  const work = d.plan.find((item) => item.id === 'work');
  const awards = render('style');
  assert.doesNotMatch(awards, /按今年聊过的|>\d+ 天</);
  assert.equal((awards.match(/data-ratio=/g) || []).length, 4);
  work.n = 1234;
  work.messages = 400;
  assert.doesNotMatch(render('models'), /约省下|动一次嘴/);
  assert.match(render('work'), /平均你动一次嘴，Agent 动 3.1 次手。/);
  work.messages = 0;
  assert.doesNotMatch(render('work'), /动一次嘴|Infinity/);
  Object.assign(work, { unit: 'tokens', tokens: 100, known: 200, messages: 400 });
  assert.doesNotMatch(render('work'), /动一次嘴/);
  d.weekdays = [20, 5, 11, 14, 13, 15, 7];
  assert.match(render('rhythm'), /周二不是在休息/);
  d.weekdays[6] = 5;
  assert.match(render('rhythm'), /周二、周日不是在休息/);
  const typing = d.plan.find((item) => item.id === 'typing');
  typing.n = 100;
  for (const [i, verdict] of ['堪称惜字如金', '堪称甩手掌柜', '堪称灵感批发商', '堪称当代文豪', '堪称惜字如金'].entries()) {
    typing.bins = i === 4 ? [40, 40, 10, 10] : [0, 1, 2, 3].map((j) => i === j ? 70 : 10);
    assert.ok(render('typing').includes(verdict), verdict);
  }
  assert.doesNotMatch(render('thread'), /前后跨了/);
  assert.match(render('uses'), /我要睡觉了，你自己去把下个月订阅费赚回来/);
  assert.match(render('direction'), /印在我的工牌上/);
});

test('one reference book per language across usage scales, except frozen paper', () => {
  for (const theme of ['cosmos', 'proof', 'mint']) {
    for (const n of [1, 484872, 724620, 370000000, 10000000000]) {
      assert.deepEqual(equivalent(n, 'zh', theme), { book: '红楼梦', copies: n / 724620 });
      assert.deepEqual(equivalent(n, 'en', theme), { book: 'Moby-Dick', copies: n * 0.75 / 214053 });
    }
  }
  assert.equal(equivalent(484872, 'zh', 'paper').book, '三国演义');
});
