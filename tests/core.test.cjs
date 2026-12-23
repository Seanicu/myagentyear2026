const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { gzipSync, gunzipSync } = require('node:zlib');
const { collect, collector } = require('../src/inputs/index.cjs');
const { pack, merge, unpack } = require('../src/merge.cjs');
const { summarize } = require('../src/metrics.cjs');
const { story } = require('../src/report/story.cjs');
const { features } = require('../src/core.cjs');
const { options } = require('../src/cli.cjs');
const opts = {
  year: 2026,
  from: Date.UTC(2025, 11, 31),
  to: Date.UTC(2027, 0, 2),
  now: Date.UTC(2027, 0, 1),
  zone: 'UTC',
  local: true,
  quotes: true,
};
const iso = (d) => '2026-12-' + d + ':00Z';
const at = (s) => Date.parse(iso(s));
const secret = 'private-canary.abc';
function tmp(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aar-'));
  t.after(() => fs.rmSync(root, { force: true, recursive: true }));
  return (name, data) => {
    const file = path.join(root, name);
    fs.writeFileSync(file, Array.isArray(data) ? data.map((row) => JSON.stringify(row)).join('\n') : data);
    return file;
  };
}
const summary = (data) => summarize(merge([data]), opts);
const codex = (type, payload, t = iso('01T10:00')) => ({ type, payload, timestamp: t });
const meta = codex('session_meta', { id: 'session', source: 'vscode' });
const msg = codex('event_msg', { type: 'user_message', message: '还有呢？' });
const tokens = (total, delta, t) =>
  codex(
    'event_msg',
    {
      type: 'token_count',
      info: {
        total_token_usage: { total_tokens: total, cached_input_tokens: 10 },
        last_token_usage: { total_tokens: delta },
      },
    },
    t,
  );
test('Codex prefers user_message, removes cumulative repeats and includes child usage only', async (t) => {
  const f = tmp(t);
  const first = [
    meta,
    codex('turn_context', { model: 'gpt-5.4', turn_id: '1' }),
    codex('response_item', {
      type: 'message',
      role: 'user',
      content: [{ type: 'input_text', text: '还有呢？' }],
    }),
    msg,
    tokens(100, 100),
    tokens(100, 100),
    tokens(225, 125),
    tokens(10, 10),
    tokens(15, 5),
  ];
  const file = f('real.jsonl', first),
    archive = f('copy.jsonl.gz', gzipSync(fs.readFileSync(file)));
  const sub = f('child.jsonl', [
    codex('session_meta', { id: 'child', source: { subagent: {} } }),
    msg,
    tokens(99, 99),
  ]);
  const data = await collect({ codex: [file, archive, sub] }, opts),
    s = summary(data);
  assert.equal(s.users, 1);
  assert.equal(s.tokens, 329);
  assert.equal(s.known, 1);
  assert.equal(s.models[0][0], 'GPT-5.4');
  assert.equal(s.duplicates, 4);
  assert.equal(s.work.byRole.subagent, 99);
  assert.equal(s.stats.codex.issues.reset, 2);
  assert.equal(data.phrases.size, 1);
});
test('cross-year baseline, damaged line and injected text excluded', async (t) => {
  const file = tmp(t)('a.jsonl', [
    meta,
    tokens(90, 90, '2025-12-31T23:59:00Z'),
    tokens(120, 30),
    codex('response_item', {
      role: 'user',
      type: 'message',
      content: [{ type: 'input_text', text: '<environment_context>xyz' }],
    }),
    codex('response_item', {
      role: 'user',
      type: 'message',
      content: [{ type: 'input_text', text: '先不要改代码' }],
    }),
  ]);
  fs.appendFileSync(file, '\n{truncated');
  const s = summary(await collect({ codex: [file] }, opts));
  assert.equal(s.tokens, 30);
  assert.equal(s.users, 1);
  assert.equal(s.behaviors[0].id, 'plan');
  assert.equal(s.stats.codex.issues.invalid, 1);
  assert.equal((await collect({ codex: [file] }, { ...opts, exclude: 'session' })).events.length, 0);
});
test('Claude deduplicates response fragments, tool results, summaries, sidechains', async (t) => {
  const u = {
    type: 'user',
    sessionId: 'A',
    timestamp: iso('01T10:00'),
    uuid: 'human',
    message: { role: 'user', content: '还有呢？' },
  };
  const a = {
    ...u,
    type: 'assistant',
    uuid: 'a',
    message: {
      role: 'assistant',
      id: 'm1',
      model: 'claude-sonnet-4-6',
      usage: {
        input_tokens: 40,
        cache_read_input_tokens: 100,
        cache_creation_input_tokens: 90,
        output_tokens: 6,
      },
    },
  };
  const f = tmp(t)('claude.jsonl', [
    u,
    a,
    { ...a, uuid: 'a2' },
    { ...u, uuid: 'b', isCompactSummary: true },
    { ...u, uuid: 'c', isSidechain: true },
    { ...u, uuid: 'd', message: { role: 'user', content: [{ type: 'tool_result' }] } },
  ]);
  const r = await collect({ 'claude-code': [f] }, opts);
  const s = summary(r);
  assert.equal(s.users, 1);
  assert.equal(s.usage, 1);
  assert.equal(s.tokens, 236);
  assert.deepEqual(s.models, [['Claude Sonnet', 1]]);
  assert.equal(summary(merge([{ events: r.events, stats: r.stats }])).users, 1);
});
function segment(source, rows) {
  const ctx = collector(source, opts);
  for (const [key, t, sid = 'session', model = 'gpt-5.4'] of rows)
    ctx.user({ key, at: at(t), sid, model, text: key === 'A' ? secret : '还有呢？' });
  return { events: ctx.events, stats: { [source]: { files: 1, issues: {} } } };
}
test('three machines: 5 messages, 3 days, 19 minutes, import order independent', () => {
  const mac = segment('codex', [
    ['A', '01T10:00'],
    ['B', '01T10:03'],
  ]);
  const laptop = segment('codex', [
    ['A', '01T10:00'],
    ['B', '01T10:03'],
    ['C', '02T09:00'],
  ]);
  const pc = segment('claude-code', [
    ['D', '01T10:04', 's', ''],
    ['E', '03T22:00', 's', ''],
  ]);
  const merged = merge([mac, laptop, pc]);
  assert.deepEqual(merged.events, merge([pc, laptop, mac, pc]).events);
  const s = summarize(merged, opts);
  assert.deepEqual([s.users, s.days, s.longest, s.minutes[1], s.known, s.winner], [5, 3, 3, 19, 3, false]);
  assert.deepEqual(s.firstHours, [
    [6, 2],
    [18, 1],
  ]);
  assert.equal(s.duplicates, 2);
  assert.equal(story(s).favorite, false);
  assert.deepEqual(story(s).rankings,[['GPT-5.4',3]]);
});
test('conflicting timestamps with a shared id are quarantined', () => {
  const a = segment('codex', [['A', '01T10:00']]),
    b = segment('codex', [['A', '02T10:00']]);
  const s = merge([a, b]);
  assert.equal(s.conflicts, 1);
  assert.equal(s.events.length, 0);
});
test('portable archive strips private strings, handles encryption and rejects tampering', (t) => {
  const write = tmp(t),
    s = segment('codex', [['A', '01T10:00']]);
  s.events[0].private = secret;
  const raw = pack(s);
  assert(!gunzipSync(raw.subarray(4)).toString().includes(secret));
  const encrypted = pack(s, 'example password'),
    file = write('demo.aar', encrypted);
  assert.equal(unpack(file, 'example password')[0].events.length, 1);
  assert.throws(() => unpack(file, 'wrong password'));
  encrypted[51] ^= 2;
  assert.throws(() => unpack(write('tamper.aar', encrypted), 'example password'));
  assert.throws(() => pack({ ...s, events: [{ ...s.events[0], model: secret }] }));
});
test('timezone and New Year cutoff recomputed on imported events', () => {
  const data = merge([
    segment('codex', [
      ['A', '31T23:59'],
      ['B', '31T15:59'],
    ]),
  ]);
  assert.deepEqual(summarize(data, opts).minutes, [3, 6, 11]);
  assert.equal(summarize(data, { ...opts, zone: 'Asia/Shanghai' }).users, 1);
  assert.equal(summarize(data, { ...opts, zone: 'Asia/Shanghai' }).minutes[1], 1);
});
test('official exports keep human entries and usage distinct', async (t) => {
  const f = tmp(t);
  const op = f(
    'open.json',
    JSON.stringify({
      messages: [
        {
          info: { role: 'user', id: 'a', sessionID: 'a', time: { created: at('01T10:00') } },
          parts: [
            { type: 'text', text: 'hello' },
            { type: 'text', text: secret, synthetic: true },
          ],
        },
        {
          info: {
            role: 'assistant',
            id: 'b',
            sessionID: 'a',
            parentID: 'a',
            modelID: 'gpt-5.4',
            time: { created: at('01T10:01') },
            tokens: { total: 23 },
          },
        },
      ],
    }),
  );
  const vs = f(
    'vs.json',
    JSON.stringify({
      requests: [{ timestamp: at('01T09:00'), message: { text: 'hi' } }, { message: 'not dated' }],
    }),
  );
  const gm = f(
    'gm.json',
    JSON.stringify({
      sessionId: 's',
      messages: [
        { id: 'u', timestamp: at('01T08:00'), type: 'user', content: [{ text: 'hi' }] },
        { id: 'g', timestamp: at('01T08:01'), type: 'gemini', model: 'gemini-2.5', tokens: { total: 17 } },
      ],
    }),
  );
  const s = summary(await collect({ opencode: [op], copilot: [vs], gemini: [gm] }, opts));
  assert.equal(s.users, 3);
  assert.equal(s.known, 2);
  assert.equal(s.tokens, 40);
  assert.equal(s.chars, 5);
  assert.equal(s.stats.copilot.issues.invalid, 1);
});
test('SQLite read only, child sessions ignored, CC Switch never increments native total', async (t) => {
  const { DatabaseSync } = require('node:sqlite'),
    file = tmp(t)('test.db', '');
  const db = new DatabaseSync(file);
  db.exec(
    "create table session(id,parent_id); insert into session values('S',null),('C','S'); create table message(id,session_id,time_created,data);create table part(id,message_id,data);create table proxy_request_logs(request_id,created_at,status_code,input_tokens,output_tokens,app_type,data_source,total_cost_usd);",
  );
  const put = db.prepare('insert into message values(?,?,?,?)');
  put.run('u', 'S', at('01T10:00'), JSON.stringify({ role: 'user' }));
  put.run(
    'a',
    'S',
    at('01T10:01'),
    JSON.stringify({ role: 'assistant', modelID: 'gpt-5.4', parentID: 'u', tokens: { total: 15 } }),
  );
  put.run('c', 'C', at('01T10:00'), JSON.stringify({ role: 'assistant', tokens: { total: 1000 } }));
  db.prepare('insert into part values(?,?,?)').run('p', 'u', JSON.stringify({ type: 'text', text: 'hello' }));
  db.prepare('insert into proxy_request_logs values(?,?,?,?,?,?,?,?)').run(
    'q',
    at('01T10:00') / 1000,
    200,
    10,
    5,
    'opencode',
    'proxy',
    '0.1200',
  );
  db.close();
  const before = fs.readFileSync(file);
  const s = summary(await collect({ opencode: [file], 'cc-switch': [file] }, opts));
  assert.equal(s.users, 1);
  assert.equal(s.tokens, 15);
  assert.equal(s.known, 1);
  assert.equal(s.audits['opencode/proxy'].micros, 120000);
  assert.deepEqual(fs.readFileSync(file), before);
});
test('scope, quotes, output controls and negative wording', () => {
  assert.throws(() => options(['run']));
  assert.throws(() => options(['demo', '--name', '<svg>']));
  assert.throws(() => options(['run', '--sources', 'codex', '--quotes']));
  assert.throws(() => options(['run', '--sources', 'codex', '--share-paid']));
  assert.deepEqual(features('这次不用跑测试'), []);
  assert.deepEqual(features('先分析再做'), ['plan']);
});
test('DSH, Antigravity and Qoder keep only native human input and recorded usage', async (t) => {
  const f = tmp(t);
  const ds = [
    { type: 'header', id: 'd', seedLength: 1 },
    { type: 'user/message', seq: 1, data: { id: 'old', content: 'old' }, time: at('01T08:59') },
    {
      type: 'user/message',
      time: at('01T09:00'),
      seq: 2,
      data: { id: 'u', source: { kind: 'user' }, content: [{ type: 'text', text: '还有呢？' }] },
    },
    {
      type: 'assistant/message',
      seq: 3,
      time: at('01T09:01'),
      data: {
        message: { id: 'a', source: { model: 'deepseek-flash' } },
        usage: { inputTokens: 8, cacheReadTokens: 7, outputTokens: 4 },
      },
    },
  ];
  const z = require('node:zlib').zstdCompressSync;
  const deepseek = z
    ? f('session.v4.jsonl.zstd', Buffer.concat(ds.map((e) => z(JSON.stringify(e) + '\n'))))
    : f('session.v4.jsonl', ds);
  const agy = f('transcript.jsonl', [
    { type: 'USER_INPUT', step_index: 0, created_at: iso('01T09:02'), content: 'hello' },
    {
      type: 'PLANNER_RESPONSE',
      step_index: 1,
      created_at: iso('01T09:03'),
      status: 'DONE',
      model: 'Gemini 3 Flash',
      input_tokens: 10,
      output_tokens: 2,
    },
  ]);
  const qoder = f('qoder.jsonl', [
    {
      type: 'user',
      timestamp: iso('01T09:04'),
      sessionId: 's',
      uuid: 'q',
      message: { role: 'user', content: 'hello' },
    },
  ]);
  const s = summary(await collect({ deepseek: [deepseek], antigravity: [agy], qoder: [qoder] }, opts));
  assert.equal(s.users, 3);
  assert.equal(s.tokens, 31);
  assert.equal(s.known, 2);
});
test('legacy Codex turn_context after fallback attaches to sanitized event', async (t) => {
  const f = tmp(t)('a.jsonl', [
    meta,
    codex('response_item', {
      type: 'message',
      role: 'user',
      content: [{ type: 'input_text', text: '你好🌍' }],
    }),
    codex('turn_context', { turn_id: 'task', model: 'gpt-5.4' }),
  ]);
  const data = await collect({ codex: [f] }, opts);
  const s = summary(data);
  assert.equal(s.chars, 3);
  assert.equal(s.known, 1);
  assert(!JSON.stringify(data.events).includes('你好'));
});
test('only earlier and later samples of the same client may be compared', () => {
  const ctx = collector('codex', opts);
  for (let i = 0; i < 40; i++)
    ctx.user({
      at: Date.UTC(2026, i < 20 ? 0 : 7, 1 + (i % 20)),
      sid: 's' + i,
      key: 'e' + i,
      text: i < 20 ? '求帮助' : '先给方案',
    });
  const data = { events: ctx.events, stats: { codex: ctx.stats } };
  const s = summary(data);
  assert.equal(s.evolution.label, '先看方案');
  assert.equal(s.evolution.change, 1);
  assert.equal(summary({ ...data, events: data.events.slice(0, 39) }).evolution, null);
});
test('missing or unsafe fields in an import are not displayed', () => {
  const data = segment('other', [['A', '01T10:00']]);
  data.events[0].tags = ['<script>'];
  assert.throws(() => pack(data));
  assert.throws(() => options(['run', '--sources', 'codex', '--tz', '<style>']));
});

test('Codex roles add work without counting prompts, inherited history or excluded threads', async t => {
  const file = tmp(t);
  const roles = [
    ['fork', { forked_from_id: 'session' }],
    ['agent', { agent_role: 'reviewer' }],
    ['subagent', { source: { sub_agent: {} } }],
    ['exec', { source: 'exec' }],
    ['automation', { source: 'automation' }],
    ['excluded', { source: 'automation' }],
  ];
  const files = roles.map(([id,fields]) => file(id+'.jsonl', [
    codex('session_meta', { id, ...fields }, iso('02T09:00')),
    ...(id === 'fork' ? [tokens(100,100)] : []),
    codex('response_item', {type:'message', role:'user', content:'先给方案'}),
    codex('event_msg', {type:'user_message', message:'最后修改'}, iso('02T11:00')),
    tokens(id === 'fork' ? 125 : 25,25,iso('02T11:00')),
  ]));
  const extra = await collect({codex:files},{...opts,exclude:'excluded'});
  const s = summary(extra);
  assert.deepEqual([s.users,s.days,s.sessions,s.work.extraSessions,s.work.days,s.tokens],[0,0,0,5,1,125]);
  assert.equal(extra.phrases.size,0);
  assert.equal(s.work.unknown,125);
  assert.equal(story(s).onlyUsage,true);
  for(const [role] of roles.slice(0,5)) assert.equal(s.work.byRole[role],25);
  const main = await collect({codex:[file('main.jsonl',[meta,msg,tokens(100,100)])]},opts);
  const joint = summarize(merge([main,extra,extra]),opts);
  assert.deepEqual([joint.users,joint.days,joint.tokens,joint.work.quietDays,joint.work.quietTokens],[1,1,225,1,125]);
  assert.equal(joint.work.months[11],225);
  assert.equal(story(joint).billing.tokens,'225');
});
test('Codex snapshots split once, preserve partial coverage and survive pack round trip',async t=>{
  const file=tmp(t);
  const snapshot=(input,output,cache,reasoning)=>codex('event_msg',{type:'token_count',info:{
    total_token_usage:{input_tokens:input,output_tokens:output,cached_input_tokens:cache,reasoning_output_tokens:reasoning}
  }});
  const data=await collect({codex:[file('split.jsonl',[meta,msg,
    snapshot(40,10,30,4),snapshot(40,10,30,4),snapshot(90,30,65,15),tokens(130,10)
  ])]},opts);
  const {work:w}=summary(data);
  assert.deepEqual([w.input,w.output,w.cached,w.reasoning,w.unknown],[90,30,65,15,10]);
  assert.deepEqual([w.cacheBase,w.reasoningBase],[90,30]);
  const packed=unpack(file('round.aar',pack(data)));
  assert.deepEqual(summarize(merge([...packed,data]),opts).work,w);
  const legacy = structuredClone(data);
  for (const e of legacy.events) {delete e.parts;delete e.role;}
  assert.deepEqual(summarize(merge([legacy,data]),opts).work,w);
  const invalid=structuredClone(data);
  invalid.events.find(e=>e.parts).parts.cached=400;
  assert.throws(()=>pack(invalid));
});
test('midnight, returning threads and brief messages produce distinct highlights without text analysis',()=>{
  const d=segment('codex',[
    ['a','01T23:57','A',''],['b','02T00:03','A',''],['c','02T10:01','B',''],['d','04T10:03','A','']
  ]);
  for(const e of d.events){e.analyzed=false;e.tags=[];}
  const s=summary(d),r=s.rhythm;
  assert.deepEqual([r.midnight,r.mostDays,r.widest.sessions,r.oneShot,r.median,r.late],[1,3,2,1,2,2]);
  assert.equal(story(s).phrase.title,'聊到明天');
  assert.equal(story(s).hasModels,false);
  assert.equal(s.textCount,0);
});

test('local dictionary handles negations, code, URLs and bilingual actions, portable IDs only',t=>{
  const {classify}=require('../src/language.cjs');
  const words=classify('不要部署，please explain the layout. https://example.com/code `测试`');
  assert.deepEqual(words,{topics:['design','learn'],verbs:['explain'],prompts:[]});
  const ctx=collector('codex',opts);
  ctx.user({key:'a',sid:'a',at:at('01T10:00'),text:'分析界面 '+secret});
  const data={events:ctx.events,stats:{codex:ctx.stats}};
  const archive=pack(data);
  assert.ok(!gunzipSync(archive.subarray(4)).includes(secret));
  assert.deepEqual(summary(unpack(tmp(t)('words.aar',archive))[0]).language,summary(data).language);
  data.events[0].words.topics.push(secret);
  assert.throws(()=>pack(data));
});

test('local vocabulary uses deduplicated messages, quarterly TF-IDF, and message-level pairs',t=>{
  const ctx=collector('codex',opts);
  for(let i=0;i<6;i++)ctx.user({
    sid:'s'+i,key:'k'+i,at:Date.UTC(2026,i<3?0:5,i+1),
    text:'zebracorn 测试 测试 '+(i<3?'数据库':'可视化')+' https://redacted.test/secret'
  });
  const data={events:ctx.events,stats:{codex:ctx.stats}};
  const v=summarize(merge([data,data]),opts).vocabulary;
  assert.equal(v.n,6);
  assert.equal(v.frequent[0].count,12);
  assert.equal(v.frequent[0].messages,6);
  assert.equal(v.frequent[0].months[0],6);
  assert.deepEqual(v.seasons.map(q=>q.map(x=>x.word)),[['数据库'],['可视化'],[],[]]);
  assert.equal(v.cooccurrence[0].count,6);
  assert.ok(Math.abs(v.seasons[0][0].score-Math.log(3/2)/4)<1e-8);
  assert.ok(!JSON.stringify(v).includes('redacted'));
  const b=pack(data);
  assert.ok(!gunzipSync(b.subarray(4)).includes('zebracorn'));
  assert.equal(summary(unpack(tmp(t)('data.aar',b))[0]).vocabulary,undefined);
});
