const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { unpack, pack, merge } = require('../src/merge.cjs');
const { reconcile } = require('../src/reconciliation.cjs');
const { options } = require('../src/cli.cjs');

test('guided cross-device export, WorkBuddy, encrypted terms and repeated imports', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aar-transfer-'));
  t.after(() => fs.rmSync(root,{recursive:true,force:true}));
  const env = { ...process.env, HOME:root, USERPROFILE:root, CODEX_HOME:path.join(root,'codex'),
    CLAUDE_CONFIG_DIR:path.join(root,'claude'), XDG_DATA_HOME:root, QODER_CONFIG_DIR:root,
    DSH_HOME:path.join(root,'dsh'), AAR_PASSWORD:'synthetic-test-password' };
  const invoke = (...args) => {
    const r = spawnSync(process.execPath,[path.resolve(__dirname,'../agent.cjs'), ...args, '--year','2024'],
      { env, cwd:root, encoding:'utf8' });
    assert.equal(r.status,0,r.stdout+r.stderr);
    assert.doesNotMatch(r.stdout,/zebracorn|blueberry|hiddencontext/);
    return JSON.parse(r.stdout);
  };
  const write = (name, rows) => {
    const file = path.join(root,name);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,rows.map(r=>JSON.stringify(r)).join('\n'));
  };
  const msg = (id, text) => ({type:'message',role:'user',sessionId:'wb',id,
    timestamp:Date.parse('2024-03-31T20:00:00Z'),content:[{type:'input_text',
    text:'<system-reminder>hiddencontext</system-reminder><user_query>'+text+'</user_query>'}]});
  const a = msg('a','zebracorn blueberry blueberry');
  write('.workbuddy/projects/project/wb.jsonl',[a,a,{...a,id:'x',role:'assistant'},
    {...a,id:'y',type:'function_call_result'}, {...a,id:'z',content:'<system-reminder>hiddencontext</system-reminder>'},
    msg('b','blueberry zebracorn'),msg('c','password=hiddencontext')]);
  write('.gemini/antigravity/brain/thread/transcript.jsonl',[
    {type:'USER_INPUT',step_index:0,created_at:'2024-01-01T12:00:00Z',content:'数据库'},
    {type:'PLANNER_RESPONSE',step_index:1,created_at:'2024-01-01T12:01:00Z',status:'DONE',
      input_tokens:12,output_tokens:4,model:'Gemini 3 Flash'}]);
  const codex = id => [{type:'session_meta',payload:{id,source:'vscode'}},
    {type:'event_msg',timestamp:'2024-04-03T10:00:00Z',payload:{type:'user_message',message:'blueberry zebracorn'}}];
  write('codex/sessions/rollout-a.jsonl',codex('a'));
  assert.equal(invoke('--export').reason,'export_scope');
  const plain = invoke('--export','--sources','workbuddy');
  assert.equal(plain.termMessages,0);
  assert.ok(unpack(plain.file)[0].events.every(e=>e.signals && !e.termBag));
  const rich = invoke('--export','--all','--with-terms','--encrypt');
  assert.equal(rich.status,'done');
  assert.equal(rich.encrypted,true);
  assert.deepEqual(rich.sources.sort(),['antigravity','codex','workbuddy']);
  assert.throws(()=>unpack(rich.file));
  const imported = unpack(rich.file,env.AAR_PASSWORD);
  assert.doesNotMatch(JSON.stringify(imported),/hiddencontext|user_query|zebracorn blueberry/);
  const event = imported[0].events.find(e=>e.source==='workbuddy');
  assert.deepEqual(event.termBag,['blueberry','blueberry','zebracorn']);
  assert.equal(event.chars, 'zebracorn blueberry blueberry'.length);
  assert.throws(()=>pack({...imported[0],events:[{...event,termBag:['<script>']}]}));
  write('codex/sessions/rollout-b.jsonl',codex('b'));
  const r = invoke('--sources','codex','--include',rich.file,'--include',rich.file,
    '--details','--tz','Asia/Shanghai','--text','local').reports[0];
  const s = JSON.parse(fs.readFileSync(path.join(path.dirname(r.report),'summary.json')));
  assert.equal(s.users,6);
  assert.equal(s.tokens,16);
  assert.equal(s.vocabulary.frequent.find(x=>x.word==='blueberry').count,5);
  assert.equal(s.vocabulary.cooccurrence[0].count,4);
  assert.equal(s.vocabulary.months[3],4);
  assert.equal(s.vocabulary.seasons[1].find(x=>x.word==='blueberry').count,5);
  assert.equal(r.reconciliation.segmented,5);
  assert.deepEqual(r.reconciliation.inputs.map(i=>[i.users,i.tokens,i.sessions,i.duplicates]),
    [[2,0,2,0],[4,16,2,2],[0,0,0,7]]);
  assert.match(fs.readFileSync(r.report,'utf8'),/合并核对/);
  assert.doesNotMatch(fs.readFileSync(r.gallery,'utf8'),/blueberry|zebracorn/);
  const together = path.join(root,'together');
  const cli = spawnSync(process.execPath,[path.resolve(__dirname,'../src/cli.cjs'),'merge',
    plain.file,rich.file,'--year','2024','--out',together],{cwd:root,env,encoding:'utf8'});
  assert.equal(cli.status,0,cli.stderr);
  const combined = path.join(together,'merged.aar');
  const reopened = merge(unpack(combined,env.AAR_PASSWORD));
  assert.equal(reopened.events.filter(e=>e.termBag).length,4);
  assert.equal(reopened.events.filter(e=>e.kind==='user').length,5);
  const off = invoke('--include',combined,'--text','off','--details','--lang','en').reports[0];
  assert.equal(off.reconciliation.segmented,0);
  assert.doesNotMatch(fs.readFileSync(off.report,'utf8'),/blueberry|zebracorn/);
  assert.match(fs.readFileSync(off.report,'utf8'),/Merge check/);
});

test('reconciliation excludes conflicts, distinguishes missing and inconsistent word bags', () => {
  const e = {source:'codex',kind:'user',id:'a',at:1,chars:5,session:'s',analyzed:true,tags:[]};
  const segment = changes => ({stats:{codex:{files:1,issues:{}}},events:[{...e,...changes}]});
  const a=segment({}), b=segment({termBag:['one']}), c=segment({termBag:['two']});
  assert.deepEqual(merge([a,b]).events[0].termBag,['one']);
  assert.equal(merge([c,b,a]).events[0].termBag,null);
  const parts=[a,b,segment({chars:7})];
  const audit=reconcile(parts.map((s,i)=>({input:i+1,segments:[s]})),merge(parts),()=>true);
  assert.equal(audit.conflicts,1);
  assert.equal(audit.duplicates,0);
  assert.equal(audit.users,0);
  assert.throws(()=>options(['export','--sources','codex','--text','off','--with-terms']));
});

test('default exports classify on the source, merge by session and keep words opt-in', async t => {
  const { generate } = require('../src/cli.cjs');
  const { summarize } = require('../src/metrics.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aar-flags-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'fixture.jsonl');
  const rows = ['a', 'a', 'b'].map((session, i) => ({
    time: '2026-01-04T12:00:00Z', id: 'msg-' + i, kind: 'user', session,
    text: '把按钮移到右边，验证结果 ZebraPrivate',
  }));
  fs.writeFileSync(file, rows.map(row => JSON.stringify(row)).join('\n'));
  const args = ['export', '--source', 'other=' + file, '--year', '2026'];
  const regular = options([...args, '--out', path.join(root, 'normal.aar')]);
  const old = options([...args, '--text', 'off', '--out', path.join(root, 'off.aar')]);
  const a = unpack((await generate(regular)).file);
  const b = unpack((await generate(old)).file);
  assert.ok(a[0].events.every(e => e.signals.uses.includes('design') && !e.termBag));
  assert.doesNotMatch(JSON.stringify(a), /ZebraPrivate|按钮|验证结果/i);
  assert.ok(b[0].events.every(e => !e.analyzed && !e.signals && !e.words && !e.termBag));
  for (const groups of [[...a, ...a], [...b, ...a], [...a, ...b]]) {
    const s = summarize(merge(groups), regular);
    assert.equal(s.users, 3);
    assert.deepEqual(s.yearbook.language.uses.find(x => x.id === 'design'),
      { id: 'design', messages: 3, sessions: 2 });
  }
});
