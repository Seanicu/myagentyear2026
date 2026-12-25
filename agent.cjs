#!/usr/bin/env node
// Host-facing entry point. One invocation returns one JSON result and never waits on stdin.
const fs = require('node:fs');
const path = require('node:path');
const { options, generate, destination, safeMessage } = require('./src/cli.cjs');
const { clients, check } = require('./src/core.cjs');
const { defaults, detect } = require('./src/inputs/index.cjs');

function host(env) {
  const signals = [
    ['codex', env.CODEX_THREAD_ID],
    ['claude-code', env.CLAUDECODE === '1'],
  ].filter(([, active]) => active);
  return signals.length === 1 ? signals[0][0] : undefined;
}

// Only the explicitly selected sources (or an unambiguous current client) may be read.
// Do not probe other clients when the user already chose the scope.
function choose(opts, probe = detect, current = opts.current || host(process.env)) {
  const explicit = Object.keys(opts.inputs).length > 0;
  check(!(opts.all && explicit), '请指定已选工具，或明确选择本机全部工具。');
  if (explicit || (!opts.all && opts.files.length)) return opts;
  const found = probe();
  const ids = Object.keys(defaults).filter((k) => found[k] && k !== 'cc-switch');
  if (opts.all && ids.length) {
    for (const id of ids) opts.inputs[id] = defaults[id];
    return opts;
  }
  if (ids.length === 1 && ids[0] === current) {
    opts.inputs[current] = defaults[current];
    return opts;
  }
  const candidates = ids.map((id) => ({ id, name: clients[id] }));
  const other = ids
    .filter((id) => id !== current)
    .map((id) => clients[id])
    .join('、');
  const base = { status: 'needs_input', candidates, auditAvailable: !!found['cc-switch'] };
  if (!ids.length) {
    if (opts.all && opts.files.length) return opts;
    return {
      ...base,
      reason: 'missing_source',
      question: found['cc-switch']
        ? '这里只发现了 CC Switch 的用量库。要先生成用量简报，还是提供会话目录或其他设备的合并包？'
        : '没有在常用位置找到本机会话。你用的是哪个客户端？如果记录在另一台设备上，也可以在那台设备上让 Agent 导出合并包。',
    };
  }
  if (opts.command === 'export')
    return { ...base, reason: 'export_scope', question: `发现了 ${candidates.map(c=>c.name).join('、')} 的数据目录。要把哪些工具的记录放入一个合并包？` };
  const question = ids.includes(current)
    ? `除了当前的 ${clients[current]}，还发现了 ${other} 的数据目录。只统计 ${clients[current]}、合成一份，还是分别生成？`
    : ids.length === 1
      ? `发现了 ${other} 的数据目录。要用这里的记录生成年度报告吗？`
      : `发现了 ${other} 的数据目录。你想选哪几个？可以合成一份，也可以分别生成。`;
  return { ...base, reason: 'scope', question };
}

function verify(result) {
  const { report, gallery, archive, posters } = result;
  const dir = path.dirname(gallery);
  const checkFile = (file) => {
    const stat = fs.lstatSync(file);
    check(stat.isFile() && stat.size > 0, '部分报告未生成。');
  };
  for (const f of [result.player, gallery, archive, ...(report?[report]:[])]) checkFile(f);
  check(Number.isInteger(posters) && posters >= 3 && posters <= 16, '海报数量与报告不符。');
  const { unzipSync } = require('./assets/runtime/fflate.cjs');
  const contents = unzipSync(fs.readFileSync(archive));
  check(Object.keys(contents).length === posters, '海报压缩包不完整。');
  for (let i = 1; i <= posters; i++) {
    const name = String(i).padStart(2, '0') + '.png';
    const b = fs.readFileSync(path.join(dir, name));
    check(
      b.length > 24 &&
        b.readUInt32BE(0) === 0x89504e47 &&
        b.readUInt32BE(16) === 1080 &&
        b.readUInt32BE(20) === (result.theme === 'cosmos' ? 1680 : 1440) &&
        contents[name] &&
        b.equals(contents[name]),
      '海报与压缩包内容不一致。',
    );
  }
  return result;
}
function failure(e) {
  if (e.code === 'NO_RECORDS')
    return {
      status: 'needs_input',
      reason: 'no_records',
      issues: e.issues,
      question: '所选来源没有找到可用记录。要换一个年份、指定其他目录，还是使用另一台设备的合并包？',
    };
  if (e.code === 'EACCES' || e.code === 'EPERM')
    return {
      status: 'needs_input',
      reason: 'permission',
      question: '当前客户端无权访问选定位置。可以在权限提示中允许访问这个位置，或选择另一个可用目录。',
    };
  return { status: 'error', message: safeMessage(e) };
}
async function run(argv) {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 15))
    return { status: 'error', reason: 'runtime', message: '需要 Node.js 22.15 以上。' };
  if (argv[0] === '--attach-posters') {
    check(argv.length===3,'请指定分析凭据文件和本次票据。');
    const note=JSON.parse(fs.readFileSync(0,'utf8'));
    const deck=await require('./src/analysis.cjs').personalize(argv[1],argv[2],note);
    return {status:'attached',...verify(deck)};
  }
  if (argv[0] === '--allow-redacted-analysis') {
    const args = argv.slice(2);
    const demo = args[0]==='--demo';
    const selected = options(demo ? ['demo',...args.slice(1)] : ['run',...args],true);
    check(!selected.all && !selected.separate && (demo || Object.keys(selected.inputs).length),
      '请明确指定该份报告的来源。');
    return require('./src/analysis.cjs').prepare(argv[1],selected);
  }
  if (argv[0] === '--allow-ai-deep') {
    check(argv.length === 2, '请仅指定已获本次授权的私版路径。');
    return require('./src/deep.cjs').disclose(argv[1]);
  }
  const exporting = argv[0] === '--export';
  const parsed = options(exporting ? ['export', ...argv.slice(1)] : ['run', ...argv], true);
  check(parsed.command === (exporting ? 'export' : 'run'), '请按 SKILL.md 调用生成入口。');
  const opts = choose(parsed);
  if (opts.status) return opts;
  if (opts.textMode === 'ai' && !opts.ai) {
    return { status:'needs_input', reason:'personalization',
      question:'是否允许当前 Agent 解读话题和动作占比？可能由云端处理。不授权时使用默认本机分析。' };
  }
  check(!opts.quotes || !opts.files.length, '合并包不含原话。原话候选请在来源设备生成。');
  if (process.platform !== 'win32') process.umask(0o077);
  if (exporting) {
    const result = await generate(opts);
    return { status: Object.keys(result.issues).length ? 'partial' : 'done', year: opts.year, ...result };
  }
  const reports = [],
    unavailable = [];
  if (opts.separate) {
    check(!opts.paid, '分开生成时请分别提供各自的账单，避免重复计算总金额。');
    const root = destination(opts);
    const groups = [
      ...Object.entries(opts.inputs).map(([id, paths]) => ({ id, inputs: { [id]: paths }, files: [] })),
      ...opts.files.map((file, i) => ({ id: 'device-' + (i + 1), inputs: {}, files: [file] })),
    ];
    for (const { id, inputs, files } of groups) {
      try {
        reports.push({
          group: id,
          ...verify(await generate({ ...opts, inputs, files, out: path.join(root, id) })),
        });
      } catch (e) {
        unavailable.push({ group: id, ...failure(e) });
      }
    }
    if (!reports.length) return { ...unavailable[0], unavailable };
  } else {
    reports.push(verify(await generate(opts)));
  }
  const partial =
    unavailable.length ||
    reports.some(
      (r) =>
        r.conflicts || Object.values(r.issues).some((codes) => codes.some((code) => code !== 'excluded')),
    );
  return { status: partial ? 'partial' : 'done', year: opts.year, reports, unavailable };
}
function runLocalized(argv) {
  const en = argv.includes('--lang=en') || argv[argv.indexOf('--lang')+1]==='en';
  return run(argv).catch(failure).then(r=>en?require('./src/en.cjs').response(r):r);
}
if (require.main === module) {
  runLocalized(process.argv.slice(2))
    .then((result) => {
      console.log(JSON.stringify(result));
      if (result.status === 'error') process.exitCode = 1;
    });
}
module.exports = { choose, run, verify, host };
