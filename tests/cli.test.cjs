const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path'),
  os = require('node:os'),
  fs = require('node:fs');
const { unzipSync } = require('../assets/runtime/fflate.cjs');
const { artwork } = require('../src/report/art.cjs');
const { story } = require('../src/report/story.cjs');
const { demo } = require('../src/demo.cjs');
const { summarize } = require('../src/metrics.cjs');
const { options } = require('../src/cli.cjs');
const { merge } = require('../src/merge.cjs');
const command = path.resolve(__dirname, '../src/cli.cjs');
const secret = 'DO_NOT_INCLUDE_X671';
function temp(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'annual-e2e-'));
  t.after(() => fs.rmSync(root, { force: true, recursive: true }));
  return root;
}
function run(dir, args, exit = 0) {
  const r = spawnSync(process.execPath, [command, ...args], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, AAR_PASSWORD: 'test-only-sample-key' },
  });
  assert.equal(r.status, exit, r.stderr);
  assert(!(r.stdout + r.stderr).includes(secret));
  return r;
}
function file(root, name) {
  return fs.readFileSync(path.join(root, name));
}
function inspect(root, dir, n, height = 1680) {
  const share = path.join(root, dir, 'share');
  const files = unzipSync(file(share, 'posters.zip'));
  assert.equal(Object.keys(files).length, n);
  for (const [name, bytes] of Object.entries(files)) {
    const b = file(share, name);
    assert(b.equals(bytes));
    assert.equal(b.readUInt32BE(16), 1080);
    assert.equal(b.readUInt32BE(20), height);
  }
  for (const folder of ['private', 'share']) {
    for (const name of fs.readdirSync(path.join(root, dir, folder))) {
      const b = file(root, path.join(dir, folder, name));
      assert(!b.includes(secret));
      assert(!b.includes('evil.test'));
      assert(!b.includes('CANDIDATE_'));
    }
  }
  const html = file(share, 'index.html').toString();
  assert(!html.includes('{{'));
  assert(html.includes('default-src'));
  assert(!html.includes('file://'));
  return JSON.parse(file(root, dir + '/private/summary.json'));
}
const base = ['--details','--year', '2024', '--tz', 'UTC'];
const input = (root) => {
  const events = [
    { type: 'session_meta', payload: { id: 'session-' + secret, source: 'vscode' } },
    { type: 'turn_context', payload: { model: 'client-' + secret } },
    ...[
      '我有个想法。',
      '还有呢？',
      '还有呢？',
      '</text><script>location="https://evil.test"</script>' + secret,
    ].map((message, i) => ({
      type: 'event_msg',
      timestamp: '2024-03-01T09:0' + i + ':00Z',
      payload: { type: 'user_message', message },
    })),
  ];
  fs.writeFileSync(path.join(root, 'rollout.jsonl'), events.map((e) => JSON.stringify(e)).join('\n'));
  return ['--source', 'codex=rollout.jsonl', ...base];
};
test('CLI private quote approval, two-tone theme, no raw text or fees on public pages, no overwrite', (t) => {
  const r = temp(t),
    src = input(r);
  fs.writeFileSync(
    path.join(r, 'bill.json'),
    JSON.stringify({ year: 2024, currency: 'CNY', subscription: 239.99, api: 221.1 }),
  );
  const o = run(r, [
    'run',
    ...src,
    '--quotes',
    '--text',
    'local',
    '--billing',
    'bill.json',
    '--theme',
    'mint',
    '--out',
    'v1',
  ]);
  assert.equal(JSON.parse(o.stdout).posters, 6);
  const summary = inspect(r, 'v1', 6, 1440);
  assert.equal(summary.users, 4);
  assert.ok(summary.yearbook.typing.total);
  assert.equal(summary.posterPlan.at(-1).number,summary.posterPlan.length);
  assert.equal(summary.paid.subscription, 239.99);
  assert(file(r, 'v1/private/index.html').includes('type="checkbox"'));
  assert(!file(r, 'v1/share/index.html').includes('239.99'));
  const markup=file(r,'v1/share/index.html').toString().replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g,'');
  assert.match(markup,/<title>我的 Agent 年度报告 2024<\/title>/);
  assert.doesNotMatch(markup,/2026/);
  run(r, ['run', ...src, '--text', 'local', '--theme', 'mint', '--out', 'v2']);
  for (let i = 1; i <= 6; i++)
    assert(file(r, 'v1/share/0' + i + '.png').equals(file(r, 'v2/share/0' + i + '.png')));
  assert(!file(r, 'v2/private/index.html').includes('type="checkbox"'));
  run(r, ['run', ...src, '--out', 'v1'], 1);
});
test('CLI encrypted export, merge and re-render keep distinct events and local-day union', (t) => {
  const r = temp(t),
    src = input(r);
  run(r, ['export', ...src, '--encrypt', '--out', 'a.aar']);
  run(r, ['merge', 'a.aar', 'a.aar', ...base, '--out', 'both']);
  assert.equal(inspect(r, 'both', 6).users, 4);
  assert.equal(file(r, 'both/merged.aar').subarray(0, 4).toString(), 'AAE1');
  run(r, ['render', '--input', 'both/merged.aar', ...base, '--out', 'again']);
  assert.equal(inspect(r, 'again', 6).days, 1);
  assert(file(r, 'again/share/02.png').equals(file(r, 'both/share/02.png')));
});
test('usage-only input yields a shorter, non-fabricated report', (t) => {
  const r = temp(t);
  fs.writeFileSync(
    path.join(r, 'usage.jsonl'),
    JSON.stringify({ kind: 'usage', id: 'a', session: 's', tokens: 77, time: '2024-03-01T00:00:00Z' }),
  );
  run(r, ['run', '--source', 'other=usage.jsonl', ...base, '--out', 'result']);
  const s = inspect(r, 'result', 3);
  assert.equal(s.users, 0);
  assert.equal(s.tokens, 77);
});
test('empty and malformed inputs fail without producing a misleading report', (t) => {
  const r = temp(t);
  fs.writeFileSync(path.join(r, 'bad.jsonl'), '{' + secret);
  run(r, ['run', '--source', 'codex=bad.jsonl', '--out', 'result'], 1);
  assert(!fs.existsSync(path.join(r, 'result')));
  run(r, ['run', '--sources', 'all'], 1);
});
test('demo metrics drive all pages, with exact output scope', () => {
  const opts = options(['demo', '--year', '2026', '--tz', 'Asia/Shanghai']);
  const local = demo(opts),
    s = summarize(merge([local]), opts);
  assert.equal(s.days, 164);
  assert.equal(s.users, 3842);
  assert.equal(s.longest, 18);
  const cards = artwork(story(s, opts)).cards;
  assert.equal(cards.length, 16);
  assert(cards[1].includes('164'));
  assert(cards[1].includes('3,842'));
  assert(cards[14].includes('写给下一任 Agent'));
  assert(!cards.some((c) => c.includes('最后改一下')));
  assert(cards[2].includes('73,227,683'));
  assert(!cards.some(c=>c.includes('¥2,160')));
  assert(artwork(story(s,{...opts,sharePaid:true,theme:'paper'})).cards[2].includes('¥2,160'));
  assert(cards.every((c) => !c.includes('undefined') && !c.includes('NaN')));
});
test('anonymous demo highlights usage and habits without quotes or a public bill', () => {
  const opts = options(['demo', '--year', '2026', '--tz', 'Asia/Shanghai']);
  Object.assign(opts, { local:false, quotes:false, paid:null, sharePaid:false });
  const s = summarize(merge([demo(opts)]), opts);
  const d = story(s,opts);
  assert.equal(s.textCount,0);
  assert.equal(s.tokens,s.work.input+s.work.output);
  assert.equal(s.tokens,s.work.months.reduce((a,b)=>a+b));
  assert.ok(s.work.extraSessions>0 && s.work.quietDays>0);
  assert.equal(d.billing.tokens,s.tokens.toLocaleString("en-US"));
  const cards = artwork(d).cards;
  assert.equal(cards.length,12);
  assert.doesNotMatch(cards.join(''), /年度礼貌指数|编程语言|和你搭档/);
  assert.ok(cards[9].includes('你的 Agent 眼中的你'));
  const html = require('../src/report/private.cjs').detail(s,[],true);
  assert.equal((html.match(/name="month"/g)||[]).length,12);
  for (const label of ['缓存命中','推理','子 Agent','按模型看用量','分叉会话']) assert.ok(html.includes(label));
  assert.doesNotMatch(html,/undefined|NaN|还有呢？|原话候选/);
});
