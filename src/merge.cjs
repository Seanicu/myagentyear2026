const { dictionaries } = require('./language.cjs');
const { roles, validSplit } = require('./usage.cjs');
const crypto = require('node:crypto');
const fs = require('node:fs');
const { gzipSync, gunzipSync } = require('node:zlib');
const { habits, modelName, allowedNum, check, names } = require('./core.cjs');
const issues = [
  'invalid',
  'unsupported',
  'excluded',
  'baseline',
  'partial',
  'reset',
  'limit',
  'unreadable',
  'missing',
];
const validId = (s) => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s);
const requireField = (ok) => check(ok, '合并文件版本不兼容或字段无效。');
function validateEvent(r) {
  requireField(
    r &&
      names.includes(r.source) &&
      validId(r.id) &&
      validId(r.session) &&
      allowedNum(r.at) &&
      r.at <= 8640000000000000,
  );
  const { source, id, session, at, kind } = r;
  const e = { source, id, session, at, kind };
  if (kind === 'tool') {
    requireField(
      ['codex', 'claude-code', 'opencode', 'gemini'].includes(source) &&
        typeof r.category === 'string' &&
        Object.hasOwn(require('./tools.cjs').tools, r.category),
    );
    return { ...e, category: r.category };
  }
  if (kind === 'audit') {
    requireField(
      source === 'cc-switch' &&
        names.includes(r.app) &&
        ['proxy', 'import', 'unknown'].includes(r.channel) &&
        [r.input, r.output, r.micros].every(allowedNum),
    );
    return { ...e, input: r.input, output: r.output, micros: r.micros, channel: r.channel, app: r.app };
  }
  requireField(
    source !== 'cc-switch' &&
      typeof r.model === 'string' &&
      (modelName(r.model) === r.model || ['Claude Opus', 'Claude Sonnet', 'Claude Haiku'].includes(r.model)),
  );
  e.model = r.model;
  if (r.variant !== undefined) {
    requireField(r.model === 'Gemini' && r.sku === undefined && typeof r.variant === 'string' &&
      require('./value.cjs').geminiVariant(r.variant) === r.variant);
    e.variant = r.variant;
  }
  if (r.sku !== undefined) {
    requireField(
      typeof r.sku === 'string' &&
        Object.hasOwn(require('./rates.cjs'), r.sku) &&
        modelName(r.sku) === r.model,
    );
    e.sku = r.sku;
  }
  if (kind === 'usage') {
    requireField(allowedNum(r.tokens) && r.tokens <= 1e12);
    if (r.role !== undefined) {
      requireField(source === 'codex' && typeof r.role === 'string' && Object.hasOwn(roles, r.role));
      e.role = r.role;
    }
    if (r.parts !== undefined) {
      requireField(validSplit(r.parts, r.tokens));
      e.parts = {};
      for (const key of ['input', 'output', 'cached', 'created', 'reasoning'])
        if (r.parts[key] !== undefined) e.parts[key] = r.parts[key];
    }
    return { ...e, tokens: r.tokens };
  }
  requireField(
    kind === 'user' &&
      allowedNum(r.chars) &&
      typeof r.analyzed === 'boolean' &&
      Array.isArray(r.tags) &&
      r.tags.every((t) => typeof t === 'string' && Object.hasOwn(habits, t)),
  );
  if (r.termBag !== undefined) {
    requireField(r.analyzed && Array.isArray(r.termBag) && r.termBag.length <= 256 &&
      r.termBag.every(w => typeof w === 'string' && /^(?:[a-z]{2,20}|\p{Script=Han}{2,10})$/u.test(w)));
    e.termBag = [...r.termBag].sort();
  }
  if (r.originalChars !== undefined) {
    requireField(allowedNum(r.originalChars) && r.originalChars > r.chars);
    e.originalChars = r.originalChars;
  }
  if (r.signals !== undefined) {
    const { tasks, manners, directions } = require('./signals.cjs');
    requireField(r.analyzed && ['zh', 'en', 'other'].includes(r.signals?.lang));
    e.signals = { lang: r.signals.lang };
    for (const [key, dict] of Object.entries({ uses: tasks, courtesy: manners, controls: directions })) {
      const ids = r.signals[key];
      requireField(
        Array.isArray(ids) && ids.every((id) => typeof id === 'string' && Object.hasOwn(dict, id)),
      );
      e.signals[key] = [...new Set(ids)].sort();
    }
  }
  if (r.keywords !== undefined) {
    requireField(
      r.analyzed &&
        Array.isArray(r.keywords) &&
        r.keywords.every(
          (id) => typeof id === 'string' && Object.hasOwn(require('./keywords.cjs').concepts, id),
        ),
    );
    e.keywords = [...new Set(r.keywords)].sort();
  }
  if (r.words !== undefined) {
    requireField(r.analyzed && r.words);
    e.words = {};
    for (const [key, dict] of Object.entries(dictionaries)) {
      const ids = r.words[key];
      if (key === 'prompts' && ids === undefined) continue; // Older exports predate poster 6.
      requireField(
        Array.isArray(ids) && ids.every((id) => typeof id === 'string' && Object.hasOwn(dict, id)),
      );
      e.words[key] = [...new Set(ids)].sort();
    }
  }
  return { ...e, chars: r.chars, analyzed: r.analyzed, tags: [...new Set(r.tags)].sort() };
}
function validateStats(stats) {
  const out = {};
  for (const [s, v] of Object.entries(stats)) {
    requireField(names.includes(s) && allowedNum(v.files));
    out[s] = { files: v.files, issues: {} };
    for (const [issue, n] of Object.entries(v.issues)) {
      requireField(issues.includes(issue) && allowedNum(n));
      out[s].issues[issue] = n;
    }
  }
  return out;
}
function pack(data, password) {
  // Only the allow-list crosses devices. Neither private phrases nor report settings travel.
  const segments = data.segments || [{ events: data.events, stats: data.stats }];
  const payload = gzipSync(
    JSON.stringify({
      format: 1,
      segments: segments.map((s) => ({ events: s.events.map(validateEvent), stats: validateStats(s.stats) })),
    }),
  );
  if (!password) return Buffer.concat([Buffer.from('AAR1'), payload]);
  const salt = crypto.randomBytes(16),
    iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', crypto.scryptSync(password, salt, 32), iv);
  const body = Buffer.concat([cipher.update(payload), cipher.final()]);
  return Buffer.concat([Buffer.from('AAE1'), salt, iv, cipher.getAuthTag(), body]);
}
function unpack(file, password) {
  check(fs.statSync(file).size < 128 * 1024 ** 2, '单个合并文件超过 128 MB。');
  const b = fs.readFileSync(file),
    magic = b.toString('ascii', 0, 4);
  check(['AAR1', 'AAE1'].includes(magic), '请选择 .aar 合并文件。');
  let payload = b.subarray(4);
  if (magic === 'AAE1') {
    check(password, '读取加密文件须设置 AAR_PASSWORD 环境变量。');
    try {
      const decipher = crypto.createDecipheriv(
        'aes-256-gcm',
        crypto.scryptSync(password, b.subarray(4, 20), 32),
        b.subarray(20, 32),
      );
      decipher.setAuthTag(b.subarray(32, 48));
      payload = Buffer.concat([decipher.update(b.subarray(48)), decipher.final()]);
    } catch {
      check(false, '口令不正确或文件已损坏。');
    }
  }
  const v = JSON.parse(gunzipSync(payload, { maxOutputLength: 512 * 1024 ** 2 }));
  requireField(v?.format === 1 && Array.isArray(v.segments));
  return v.segments.map((s) => ({ stats: validateStats(s.stats), events: s.events.map(validateEvent) }));
}
function merge(segments) {
  const records = new Map(),
    conflicts = new Set(),
    parts = new Map(),
    stats = {};
  let duplicates = 0;
  for (const s of segments) {
    const digest = crypto.createHash('sha256').update(JSON.stringify(s.stats));
    for (const e of s.events) digest.update(JSON.stringify(e));
    const segmentId = digest.digest('hex');
    if (parts.has(segmentId)) {
      duplicates += s.events.length;
      continue;
    }
    parts.set(segmentId, s);
    for (const [source, v] of Object.entries(s.stats)) {
      const dest = (stats[source] ??= { files: 0, issues: {} });
      dest.files += v.files;
      for (const [k, n] of Object.entries(v.issues)) dest.issues[k] = (dest.issues[k] || 0) + n;
    }
    for (const e of s.events) {
      const id = e.source + '/' + e.kind + '/' + e.id;
      if (conflicts.has(id)) continue;
      const old = records.get(id);
      if (!old) {
        records.set(id, { ...e });
        continue;
      }
      duplicates++;
      const equal = (fields) => fields.every((f) => e[f] === old[f]);
      const clash =
        e.kind === 'user'
          ? !equal(['at']) ||
            (!equal(['chars']) && old.originalChars !== e.chars && e.originalChars !== old.chars)
          : e.kind === 'tool'
            ? !equal(['category'])
            : e.kind === 'audit'
              ? !equal(['at', 'app', 'input', 'output', 'micros', 'channel'])
              : !equal(['tokens']);
      if (clash) {
        records.delete(id);
        conflicts.add(id);
        continue;
      }
      if (e.kind === 'user' && e.originalChars && e.chars <= old.chars) {
        old.chars = e.chars;
        old.originalChars = e.originalChars;
      }
      if (e.kind === 'user' && e.analyzed && !old.analyzed) {
        old.tags = e.tags;
        old.analyzed = true;
      }
      if (e.kind === 'user' && old.analyzed && e.analyzed)
        old.tags = [...new Set([...e.tags, ...old.tags])].sort();
      if (e.kind === 'user' && e.termBag) {
        // Never sum two bags for the same message. Omit inconsistent readings.
        if (old.termBag === undefined) old.termBag = e.termBag;
        else if (old.termBag && old.termBag.join() !== e.termBag.join()) old.termBag = null;
      }
      if (e.kind === 'user' && e.signals) {
        if (old.signals === undefined) old.signals = e.signals;
        else if (
          old.signals &&
          (['uses', 'controls', 'courtesy'].some((k) => old.signals[k].join() !== e.signals[k].join()) ||
            old.signals.lang !== e.signals.lang)
        )
          old.signals = null;
      }
      if (e.kind === 'user' && e.keywords)
        old.keywords = [...new Set([...(old.keywords || []), ...e.keywords])].sort();
      if (e.kind === 'user' && e.words) {
        const words = {};
        for (const key of Object.keys(dictionaries)) {
          if (!old.words?.[key] && !e.words[key]) continue;
          words[key] = [...new Set([...(old.words?.[key] || []), ...(e.words[key] || [])])].sort();
        }
        old.words = words;
      }
      if (e.kind === 'usage') {
        if (e.role && old.role && old.role !== e.role) old.role = 'unknown';
        else old.role ??= e.role;
        if (old.parts && e.parts && JSON.stringify(old.parts) !== JSON.stringify(e.parts)) {
          old.parts = null;
        } else if (old.parts === undefined && e.parts) old.parts = e.parts;
      }
      if (e.model && !old.model) old.model = e.model;
      if (e.model && old.model !== e.model) {
        old.model = '';
        old.ambiguous = true;
      }
      if (old.ambiguous) old.model = '';
      const a = old.sku || old.variant, b = e.sku || e.variant;
      if (old.ambiguous || (a && b && a !== b)) {
        old.sku = old.variant = null;
      } else if (old.sku !== null && e.sku) {
        old.sku = e.sku;
        delete old.variant;
      } else if (!old.sku && old.variant === undefined && e.variant) old.variant = e.variant;
      old.session = [e.session, old.session].sort()[0];
      old.at = Math.min(old.at, e.at);
    }
  }
  return {
    events: Array.from(records.values()).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id)),
    segments: Array.from(parts.values()),
    stats,
    duplicates,
    conflicts: conflicts.size,
  };
}
module.exports = { pack, unpack, merge };
