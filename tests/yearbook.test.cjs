const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { collector } = require('../src/inputs/index.cjs');
const { codex, claude } = require('../src/inputs/logs.cjs');
const { opencodeJSON, gemini } = require('../src/inputs/records.cjs');
const { pack, merge, unpack } = require('../src/merge.cjs');
const { summarize } = require('../src/metrics.cjs');
const { habits } = require('../src/core.cjs');
const { signals } = require('../src/signals.cjs');
const { demo } = require('../src/demo.cjs');
const opts = { year: 2026, zone: 'UTC', now: Date.UTC(2027, 0, 1), local: true, details: false };
const start = Date.UTC(2026, 0, 1);
const segment = (c) => ({ stats: { [c.source]: c.stats }, events: c.events });
const summary = (...cs) => summarize(merge(cs.map(segment)), opts);
const ids = (s) => s.posterPlan.map((p) => p.id);
function user(c, text, at = start, sid = 's', model = '') {
  return c.user({ sid, key: String(c.events.length), at, text, model });
}
test('clause boundaries separate prohibitions from requests, quotes and translated content', () => {
  for (const [text, uses, controls, courtesy] of [
    ['不要部署，先给我两套方案，再比较优缺点', [], ['compare', 'plan'], []],
    ['请别改代码，但请跑一下测试。谢谢！', [], ['scope', 'verify'], ['please', 'thanks']],
    ['Please do not deploy, but run the tests. Thanks!', [], ['verify'], ['please', 'thanks']],
    ['整理文献，找出出处，别改代码', ['research'], ['scope', 'source'], []],
    ['翻译这段话：请给我来源', ['translate'], [], []],
    ['“请给来源”怎么翻译？', [], [], []],
    ['数据库、图表、网站、研究员', [], [], []],
    ['不要你自己决定。别再跑测试', [], [], []],
    ['不用谢，感谢信怎么写', [], [], []],
    ['我已经写好代码了', [], [], []],
    ['请帮我润色邮件，顺便优化界面', ['design', 'writing'], [], ['please']],
    ['麻烦你先列出步骤，等我确认后再动手', [], ['plan'], ['please']],
    ['模板：请你跑测试\n> Thanks!\n\x60\x60\x60\n帮我写代码\n\x60\x60\x60', [], [], []],
    ['Please translate "Run the tests" into Chinese', ['translate'], [], ['please']],
    ['Compare the two options. Use your own judgment.', [], ['autonomy', 'compare'], []],
    ['画一张柱状图，分析问卷数据', ['data'], [], []],
    ['请安排旅行行程，再帮我生成图片', ['media', 'organize'], [], ['please']],
    ['我不需要你帮我写代码，只想知道原理', ['learn'], [], []],
  ]) {
    const s = signals(text, habits).signals;
    assert.deepEqual([s.uses, s.controls, s.courtesy], [uses, controls, courtesy], text);
  }
});
test('all thread facts come from one thread, Unicode counts, local times and ties', () => {
  const c = collector('codex', opts);
  for (let j = 0; j < 5; j++) user(c, 'a', start + j * 60000, 'busy');
  user(c, '😀', start, 'long');
  user(c, '好', start + 90 * 86400000, 'long');
  for (let j = 0; j < 6; j++) user(c, 'a', start + 86400000 + j, 'second');
  const s = summary(c),
    y = s.yearbook;
  assert.deepEqual(
    y.peaks.map((p) => p.sessions),
    [2, 1],
  );
  assert.equal(y.typing.total, 13);
  assert.deepEqual(y.typing.bins, [13, 0, 0, 0]);
  assert.deepEqual([y.longest.span, y.longest.messages, y.longest.days.length], [91, 2, 2]);
  const d = collector('codex', opts);
  user(d, '😀', start);
  user(d, 'x'.repeat(51), start + 60000);
  assert.equal(summary(d).yearbook.longest.end, '00:01');
  assert.equal(summary(d).yearbook.typing.median, 26);
  assert.equal(summary(d).yearbook.peaks.length, 0);
});
test('monthly attribution respects gaps, ties, sparse rows, unknown and tiny annual shares', () => {
  const c = collector('codex', opts);
  const a = 'gpt-5.4',
    b = 'gpt-5.4-mini';
  const months = [
    [a, 10],
    [b, 10],
    null,
    [a, 10],
    [b, 5, 5],
    [a, 6, 0, 4],
    [a, 3],
    [b, 5, 3, 2],
    ['claude-opus-4-6', 11],
    ['claude-sonnet-4-6', 10],
    ['gemini-2.5-pro', 12],
  ];
  for (const [m, r] of months.entries())
    if (r) {
      const [model, n, x = 0, u = 0] = r;
      for (let j = 0; j < n + x + u; j++)
        user(c, 'hi', Date.UTC(2026, m, 1), 's', j < n ? model : j < n + x ? a : '');
    }
  const { models } = summary(c).yearbook;
  assert.deepEqual(
    models.months.slice(0, 8).map((m) => m.status),
    ['clear', 'clear', 'empty', 'clear', 'tie', 'sparse', 'sparse', 'sparse'],
  );
  assert.deepEqual(
    models.changes.map((x) => x.month),
    [2, 10, 11],
  );
  assert.equal(models.months[9].other, 10);
  assert.ok(models.months[9].leader.includes('Sonnet'));
  for (const m of models.months)
    assert.equal(m.total, m.values.reduce((a, b) => a + b, 0) + m.other + m.unknown);
});
test('stable direction sequences require separate messages, ordered within a day in distinct threads', () => {
  const c = collector('codex', opts);
  for (let j = 0; j < 5; j++) {
    user(c, '先给方案', start, 's' + j);
    user(c, '运行测试', start + (j < 3 ? 1000 : 90000000), 's' + j);
    user(c, '运行测试', start + 90000001, 's' + j);
  }
  const s = summary(c);
  assert.deepEqual(s.yearbook.language.paths, [{ from: 'plan', to: 'verify', sessions: 3 }]);
  assert.equal(s.yearbook.language.controls[0].sessions, 5);
  assert.match(s.posterPlan.find((p) => p.id === 'impression').impression, /方案/);
});
test('courtesy counts once per message, excludes missing periods, source and language changes', () => {
  const c = collector('codex', opts),
    d = collector('claude-code', opts);
  for (let j = 0; j < 20; j++) {
    user(c, '不用谢', start + j);
    user(d, '谢谢', Date.UTC(2026, 9, 1) + j);
  }
  assert.equal(summary(c, d).yearbook.language.trend, null);
  for (let j = 0; j < 20; j++) user(c, j < 8 ? '请继续，谢谢你，谢谢' : '继续', Date.UTC(2026, 8, 1) + j);
  const s = summary(c, d),
    trend = s.yearbook.language.trend;
  assert.equal(trend.points, 40);
  assert.equal(trend.windows[1].hits, 8);
  assert.ok(ids(s).includes('courtesy'));
  for (const e of c.events.slice(20)) e.signals.lang = 'en';
  assert.equal(summary(c).yearbook.language.trend, null);
  for (const e of c.events.slice(20)) delete e.signals;
  assert.equal(summary(c).yearbook.language.trend, null);
});
test('only actual tool calls across providers, no arguments or names in packs, replay-safe', async (t) => {
  const [a, b, c, d] = ['codex', 'claude-code', 'opencode', 'gemini'].map((name) => collector(name, opts));
  const timestamp = new Date(start).toISOString();
  await codex(
    [
      { type: 'session_meta', payload: { id: 'sid' } },
      ...['function_call', 'function_call', 'function_call_output', 'custom_tool_call'].map((type, i) => ({
        timestamp,
        type: 'response_item',
        payload: {
          type,
          name: i === 3 ? 'apply_patch' : 'exec_command',
          call_id: i === 3 ? 'id2' : 'id1',
          arguments: 'secret-canary',
        },
      })),
    ],
    a,
  );
  await claude(
    [
      {
        sessionId: 'sid',
        timestamp,
        type: 'assistant',
        message: { role: 'assistant', content: [{ type: 'tool_use', name: 'Bash', id: 'id1' }] },
      },
    ],
    b,
  );
  opencodeJSON(
    {
      messages: [
        {
          info: { id: 'a', sessionID: 's', role: 'assistant', time: { created: start } },
          parts: [{ type: 'tool', callID: 'id1', tool: 'CanaryPlugin' }],
        },
      ],
    },
    c,
  );
  gemini(
    {
      sessionId: 's',
      messages: [{ timestamp, type: 'gemini', toolCalls: [{ id: 'id1', name: 'google_web_search' }] }],
    },
    d,
  );
  user(a, '请对比一下两个方案 CanaryPlugin');
  const s = summary(a, b, c, d, a);
  assert.equal(s.yearbook.tools.n, 5);
  assert.deepEqual(Object.fromEntries(s.yearbook.tools.categories), { shell: 2, edit: 1, other: 1, web: 1 });
  assert.equal(s.tokens, 0);
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'aar-v2-')), 'fixtures.aar');
  t.after(() => fs.rmSync(path.dirname(file), { recursive: true, force: true }));
  fs.writeFileSync(file, pack(merge([a, b, c, d].map(segment))));
  const data = merge(unpack(file));
  assert.doesNotMatch(JSON.stringify(data), /canary|exec_command|对比一下/i);
  assert.deepEqual(summarize(data, opts).yearbook, s.yearbook);
  a.events.at(-1).signals.uses.push('private');
  assert.throws(() => pack(segment(a)));
  c.events[0].category = 'private';
  assert.throws(() => pack(segment(c)));
});
test('no invented content with missing labels, models, tool roles or text analysis', () => {
  const c = collector('codex', { ...opts, local: false });
  user(c, '请分析数据');
  assert.deepEqual(ids(summary(c)), ['cover', 'days', 'rhythm', 'closing']);
  const d = collector('codex', opts);
  d.usage({ sid: 's', key: 'a', at: start, tokens: 50, role: 'automation', model: 'gpt-5.4' });
  assert.deepEqual(ids(summary(d)), ['cover', 'usage', 'models', 'closing']);
  assert.equal(summary(d).yearbook.models.unit, 'tokens');
  d.usage({ sid: 's', key: 'b', at: start, tokens: 150, role: 'subagent', model: 'gpt-5.4' });
  assert.deepEqual(summary(d).yearbook.subagent, { known: 200, tokens: 150 });
  for (let j = 0; j < 24; j++) user(c, '请分析数据', start + j, 's' + j);
  assert.deepEqual(
    summary(c).yearbook.axes.map((a) => a.id),
    ['return', 'short', 'night'],
  );
  assert.ok(!ids(summary(c)).includes('direction'));
});
test('full synthetic plan is contiguous and localized', () => {
  for (const lang of ['zh', 'en']) {
    const settings = { ...opts, lang };
    const s = summarize(merge([demo(settings)]), settings);
    assert.equal(s.posterPlan.length, 16);
    if (lang === 'en') assert.doesNotMatch(JSON.stringify(s.posterPlan), /\p{Script=Han}/u);
    s.posterPlan.forEach((p, j) => assert.deepEqual([p.number, p.total], [j + 1, s.posterPlan.length]));
    assert.equal(s.yearbook.axes.length, 4);
    assert.doesNotMatch(JSON.stringify(s.posterPlan), /样例消息|Demo message/);
  }
});

test('Codex reference headers are excluded from signals and totals, even across old packs', () => {
  const c = collector('codex', opts);
  const e = user(c, '## Referenced chats with Codex:\n帮我写代码，跑测试\n## My request:\n谢谢');
  assert.equal(e.chars, 2);
  assert.deepEqual(e.signals.uses, []);
  assert.deepEqual(e.signals.courtesy, ['thanks']);
  const older = { ...e, chars: e.originalChars };
  delete older.originalChars;
  delete older.signals;
  const a = segment(c),
    b = { ...a, events: [older] };
  for (const pair of [
    [a, b],
    [b, a],
  ]) {
    const s = summarize(merge(pair), opts);
    assert.equal(s.users, 1);
    assert.equal(s.yearbook.typing.total, 2);
  }
});
test('multi-line templates and examples are not requests', () => {
  const c = collector('codex', opts);
  const e = user(c, '模板：\n请跑测试\n谢谢\n\n只改标题');
  assert.deepEqual(e.signals.controls, ['scope']);
  assert.deepEqual(e.signals.courtesy, []);
  assert.deepEqual(e.tags, []);
  assert.ok(!e.keywords.includes('test'));
});

test('Codex separates client envelopes, feedback, and replies before counting or sampling', () => {
  const { messageBody } = require('../src/inputs/body.cjs');
  for (const text of [
    '<external_codex_apps_open_page>{"id":null}</external_codex_apps_open_page>',
    '<external_browser_tabs>请写代码</external_browser_tabs>',
    '<recommended_plugins>test</recommended_plugins>\n<environment_context>write code</environment_context>',
    '<heartbeat><instructions>请检查结果</instructions></heartbeat>',
    '<skill><name>code</name></skill>',
    '<image source="placeholder">\n</image>',
  ])
    assert.equal(messageBody(text), '');
  for (const wrapper of [
    '# Context from my IDE setup:',
    '# Files mentioned by the user:',
    '<in-app-browser-context source="client">',
    '# Response annotations:',
  ]) {
    const text = wrapper + '\n## Open tabs:\n- 请测试\n## My request for Codex:\n润色邮件';
    const c = collector('codex', opts);
    const item = user(c, text);
    assert.equal(item.chars, 4);
    assert.deepEqual(item.tags, []);
    assert.deepEqual(item.signals.uses, ['writing']);
    assert.deepEqual(item.keywords, ['edit']);
  }
  assert.equal(
    messageBody(
      '<send_user_message_question_reply>[{"question":"请测试","answer":"再等等"}]</send_user_message_question_reply>',
    ),
    '再等等',
  );
  assert.equal(
    messageBody(
      '<realtime_delegation><input>继续</input><transcript_delta>重复</transcript_delta></realtime_delegation>',
    ),
    '继续',
  );
  const feedback =
    '# Browser comments:\n## User Comment 1\nNode position: mock\nComment:\n调整配色\n\n## User Comment 2\nTarget: mock\nComment:\n去掉图标\n\n## My request:\n保持字号\nThe attached image is content from the browser page for Comment 1. Other text';
  assert.equal(messageBody(feedback), '调整配色\n去掉图标\n保持字号');
  assert.equal(
    messageBody('# Diff comments:\n## Comment 1\nFile: test\nComment:\n再改一下\n\n## My request:\n先跑测试'),
    '再改一下\n先跑测试',
  );
  assert.equal(messageBody('我的标题\n## My request:\n下面是正文'), '我的标题\n## My request:\n下面是正文');
});
test('recover the user text when an older Codex rollout has an inline screenshot over 8 Mi characters', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aar-long-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'long.jsonl');
  fs.writeFileSync(
    file,
    [
      { type: 'session_meta', payload: { id: 'sample' } },
      {
        type: 'response_item',
        timestamp: new Date(start).toISOString(),
        payload: {
          type: 'message',
          role: 'user',
          content: [
            { type: 'input_image', image_url: 'data:image/png;base64,' + 'A'.repeat(8388608) },
            { type: 'input_text', text: '整理文献' },
          ],
        },
      },
    ]
      .map((x) => JSON.stringify(x))
      .join('\n'),
  );
  const data = await require('../src/inputs/index.cjs').collect({ codex: [file] }, opts);
  assert.equal(data.events.length, 1);
  assert.equal(data.events[0].chars, 4);
  assert.deepEqual(data.events[0].signals.uses, ['research']);
});
test('version control, tradeoffs and fault diagnosis are distinct requests', () => {
  const inspect = (text) => signals(text, habits).signals;
  assert.deepEqual(inspect('把这些改动创建为 Git 提交').uses, ['version']);
  assert.deepEqual(inspect('不要创建 Git 提交').uses, []);
  assert.deepEqual(inspect('你觉得哪个方案更好').uses, ['advice']);
  assert.deepEqual(inspect('帮我排查网络故障').uses, ['ops', 'troubleshoot']);
  assert.deepEqual(inspect('请测试一下能否打开').controls, ['verify']);
  assert.deepEqual(inspect('测试环境的验证码过期了').controls, []);
  assert.deepEqual(inspect('不要影响其他页面').controls, ['scope']);
  assert.deepEqual(inspect('先别动手').controls, ['plan', 'scope']);
  const { category } = require('../src/tools.cjs');
  assert.deepEqual(
    ['exec', 'js', 'shell', 'wait', 'sleep', 'write_stdin', 'update_plan', 'unknown'].map(category),
    ['script', 'script', 'shell', 'wait', 'wait', 'wait', 'coordinate', 'other'],
  );
});
test('sparse windows fall back to annual habits and nonadjacent actions do not become stories', () => {
  const c = collector('codex', opts);
  for (let j = 0; j < 6; j++) {
    user(c, '写代码', start, 's' + j);
    user(c, '好', start + 1, 's' + j);
    user(c, '解释原理', start + 2, 's' + j);
  }
  for (let j = 0; j < 30; j++) {
    user(c, j < 4 ? '请开始' : '努力', start + 100 + j);
    user(c, j < 2 ? '请继续' : '收到', Date.UTC(2026, 11, 1) + j);
  }
  const s = summary(c);
  assert.ok(s.yearbook.language.trend);
  assert.equal(s.posterPlan.find((p) => p.id === 'courtesy').mode, 'habit');
  assert.ok(!s.yearbook.language.paths.some((p) => p.from === 'code' && p.to === 'learn'));
});

function courtesySample(first, last, phrase = '请继续，谢谢你', lang = 'zh') {
  const c = collector('codex', opts);
  for (const [j, hits] of [first, last].entries()) {
    for (let i = 0; i < 100; i++)
      user(c, i < hits ? phrase : '继续', Date.UTC(2026, j * 10, 1 + (i % 25)) + i, 's' + i);
  }
  const s = summarize(merge([segment(c)]), { ...opts, lang });
  return s.posterPlan.find((p) => p.id === 'courtesy');
}
test('courtesy tells the strongest supported story without counting a message twice', () => {
  const up = courtesySample(5, 35);
  assert.equal(up.mode, 'rise');
  assert.equal(up.points, 30);
  assert.equal(up.windows[1].hits, 35);
  assert.equal(courtesySample(45, 5).mode, 'fall');
  assert.equal(courtesySample(10, 15).mode, 'habit'); // a five point swing alone is insufficient
  const high = courtesySample(49, 50);
  assert.equal(high.mode, 'warm');
  assert.deepEqual([high.annual.hits, high.annual.thanks], [99, 99]);
  const requests = courtesySample(33, 33, '请你给个方案');
  assert.equal(requests.mode, 'warm');
  assert.doesNotMatch(requests.title + requests.caption, /谢谢|道谢/);
  assert.equal(courtesySample(3, 3, '谢谢').mode, 'direct');
  const dry = courtesySample(0, 0);
  assert.equal(dry.mode, 'dry');
  assert.equal(dry.punchline, '不客气。');
  assert.ok(!dry.calls && !dry.caption.includes('工具'));
  assert.equal(courtesySample(0, 0, '谢谢', 'en').punchline, 'You’re welcome.');
});
test('annual courtesy supports one period and skips unobserved messages rather than using fake zeros', () => {
  const c = collector('codex', opts);
  for (let i = 0; i < 50; i++) user(c, '开始', start + i, 's' + i);
  c.tool({ key: 'one', sid: 's', at: start, name: 'exec' });
  for (let i = 0; i < 100; i++) c.tool({ key: 'tool' + i, sid: 's', at: start, name: 'exec' });
  const card = summary(c).posterPlan.find((p) => p.id === 'courtesy');
  assert.equal(card.calls, undefined);
  assert.equal(card.annual.thanks, 0);
  assert.doesNotMatch(card.caption, /101|工具/);
  for (const e of c.events.slice(0, 25)) delete e.signals;
  assert.ok(!ids(summary(c)).includes('courtesy'));
  for (const e of c.events.slice(25, 50)) delete e.signals;
  assert.equal(summary(c).yearbook.language.annualCourtesy, null);
  assert.ok(!ids(summary(c)).includes('courtesy'));
});
test('gratitude recognizes natural variants, not word mentions or thanks to as a cause', () => {
  for (const text of [
    '谢啦！',
    '非常感谢你',
    '真的谢谢',
    '辛苦啦',
    'Thank u!',
    'Many thanks',
    '多谢了',
    'tysm',
  ])
    assert.ok(signals(text, habits).signals.courtesy.includes('thanks'), text);
  for (const text of [
    '谢谢这两个字',
    '感谢信',
    '不用谢',
    'Thanks to the new library',
    '“谢谢”是什么意思',
    '翻译谢谢你',
  ])
    assert.ok(!signals(text, habits).signals.courtesy.includes('thanks'), text);
});

test('message length boundaries are disjoint and paper retains the original bins', () => {
  const c = collector('codex', opts);
  for (const n of [1, 10, 11, 50, 51, 100, 101, 200, 201, 299, 300, 301])
    user(c, '字'.repeat(n));
  assert.deepEqual(summary(c).yearbook.typing.bins, [2, 4, 4, 2]);
  const paper = summarize(merge([segment(c)]), { ...opts, theme: 'paper' });
  assert.deepEqual(paper.yearbook.typing.bins, [2, 2, 4, 4]);
});

test('visual requests count distinct labeled sessions, excluding quoted or negated edits', () => {
  const c = collector('codex', opts);
  user(c, '把按钮移到右边', start, 'a');
  user(c, '卡片间距太挤了', start + 1, 'a');
  user(c, 'Align the buttons', start, 'b');
  user(c, '不要把按钮移到右边', start, 'c');
  user(c, '“把按钮移到右边”是什么意思', start, 'd');
  const missing = collector('antigravity', { ...opts, local: false });
  user(missing, '把按钮移到右边');
  const s = summary(c, missing);
  assert.equal(s.sessions, 5);
  assert.equal(s.yearbook.language.sessions, 4);
  assert.deepEqual(s.yearbook.language.uses.find(x => x.id === 'design'),
    { id: 'design', messages: 3, sessions: 2 });
});

test('unpriced Gemini versions survive transfer without accepting aliases or inventing prices', (t) => {
  const c = collector('antigravity', opts);
  user(c, 'hi', start, 'a', 'Gemini-3-Flash');
  user(c, 'hi', start, 'b', 'gemini-3-flash-private-alias');
  assert.deepEqual(summary(c).yearbook.models.legend.sort(), ['Gemini', 'Gemini 3 Flash']);
  assert.equal(c.events[0].sku, undefined);
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'aar-model-')), 'models.aar');
  t.after(() => fs.rmSync(path.dirname(file), { recursive: true, force: true }));
  fs.writeFileSync(file, pack(segment(c)));
  const data = merge(unpack(file));
  assert.deepEqual(summarize(data, opts).yearbook.models, summary(c).yearbook.models);
  assert.doesNotMatch(JSON.stringify(data), /private-alias/);
  c.events[0].variant = 'gemini-3-flash-private-alias';
  assert.throws(() => pack(segment(c)));
});

test('Antigravity model codenames stay distinct across reasoning levels without inventing rates', () => {
  const c = collector('antigravity', opts);
  for (const model of ['gemini-4-neon-high', 'gemini-4-neon-medium', 'gemini-4-carbon-medium',
    'gemini-4-hydrogen-tiered-high', 'gemini-4-hydrogen-low', 'gemini-helium-medium'])
    user(c, 'hello', start, 'a', model);
  const { legend, annual } = summary(c).yearbook.models;
  assert.deepEqual(legend, ['Gemini 4 Hydrogen', 'Gemini 4 Neon', 'Gemini 4 Carbon', 'Gemini Helium']);
  assert.deepEqual(annual.values, [2, 2, 1, 1]);
  assert.ok(c.events.every(e => !e.sku));
  assert.doesNotThrow(() => pack(segment(c)));
});

test('unlabeled months neither shift courtesy windows nor dilute their rates', () => {
  const c = collector('codex', opts);
  for (const month of [0, 3, 8, 11]) {
    for (let i = 0; i < 100; i++) {
      const e = user(c, month === 8 && i < 10 ? '谢谢' : '继续', Date.UTC(2026, month, 1) + i);
      if (i >= 20 || month === 0 || month === 11) delete e.signals;
    }
  }
  const trend = summary(c).yearbook.language.trend;
  assert.equal(trend.clear, true);
  assert.deepEqual(trend.windows.map((w) => [w.n, w.total, w.rate]), [[20, 100, 0], [20, 100, 0.5]]);
});

test('a device with unattributed messages cannot erase a token-only model chart', () => {
  const c = collector('codex', opts);
  const d = collector('claude-code', opts);
  for (let i = 0; i < 10; i++)
    c.usage({ sid: 's', key: String(i), at: start + i, tokens: 50, model: 'gpt-5.4' });
  c.usage({ sid: 's', key: 'u', at: start, tokens: 5000 });
  for (let i = 0; i < 100; i++) user(d, '继续', start + i);
  const models = summary(c, d).yearbook.models;
  assert.deepEqual(models, summary(c).yearbook.models);
  assert.equal(models.unit, 'tokens');
  assert.equal(models.months[0].leader, 'GPT-5.4');
  assert.equal(models.annual.known, 500);
  user(d, '继续', start + 100, 's', 'gpt-5.5');
  assert.equal(summary(c, d).yearbook.models.unit, 'messages');
});

test('unmeasured lengths do not count as terse messages', () => {
  const c = collector('codex', opts);
  for (let i = 0; i < 20; i++) {
    const e = user(c, '好', start + i);
    if (i >= 3) e.chars = 0;
  }
  const s = summary(c);
  assert.equal(s.rhythm.short, 3);
  assert.equal(s.yearbook.typing.n, 3);
  assert.ok(require('../src/report/story.cjs').moments(s).some((m) => m.topic === '惜字如金'));
});

test('Cosmos achievements count distinct active days, including a seven-day comeback', () => {
  const c = collector('codex', opts);
  for (let i = 0; i < 24; i++) user(c, 'hello', start + i * 1000, i < 20 ? 'a' : 'b' + i);
  user(c, 'hello', start + 7 * 86400000 + 19000, 'a');
  const awards = summary(c).yearbook.awards;
  assert.deepEqual(awards.map(({ hits, n }) => [hits, n]), [[1, 2], [1, 2], [1, 2], [1, 2]]);
});
