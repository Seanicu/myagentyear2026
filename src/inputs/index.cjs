const { sku, geminiVariant } = require('../value.cjs');
const { validSplit } = require('../usage.cjs');
const { redact, excerpt } = require('../redact.cjs');
const { terms, tokenize } = require('../vocabulary.cjs');
const { classify } = require('../language.cjs');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { StringDecoder } = require('node:string_decoder');
const { hash, names, habits, candidate, modelName, allowedNum, readJSON, check } = require('../core.cjs');
const { claude, codex, workbuddy, normalized } = require('./logs.cjs');
const { deepseek, antigravity } = require('./more.cjs');
const { database, copilot, opencodeJSON, gemini } = require('./records.cjs');
const join = path.join,
  home = os.homedir();
const defaults = {
  codex: ['sessions', 'archived_sessions'].map((n) =>
    join(process.env.CODEX_HOME || join(home, '.codex'), n),
  ),
  'claude-code': [join(process.env.CLAUDE_CONFIG_DIR || join(home, '.claude'), 'projects')],
  opencode: [join(process.env.XDG_DATA_HOME || join(home, '.local', 'share'), 'opencode', 'opencode.db')],
  'cc-switch': [join(home, '.cc-switch', 'cc-switch.db')],
  workbuddy: [join(home, '.workbuddy', 'projects')],
  qoder: [join(process.env.QODER_CONFIG_DIR || join(home, '.qoder'), 'projects')],
  deepseek: [join(process.env.DSH_HOME || join(home, '.dsh'), 'sessions')],
  antigravity: ['antigravity', 'antigravity-cli', 'antigravity-ide'].map((a) =>
    join(home, '.gemini', a, 'brain'),
  ),
  gemini: [join(home, '.gemini', 'tmp')],
};
function detect() {
  return Object.fromEntries(
    Object.entries(defaults).map(([source, paths]) => [source, paths.some((p) => fs.existsSync(p))]),
  );
}
function* walk(file, ctx, depth = 0) {
  if (depth > 24) {
    ctx.issue('limit');
    return;
  }
  let stat;
  try {
    stat = fs.lstatSync(file);
  } catch {
    ctx.issue('missing');
    return;
  }
  if (stat.isSymbolicLink()) {
    ctx.issue('excluded');
    return;
  }
  if (stat.isFile()) {
    yield file;
    return;
  }
  if (!stat.isDirectory()) return;
  for (const ent of fs
    .readdirSync(file, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))) {
    if (
      (ent.name.startsWith('.') && !(ctx.source === 'antigravity' && ent.name === '.system_generated')) ||
      ['node_modules', 'subagents', 'tool-results'].includes(ent.name) ||
      ent.isSymbolicLink()
    )
      continue;
    const p = join(file, ent.name);
    if (ent.isDirectory()) {
      yield* walk(p, ctx, depth + 1);
      continue;
    }
    if (!ent.isFile()) continue;
    if (
      ctx.source === 'antigravity' &&
      ent.name !== 'transcript.jsonl' &&
      !(ent.name === 'transcript_full.jsonl' && !fs.existsSync(join(file, 'transcript.jsonl')))
    )
      continue;
    if (ctx.source === 'deepseek' && !/^session\.v\d+\.jsonl(?:\.zstd)?$/.test(ent.name)) continue;
    if (ctx.source === 'gemini' && !/[/\\]chats[/\\]session-.*\.json$/i.test(p)) continue;
    if (ctx.source === 'opencode' && !/\.json$/i.test(p)) continue;
    if (
      /\.jsonl(?:\.gz|\.zst(?:d)?)?$/i.test(p) ||
      (['gemini', 'copilot', 'opencode'].includes(ctx.source) && /\.json$/i.test(p))
    )
      yield p;
  }
}
async function* lines(file, ctx) {
  const stream = fs.createReadStream(file);
  let input = stream;
  const decoder = new StringDecoder('utf8');
  let buffer = '',
    drop = false,
    lineLimit = 8 * 1024 ** 2,
    total = 0;
  try {
    if (/\.zstd?$/.test(file)) input = require('./zstd.cjs').frames(stream, ctx);
    if (file.endsWith('.gz')) {
      input = zlib.createGunzip();
      stream.on('error', (e) => input.destroy(e));
      stream.pipe(input);
    }
    for await (const chunk of input) {
      total += chunk.length;
      if (total > 1024 ** 3) {
        ctx.issue('limit');
        return;
      }
      const parts = decoder.write(chunk).split('\n');
      for (let i = 0; i < parts.length; i++) {
        if (!drop) buffer += parts[i];
        // Older Codex files sometimes only have response_item messages with
        // inline screenshots. Give those rows a bounded extension. Ignore the
        // image blocks in userText, as for smaller rows.
        if (buffer.length > lineLimit && ctx.source === 'codex' && lineLimit === 8 * 1024 ** 2) {
          const prefix = buffer.slice(0, 1024);
          if (
            (/"type"\s*:\s*"response_item"/.test(prefix) && /"role"\s*:\s*"user"/.test(prefix)) ||
            (/"type"\s*:\s*"event_msg"/.test(prefix) && /"type"\s*:\s*"user_message"/.test(prefix))
          )
            lineLimit = 64 * 1024 ** 2;
        }
        if (buffer.length > lineLimit) {
          ctx.issue('limit');
          buffer = '';
          drop = true;
        }
        if (i === parts.length - 1) break;
        if (!drop && buffer.trim()) {
          try {
            const r = JSON.parse(buffer.trim());
            if (r && typeof r === 'object') yield r;
            else ctx.issue('invalid');
          } catch {
            ctx.issue('invalid');
          }
        }
        drop = false;
        lineLimit = 8 * 1024 ** 2;
        buffer = '';
      }
    }
    if (!drop && buffer.trim()) {
      try {
        const r = JSON.parse(buffer.trim());
        if (r && typeof r === 'object') yield r;
        else ctx.issue('invalid');
      } catch {
        ctx.issue('invalid');
      }
    }
  } finally {
    stream.destroy();
    input.destroy?.();
  }
}
function identify(e, model) {
  e.model = modelName(model);
  const id = sku(model);
  if (id) e.sku = id;
  else if (e.model === 'Gemini') {
    const variant = geminiVariant(model);
    if (variant) e.variant = variant;
  }
}
function collector(source, options) {
  const { from, to, local, quotes } = options;
  const stats = { files: 0, issues: {} },
    events = [],
    phrases = new Map();
  function issue(code) {
    stats.issues[code] = (stats.issues[code] || 0) + 1;
  }
  function base(r, kind) {
    if ((!r.key && r.key !== 0) || !allowedNum(r.at) || r.at > 8640000000000000) {
      issue('invalid');
      return;
    }
    if (r.at < from || r.at > to) return;
    return { source, kind, at: r.at, id: hash(source, kind, r.key), session: hash(source, r.sid || r.key) };
  }
  const ctx = {
    source,
    stats,
    events,
    phrases,
    issue,
    exclude: options.exclude || process.env.CODEX_THREAD_ID || '',
    // Return only the sanitized event. An adapter can attach the first model
    // later without retaining the message text while waiting for the reply.
    attach(event, model) {
      if (event && !event.model) identify(event, model);
    },
    user(r, dest = events) {
      const text =
        source === 'codex' && typeof r.text === 'string' ? require('./body.cjs').messageBody(r.text) : r.text;
      if (typeof text !== 'string' || !text.trim() || !r.sid) return;
      const e = base(r, 'user');
      if (!e) return;
      e.chars = 0;
      for (const _ of text) e.chars++;
      // Pre-header-filter packs stored the full length. Match them without double counting.
      if (text !== r.text) e.originalChars = Array.from(r.text).length;
      e.tags = [];
      e.analyzed = !!local;
      if (local) {
        const sample = options.redact ? redact(text) : text;
        if (options.redact) e[excerpt] = sample;
        // Derive allowlisted flags before masking so counts match the local report.
        const { partsOf, signals } = require('../signals.cjs');
        const clauses = partsOf(text);
        Object.assign(e, signals(clauses, habits, options.theme === 'paper'));
        const visible = options.redact ? partsOf(sample) : clauses;
        e.words = classify(visible);
        e.keywords = require('../keywords.cjs').keywords(visible.join(' '));
        if (options.withTerms) {
          // No sequence or excerpts travel. A rejected message has no word coverage.
          const masked = redact(text);
          if (masked) e.termBag = tokenize(masked).sort();
        }
        if (options.command !== 'export' && (options.details !== false || options.redact || options.files?.length))
          e[terms] = tokenize(sample);
      }
      identify(e, r.model);
      const q = quotes && candidate(text);
      if (q) phrases.set(e.id, q);
      dest.push(e);
      return e;
    },
    tool(r) {
      if (typeof r.key !== 'string' || !r.key || typeof r.name !== 'string' || !r.name) return;
      const e = base(r, 'tool');
      if (e) events.push({ ...e, category: require('../tools.cjs').category(r.name) });
    },
    usage(r) {
      const e = base(r, 'usage');
      if (!e) return;
      if (!allowedNum(r.tokens) || r.tokens > 1e12) {
        issue('invalid');
        return;
      }
      if (r.role) e.role = r.role;
      identify(e, r.model);
      if (validSplit(r.parts, r.tokens)) {
        e.parts = {};
        for (const k of ['input', 'output', 'cached', 'created', 'reasoning'])
          if (r.parts[k] !== undefined) e.parts[k] = r.parts[k];
      }
      if (r.tokens) events.push({ ...e, tokens: r.tokens });
    },
    audit(r) {
      const e = base(r, 'audit');
      if (!e) return;
      const app = String(r.app || '').toLowerCase();
      if (!allowedNum(r.input) || !allowedNum(r.output)) {
        issue('invalid');
        return;
      }
      const cost = Number(r.cost);
      events.push({
        ...e,
        app: names.includes(app) ? app : ['claude', 'claude_code'].includes(app) ? 'claude-code' : 'other',
        channel: r.channel === 'proxy' ? 'proxy' : r.channel === 'unknown' ? 'unknown' : 'import',
        input: r.input,
        output: r.output,
        micros: cost > 0 && cost < 1e8 ? Math.round(cost * 1e6) : 0,
      });
    },
  };
  return ctx;
}
async function collect(inputs, options) {
  const events = [],
    stats = {},
    phrases = new Map();
  for (const [source, paths] of Object.entries(inputs)) {
    check(names.includes(source), '不支持的来源。');
    const ctx = collector(source, options);
    for (const root of paths) {
      try {
        if (
          defaults[source]?.includes(root) &&
          !fs.existsSync(root) &&
          defaults[source].some((f) => fs.existsSync(f))
        )
          continue;
        if (source === 'cc-switch' && fs.statSync(root).isDirectory()) {
          ctx.issue('unsupported');
          continue;
        }
        for (const file of walk(root, ctx)) {
          ctx.stats.files++;
          try {
            if (/\.db$|\.sqlite3?$/i.test(file) && ['opencode', 'cc-switch'].includes(source))
              database(file, ctx);
            else if (file.endsWith('.json') && ['opencode', 'copilot', 'gemini'].includes(source))
              ({ opencode: opencodeJSON, copilot, gemini })[source](readJSON(file), ctx);
            else if (/\.jsonl(?:\.gz|\.zst(?:d)?)?$/i.test(file) && source !== 'cc-switch') {
              const parser =
                { codex, workbuddy, 'claude-code': claude, qoder: claude, antigravity, deepseek }[source] || normalized;
              await parser(lines(file, ctx), ctx, file);
            } else ctx.issue('unsupported');
          } catch {
            ctx.issue('unreadable');
          }
        }
      } catch {
        ctx.issue(fs.existsSync(root) ? 'unreadable' : 'missing');
      }
    }
    stats[source] = ctx.stats;
    for (const event of ctx.events) events.push(event);
    for (const [id, q] of ctx.phrases) phrases.set(id, q);
  }
  return { events, stats, phrases };
}
module.exports = { collect, defaults, detect, collector };
