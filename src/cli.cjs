#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { parseArgs } = require('node:util');
const { Problem, check, readJSON, names, clock } = require('./core.cjs');
const { detect, collect, defaults } = require('./inputs/index.cjs');
const { merge, unpack, pack } = require('./merge.cjs');
const { summarize } = require('./metrics.cjs');
const HELP = `Agent 年度报告 · 本机生成
  node src/cli.cjs demo
  node src/cli.cjs detect
  node src/cli.cjs run --sources codex,claude-code --text local
  node src/cli.cjs export --sources codex --out laptop.aar
  node src/cli.cjs merge laptop.aar desktop.aar --tz Asia/Shanghai
  node src/cli.cjs render --input merged.aar
  --lang zh|en  --year 2026  --tz Asia/Shanghai  --out 新目录  --theme cosmos|paper|mint  --details
  --source 工具=路径  可重复，指定工具的目录或文件
  --text off|local  --quotes  --name 昵称  --billing 账单.json  --share-paid
  --with-terms (export)
  --exclude-session ID  --encrypt（口令从 AAR_PASSWORD 读取）
默认在本机分析文字，不公开原话与实付，不覆盖已有文件。完整说明见 GUIDE.md。`;
function options(argv, guided = false) {
  const config = { source: { type: 'string', multiple: true } };
  for (const key of [
    'lang',
    'sources',
    'text',
    'out',
    'input',
    'year',
    'tz',
    'name',
    'theme',
    'billing',
    'exclude-session',
  ])
    config[key] = { type: 'string' };
  for (const key of ['help', 'details', 'quotes', 'share-paid', 'encrypt', 'with-terms']) config[key] = { type: 'boolean' };
  if (guided) {
    config['allow-ai-summary'] = { type: 'boolean' };
    config.current = { type: 'string' };
    config.all = config.separate = { type: 'boolean' };
    config.include = { type: 'string', multiple: true };
  }
  let args;
  try {
    args = parseArgs({ args: argv, allowPositionals: true, options: config });
  } catch {
    throw new Problem('参数有误，运行 --help 查看说明。');
  }
  const {
    values: v,
    positionals: [command, ...files],
  } = args;
  if (!command || v.help || command === 'help') return { command: 'help' };
  check(
    ['detect', 'run', 'export', 'merge', 'render', 'demo'].includes(command),
    '命令不存在。请使用 --help。',
  );
  check(!files.length || command === 'merge', '只有 merge 接受多个文件。');
  const imports = ['merge', 'render'].includes(command),
    scan = ['run', 'export'].includes(command);
  check(!v.input || command === 'render', '--input 只适用于 render。');
  check(!(v.source || v.sources) || scan, '--source 和 --sources 只适用于 run / export。');
  check(!imports || !v.quotes, '合并包不含原话，无法生成原话候选。');
  check(!v['with-terms'] || (command === 'export' && (!v.text || v.text === 'local')),
    '--with-terms 仅用于导出，不能与关闭文字分析同时使用。');
  check(command !== 'export' || (!v.include && !v.separate && v.text !== 'ai'),
    '导出仅支持本机来源，生成一个数据包。');
  check(!v.encrypt || ['merge', 'export'].includes(command), '只有 merge / export 可生成加密合并包。');
  check(['en','zh'].includes(v.lang ?? 'zh'), 'Use --lang zh or --lang en.');
  const year = Number(v.year ?? 2026),
    zone = v.tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  check(Number.isInteger(year) && year >= 2000 && year <= 2100, '年份不合法。');
  try {
    clock(zone);
  } catch {
    throw new Problem('时区无效，请指定 IANA 时区。');
  }
  check(['off', 'local'].includes(v.text ?? 'off') || (guided && v.text === 'ai'), '请选择有效的文字模式。');
  check(!v['allow-ai-summary'] || v.text === 'ai', '授权仅适用于 AI 解读。');
  check(['cosmos', 'paper', 'mint'].includes(v.theme ?? 'cosmos'), '--theme 仅支持 cosmos、paper 和 mint。');
  const nickname = v.name ?? '';
  check(/^[\p{Script=Han}a-zA-Z0-9 ._-]{0,12}$/u.test(nickname), '昵称限 12 个汉字、英文字母或数字。');
  const inputs = {};
  if (v.sources !== undefined)
    for (const key of v.sources.split(',')) {
      check(Object.hasOwn(defaults, key), '该来源没有默认路径，请改用 --source 工具=路径。');
      inputs[key] = [...defaults[key]];
    }
  for (const value of v.source || []) {
    const at = value.indexOf('='),
      key = value.slice(0, at),
      file = value.slice(at + 1);
    check(at > 0 && names.includes(key) && file.trim(), '请使用 --source 工具=路径。');
    check(!(v.sources || '').split(',').includes(key), '同一工具请只指定默认目录或自定义路径。');
    (inputs[key] ??= []).push(path.resolve(file));
  }
  if (scan && !guided)
    check(Object.keys(inputs).length, '请选择要读取的工具，例如 --sources codex。可先用 detect 检查路径。');
  if (command === 'export') check(!v.quotes && !v.billing, '合并包不导出原话和账单。');
  if (command === 'render') check(v.input, 'render 需要 --input 文件。');
  if (command === 'merge') check(files.length, 'merge 需要至少一个合并包。');
  if (v.encrypt)
    check(process.env.AAR_PASSWORD?.length >= 12, '加密时须在本机设置至少 12 位的 AAR_PASSWORD。');
  if (v.quotes) check(v.text === 'ai' || v.text === 'local' || command === 'demo', '原话候选需显式启用 --text local --quotes。');
  const demo = command === 'demo';
  check(!v['share-paid'] || demo || v.billing, '公开支出需要 --billing 文件。');
  check(!demo || !v.billing, '演示模式不读取真实账单。');
  let paid = demo ? { subscription: 1680, api: 480 } : null;
  if (v.billing) {
    const bill = readJSON(v.billing, 4096);
    check(
      bill.year === year &&
        bill.currency === 'CNY' &&
        ['subscription', 'api'].every(
          (k) =>
            Number.isFinite(bill[k]) &&
            bill[k] >= 0 &&
            bill[k] < 1e9 &&
            Math.abs(bill[k] * 100 - Math.round(bill[k] * 100)) < 1e-5,
        ),
      '账单需要同年 CNY 和非负的 subscription、api 金额（最多两位小数）。',
    );
    paid = { subscription: bill.subscription, api: bill.api };
  }
  const now = demo ? Date.UTC(year, 11, 31, 8) : Date.now();
  const from = Date.UTC(year, 0, 1) - 86400000,
    to = Math.min(now, Date.UTC(year + 1, 0, 2));
  return {
    command,
    lang: v.lang || 'zh',
    current: v.current,
    all: v.all,
    separate: v.separate,
    files: guided ? v.include || [] : imports ? (v.input ? [v.input] : files) : [],
    year,
    zone,
    now,
    from,
    to,
    demo,
    paid,
    nickname,
    inputs,
    theme: v.theme || 'cosmos',
    details: !!(v.details || v.quotes || v.text === 'ai'),
    textMode: v.text,
    ai: v.text === 'ai' && v['allow-ai-summary'] === true,
    withTerms: !!v['with-terms'],
    local: v['with-terms'] || (v.text ? v.text !== 'off' : command !== 'export'),
    quotes: !!v.quotes,
    sharePaid: !!v['share-paid'],
    encrypted: v.encrypt,
    exclude: v['exclude-session'],
    out: v.out,
  };
}
function destination(opts) {
  const root = path.join(os.homedir(), 'Agent-Annual-Reports');
  const file = opts.command === 'export';
  const name =
    (opts.demo ? 'demo-' : '') +
    opts.year +
    '-' +
    new Date().toISOString().replace(/[:.]/g, '-') +
    (file ? '.aar' : '');
  const target = path.resolve(opts.out || path.join(root, name));
  check(!fs.existsSync(target), '目标已存在，请选择新路径，或省略 --out 自动创建。');
  return target;
}
async function main(argv) {
  const opts = options(argv);
  if (process.platform !== 'win32') process.umask(0o077);
  if (opts.command === 'help') return console.log(argv.includes('en')||argv.includes('--lang=en') ?
    'Agent Yearbook · Local reports\n'+HELP.split('\n').slice(1,-1).join('\n').replace('新目录','NEW_DIR')
      .replace('工具=路径  可重复，指定工具的目录或文件','APP=PATH  repeat as needed')
      .replace('昵称','NAME').replace('账单.json','bill.json').replace('（口令从 AAR_PASSWORD 读取）',' (uses AAR_PASSWORD)') : HELP);
  if (opts.command === 'detect') return console.log(JSON.stringify(detect()));
  console.log(JSON.stringify(await generate(opts)));
}
async function generate(opts) {
  const target = destination(opts);
  const groups = opts.files.map((f,i) => ({ input:i+1, segments:unpack(f, process.env.AAR_PASSWORD) }));
  let local;
  if (opts.demo || Object.keys(opts.inputs).length) {
    local = opts.demo ? require('./demo.cjs').demo(opts) : await collect(opts.inputs, opts);
    groups.unshift({ input:0, segments:[{ stats:local.stats, events:local.events }] });
    if (!local.events.length && !opts.files.length) {
      const error = new Problem('所选来源没有可用记录。请确认年份、目录权限或是否有其他设备上的记录。');
      error.code = 'NO_RECORDS';
      error.issues = Object.fromEntries(
        Object.entries(local.stats).map(([key, b]) => [key, Object.keys(b.issues)]),
      );
      throw error;
    }
  }
  fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
  const pwd = opts.encrypted ? process.env.AAR_PASSWORD : undefined;
  if (opts.command === 'export') {
    fs.writeFileSync(target, pack(local, pwd), { flag: 'wx', mode: 0o600 });
    const sources = [...new Set(local.events.map(e => e.source))];
    const issues = {};
    for (const [source, stat] of Object.entries(local.stats)) {
      const codes = Object.keys(stat.issues).filter(k => k !== 'excluded');
      if (!sources.includes(source)) codes.push('no_records');
      if (codes.length) issues[source] = codes;
    }
    return { file: target, encrypted: !!pwd, private: true, sources, issues,
      termMessages: opts.withTerms ? merge([local]).events.filter(e => e.termBag).length : 0 };
  }
  const segments = groups.flatMap(g => g.segments);
  if (opts.textMode === 'off') {
    for (const segment of segments) for (const e of segment.events) if (e.kind === 'user') {
      e.analyzed = false;
      e.tags = [];
      delete e.termBag;
      delete e.words;
      delete e.signals;
      delete e.keywords;
    }
  }
  const data = merge(segments);
  data.phrases = local?.phrases;
  if (opts.files.length) data.groups = groups;
  const summary = summarize(data, opts);
  const profile = opts.ai && require('./language.cjs').brief(summary);
  const offer = !opts.ai && !opts.textMode && summary.users > 0 && (opts.demo || Object.keys(opts.inputs).length > 0);
  const ticket = profile || offer ? require('node:crypto').randomBytes(16).toString('hex') : undefined;
  fs.mkdirSync(target, { mode: 0o700 });
  if (opts.command === 'merge') {
    const secret = process.env.AAR_PASSWORD || pwd;
    fs.writeFileSync(path.join(target, 'merged.aar'), pack(data, secret), { flag: 'wx', mode: 0o600 });
  }
  const deck = await require('./report/render.cjs').render(target, summary, { ...opts, ticket }, data);
  if (offer) require('./analysis.cjs').bind(target,opts,ticket,summary);
  const warnings = Object.fromEntries(
    Object.entries(data.stats)
      .map(([name, v]) => [
        name,
        [...Object.keys(v.issues), ...(!summary.bySource[name]?.first ? ['no_records'] : [])],
      ])
      .filter(([, issues]) => issues.length),
  );

  return {
    ...(offer ? { aiOffer: require('./analysis.cjs').consent[opts.lang] } : {}),
    ...(opts.ai ? { ai: profile ? { ticket, profile } : { skipped: 'insufficient_signals' } } : {}),
    ...(opts.details ? {report:path.join(target, 'private', 'index.html')} : {}),
    ...(offer ? {analysis:path.join(target,'private','analysis-scope.json')} : {}),
    ...deck,
    issues: warnings,
    sources: Object.keys(summary.bySource).filter((k) => summary.bySource[k].first),
    ...(summary.reconciliation ? { reconciliation:summary.reconciliation } : {}),
    conflicts: summary.conflicts,
  };
}
function safeMessage(e) {
  if (e instanceof Problem) return e.message;
  return (
    {
      MODULE_NOT_FOUND: '项目组件不完整，请重新取得完整项目。',
      ENOENT: '指定文件不存在。',
      EACCES: '无法读写指定路径。',
      EPERM: '当前客户端没有所需目录权限。',
      EEXIST: '输出路径已存在。',
      ENOSPC: '磁盘空间不足。',
    }[e.code] || '处理失败，请核对输入文件格式、权限与运行环境。'
  );
}
if (require.main === module)
  main(process.argv.slice(2)).catch((e) => {
    if (e.issues) console.error(JSON.stringify(e.issues));
    console.error(process.argv.includes('en')||process.argv.includes('--lang=en') ? 'Cannot generate the report. Check sources, arguments, access and output directory.' : safeMessage(e));
    process.exitCode = 1;
  });
module.exports = { main, options, generate, destination, safeMessage };
