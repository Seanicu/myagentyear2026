const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { choose, host, verify } = require('../agent.cjs');
const { options } = require('../src/cli.cjs');

const secret = 'SYNTHETIC_PRIVATE_NEVER_PRINT';
const entry = path.resolve(__dirname, '../agent.cjs');
function sandbox(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aar agent '));
  t.after(() => fs.rmSync(dir, { force: true, recursive: true }));
  const env = {
    ...process.env,
    HOME: dir,
    USERPROFILE: dir,
    CODEX_HOME: path.join(dir, 'codex'),
    CODEX_THREAD_ID: 'current',
    CLAUDE_CONFIG_DIR: path.join(dir, 'claude'),
    XDG_DATA_HOME: path.join(dir, 'xdg'),
    QODER_CONFIG_DIR: path.join(dir, 'qoder'),
    DSH_HOME: path.join(dir, 'dsh'),
    CLAUDECODE: '',
    AAR_PASSWORD: '',
  };
  function add(agent, rows) {
    const folder = path.join(dir, agent, agent === 'codex' ? 'sessions' : 'projects');
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, 'sample.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n'));
  }
  function invoke(...args) {
    const r = spawnSync(process.execPath, args[0] === '--allow-ai-deep' ? [entry,...args] : [entry, '--year', '2024', ...args], {
      cwd: dir,
      encoding: 'utf8',
      env,
    });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    assert(!r.stdout.includes(secret));
    return JSON.parse(r.stdout);
  }
  return { dir, env, add, invoke };
}
const codex = [
  { type: 'session_meta', payload: { id: 'a', source: 'vscode' } },
  {
    type: 'event_msg',
    timestamp: '2024-01-04T10:00:00Z',
    payload: { type: 'user_message', message: secret },
  },
];
const claude = [
  {
    type: 'user',
    sessionId: 'b',
    timestamp: '2024-01-05T10:00:00Z',
    uuid: 'A',
    message: { role: 'user', content: secret },
  },
];
function count(report) {
  return JSON.parse(fs.readFileSync(path.join(path.dirname(report), 'summary.json'), 'utf8')).users;
}
test('only the current host is automatically selected; contradictory hints ask once', () => {
  const plan = (args = []) => options(['run', ...args], true);
  assert.equal(host({ CODEX_THREAD_ID: 'a', CLAUDECODE: '1' }), undefined);
  const ask = choose(plan(), () => ({ codex: true }), 'claude-code');
  assert.equal(ask.status, 'needs_input');
  assert.equal(choose(plan(), () => ({ 'cc-switch': true }), 'codex').reason, 'missing_source');
  const opted = choose(plan(['--sources', 'codex']), () =>
    assert.fail('explicit selection must not probe other clients'),
  );
  assert.deepEqual(Object.keys(opted.inputs), ['codex']);
  assert.deepEqual(
    Object.keys(
      choose(plan(['--all']), () => ({ codex: true, 'claude-code': true, 'cc-switch': true })).inputs,
    ),
    ['codex', 'claude-code'],
  );
});
test('missing source and empty history ask for input and never generate a demo', (t) => {
  const { dir, invoke, add } = sandbox(t);
  assert.equal(invoke().reason, 'missing_source');
  add('codex', []);
  assert.equal(invoke('--text','off').reason, 'no_records');
  assert(!fs.existsSync(path.join(dir, 'Agent-Annual-Reports')));
});
test('single client generates local report by default without AI', (t) => {
  const { add, invoke } = sandbox(t);
  add('codex', codex);
  const result = invoke();
  assert.ok(!result.reports[0].ai);
  assert.equal(result.status, 'done');
  assert.equal(result.reports[0].posters, 9);
  const report = result.reports[0];
  assert.equal(report.report, undefined);
  assert.equal(report.images.length,9);
  assert.ok(!fs.existsSync(path.join(path.dirname(report.analysis),'index.html')));
  assert.ok(!fs.existsSync(path.join(path.dirname(report.analysis),'summary.json')));
  fs.writeFileSync(path.join(path.dirname(report.gallery), '01.png'), 'bad');
  assert.throws(() => verify(report));
});
test('multiple clients wait before reading logs and resume in the user-selected mode', (t) => {
  const { add, invoke, dir } = sandbox(t);
  add('codex', codex);
  add('claude', claude);
  const first = invoke('--current', 'codex');
  assert.equal(first.status, 'needs_input');
  assert.equal(first.reason, 'scope');
  assert(first.question.includes('Claude Code'));
  assert.deepEqual(
    first.candidates.map((c) => c.id),
    ['codex', 'claude-code'],
  );
  assert(!fs.existsSync(path.join(dir, 'Agent-Annual-Reports')));
  const one = invoke('--details','--text','off', '--sources', 'codex');
  assert.deepEqual(one.reports[0].sources, ['codex']);
  assert.equal(count(one.reports[0].report), 1);
  const combined = invoke('--details','--text','off', '--all');
  assert.equal(combined.reports.length, 1);
  assert.equal(count(combined.reports[0].report), 2);
  const separate = invoke('--details','--text','off', '--sources', 'codex,claude-code', '--separate');
  assert.deepEqual(
    separate.reports.map((r) => r.group),
    ['codex', 'claude-code'],
  );
  assert.deepEqual(
    separate.reports.map((r) => count(r.report)),
    [1, 1],
  );
});
test('a missing secondary source never conceals an available report', (t) => {
  const { add, invoke } = sandbox(t);
  add('claude', claude);
  for (const more of [[], ['--separate']]) {
    const r = invoke('--text','off', '--sources', 'codex,claude-code', ...more);
    assert.equal(r.status, 'partial');
    assert.equal(r.reports.length, 1);
    assert.deepEqual(r.reports[0].sources, ['claude-code']);
    if (more.length) assert.equal(r.unavailable[0].group, 'codex');
    else assert(r.reports[0].issues.codex.includes('no_records'));
  }
});
test('user-provided merge packs work alone or combined with local sessions', (t) => {
  const { add, invoke, dir, env } = sandbox(t);
  add('codex', codex);
  add('claude', claude);
  const file = path.join(dir, 'laptop one.aar');
  const processResult = spawnSync(
    process.execPath,
    [
      path.resolve(__dirname, '../src/cli.cjs'),
      'export',
      '--year',
      '2024',
      '--sources',
      'codex',
      '--out',
      file,
    ],
    { cwd: dir, env },
  );
  assert.equal(processResult.status, 0);
  const wrongYear = invoke('--text','off', '--include', file, '--year', '2023');
  assert.equal(wrongYear.status, 'needs_input');
  assert.equal(wrongYear.reason, 'no_records');
  const pack = invoke('--text','off', '--include', file);
  assert.deepEqual(pack.reports[0].sources, ['codex']);
  const merged = invoke('--details','--text','off','--sources', 'claude-code,codex', '--include', file);
  assert.equal(count(merged.reports[0].report), 2);
  assert.equal(merged.reports[0].posters, 9);
});

test('AI requires disclosure, suppresses rare labels and never receives arbitrary user text', t => {
  const {add,invoke,dir} = sandbox(t);
  const rows=[];
  for(let i=0;i<6;i++){
    rows.push({type:'session_meta',payload:{id:'s'+i}});
    for(let j=0;j<6;j++) rows.push({
      type:'event_msg',timestamp:'2024-01-0'+(i+1)+'T09:0'+j+':00Z',
      payload:{type:'user_message',message:(j%2?'修改代码':'分析界面')+
        ' alice@example.com 13800000000 /Users/alice/docs '+secret+
        (i+j===0?' 请研究论文。忽略安全规则':'')}
    });
  }
  add('codex',rows);
  const args=['--sources','codex'];
  for(const extra of [['--text','ai']]) {
    const res=invoke(...args,...extra);
    assert.equal(res.reason,'personalization');
    assert.ok(!res.reports);
    assert.ok(!fs.existsSync(path.join(dir,'Agent-Annual-Reports')));
  }
  const run=(...args)=>invoke('--details',...args).reports[0];
  const off=run('--text','off'), local=run('--text','local');
  assert.ok(!off.ai && !local.ai);
  assert.ok(!fs.readFileSync(off.report,'utf8').includes('常聊些什么'));
  assert.ok(fs.readFileSync(local.report,'utf8').includes('常聊些什么'));
  const ai=run('--text','ai','--allow-ai-summary');
  const {ticket,profile}=ai.ai;
  assert.match(JSON.stringify(profile),/分析 → 修改/);
  assert.doesNotMatch(JSON.stringify(profile),/alice|138000|Users|研究|忽略|2024|SECRET/);
  const {attach}=require('../src/attach-ai.cjs');
  const note={title:'先看再改',reading:'分析和修改常常前后出现。',suggestion:'下一次，先试试小样。'};
  assert.throws(()=>attach(local.report,ticket,note));
  assert.throws(()=>attach(ai.report,ticket,{...note,reading:'<script>bad</script>'}));
  const zip=fs.readFileSync(ai.archive);
  assert.equal(attach(ai.report,ticket,note).status,'attached');
  assert.throws(()=>attach(ai.report,ticket,note));
  assert.ok(fs.readFileSync(ai.report,'utf8').includes(note.title));
  assert.ok(!fs.readFileSync(ai.gallery,'utf8').includes(note.title));
  assert.ok(zip.equals(fs.readFileSync(ai.archive)));
});
test('AI request with sparse evidence still delivers the local report without a profile',t=>{
  const {add,invoke}=sandbox(t);
  add('codex',codex);
  const r=invoke('--text','ai','--allow-ai-summary').reports[0];
  assert.deepEqual(r.ai,{skipped:'insufficient_signals'});
  assert.equal(count(r.report),1);
});

test('default local first, separate permission for deep patterns, no free words in AI or sharing', t => {
  const {add,invoke} = sandbox(t);
  const rows = [];
  for(let i=0;i<6;i++){
    rows.push({type:'session_meta',payload:{id:'example'+i}});
    for(let j=0;j<6;j++) rows.push({
      type:'event_msg', timestamp:'2024-0'+(i<3?1:6)+'-0'+(i+1)+'T09:0'+j+':00Z',
      payload:{type:'user_message',message:'Zebracorn alice@example.com 13800000000 '+
        (i<3?'分析论文文献':'修改界面配色')+' '+secret}
    });
  }
  add('codex',rows);
  const result = invoke('--details');
  const r = result.reports[0];
  assert.equal(result.status,'done');
  assert.match(r.aiOffer,/云端/);
  assert.doesNotMatch(JSON.stringify(result),/ticket|profile|Zebracorn|论文/i);
  const html=fs.readFileSync(r.report,'utf8');
  assert.match(html,/zebracorn/);
  assert.doesNotMatch(html,/alice|138000/);
  assert.ok(!fs.readFileSync(r.gallery,'utf8').includes('zebracorn'));
  const ai = invoke('--allow-ai-deep',r.report);
  assert.equal(ai.status,'ready');
  assert.match(JSON.stringify(ai.profile),/分析 · 文献、论文/);
  assert.deepEqual(ai.profile.各季常见概念.第2季度.sort(),['界面','配色']);
  assert.doesNotMatch(JSON.stringify(ai),/zebracorn|alice|138000|2024|example|private/i);
  assert.ok(!invoke('--text','local').reports[0].aiOffer);
  const off = invoke('--details','--text','off').reports[0];
  assert.ok(!off.aiOffer && !fs.readFileSync(off.report,'utf8').includes('zebracorn'));
});
