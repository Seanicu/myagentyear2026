const fs = require('node:fs');
const path = require('node:path');
const { check, clock, hash, readJSON } = require('./core.cjs');
const { collect } = require('./inputs/index.cjs');
const { merge, unpack } = require('./merge.cjs');
const { summarize } = require('./metrics.cjs');
const { terms, analyze } = require('./vocabulary.cjs');
const { excerpt } = require('./redact.cjs');

const consent = {
  zh: '想让我再写一版年度印象和交接信吗？我会结合本次记录中脱敏后的发言节选、关键词和统计来写，保留原版。当前 Agent 可能经云端处理，脱敏偶有遗漏。',
  en: 'Want a second edition with personalized keywords, an impression and a handoff? I’ll use redacted excerpts and stats from the selected records. This agent may use cloud processing and masking can miss details. Your original stays intact.',
};
function scope(opts) {
  return hash(
    opts.demo,
    Object.entries(opts.inputs).sort(),
    opts.files.map((f) => path.resolve(f)).sort(),
    opts.exclude || process.env.CODEX_THREAD_ID || '',
  );
}
function material(data, opts) {
  const local = clock(opts.zone);
  const s = summarize(data, opts);
  const rows = data.events.filter(
    (e) => e.kind === 'user' && e[excerpt] && e.at <= opts.now && local(e.at).day.startsWith(opts.year + '-'),
  );
  const v = analyze(rows, local, true);
  const frequent = v?.frequent || [];
  const top = new Map(frequent.map((r, i) => [r.word, 1 / (i + 1)]));
  const buckets = Array.from({ length: 12 }, () => []);
  const styles = new Map();
  for (const e of rows) {
    const month = +local(e.at).day.slice(5, 7) - 1;
    const words = [...new Set(e[terms])];
    if (!words.length) continue;
    const score = words.reduce((a, w) => a + (top.get(w) || 0), 0) + Math.min(words.length, 12) / 12;
    // Drop common request framing and select one clause, never a thread transcript.
    const text = e[excerpt]
      .replace(/^(?:请你?|麻烦你?|帮我|能否|please |could you |can you )+/i, '')
      .split(/[。！？!?;；]|\.\s/)
      .map((x) => x.trim())
      .sort((a, b) => b.length - a.length)[0];
    // Reserve space for different kinds of requests, including follow-ups.
    // Classify the masked clause itself, not a different clause in the same message.
    const { signals } = require('./signals.cjs').signals(text, require('./core.cjs').habits);
    const facets = [...signals.controls, ...signals.uses];
    buckets[month].push({ score, session: e.session, text, facets });
    const start = words.slice(0, 3).join(' ');
    if (words.length >= 3) styles.set(start, (styles.get(start) || 0) + 1);
  }
  const seen = new Set();
  const samples = buckets
    .map((bucket, i) => {
      const picks = [],
        counts = new Map();
      const covered = new Set();
      const sorted = bucket.sort((a, b) => b.score - a.score);
      for (const diverse of [true, false])
        for (const r of sorted) {
          if (picks.length === 10) break;
          if (diverse && !r.facets.some((id) => !covered.has(id))) continue;
          const key = r.text.toLowerCase().replace(/[\s\p{P}]/gu, '');
          if (seen.has(key) || key.length < 8 || (counts.get(r.session) || 0) >= 3) continue;
          for (const id of r.facets) covered.add(id);
          seen.add(key);
          counts.set(r.session, (counts.get(r.session) || 0) + 1);
          picks.push(r.text);
        }
      return { month: i + 1, excerpts: picks };
    })
    .filter((m) => m.excerpts.length);
  const { work: w, rhythm: r } = s;
  return {
    language: opts.lang,
    coverage: { messages: s.users, usableAfterMasking: rows.length, sampled: seen.size },
    usage: {
      activeDays: s.days,
      streak: s.longest,
      sessions: s.sessions,
      monthlyMessages: s.months,
      monthlyTokens: w.months,
      tokens: s.tokens,
      models: w.byModel.map(([m, n]) => [m === '未知模型' && opts.lang === 'en' ? 'Unknown model' : m, n]),
      roles: w.byRole,
      backgroundSessions: w.extraSessions,
      daysWithoutMessages: w.quietDays,
      peakHours: s.hours.slice(0, 4),
      weekend: r.weekend,
      late: r.late,
      oneMessageThreads: r.oneShot,
      median: r.median,
      returnVisits: r.revisits,
    },
    topics: s.language.topics.map((x) => [
      opts.lang === 'en' ? require('./en.cjs').label(x.label) : x.label,
      x.count,
    ]),
    actions: s.language.pairs
      .slice(0, 8)
      .map((x) => [opts.lang === 'en' ? require('./en.cjs').label(x.label) : x.label, x.count]),
    // Local fixed categories cover messages even if an excerpt is skipped.
    collaboration: s.yearbook.language,
    thread: s.yearbook.longest && {
      spanDays: s.yearbook.longest.span,
      activeDays: s.yearbook.longest.days.length,
      userMessages: s.yearbook.longest.messages,
    },
    work: { tools: s.yearbook.tools, subagent: s.yearbook.subagent },
    axes: s.yearbook.axes,
    closing: { mentions: s.finish, within30Minutes: s.returns },
    habits: s.behaviors.map((b) => [b.id, b.count, b.sessions]),
    terms: frequent.map((t) => [t.word, t.count]),
    pairs: v?.cooccurrence || [],
    quarterlyTFIDF: v?.seasons.map((list) => list.map((t) => [t.word, t.count])) || [],
    recurringOpeningTerms: [...styles]
      .filter(([, n]) => n >= 3)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15),
    samples,
  };
}
async function prepare(report, opts) {
  const file = scopePath(report);
  const meta = readJSON(file, 128 * 1024);
  const ticket = meta.ticket;
  check(
    meta.digest === hash(ticket, scope(opts), meta.year, meta.zone, meta.now, meta.lang),
    '来源与报告不一致，或该报告已完成解读。',
  );
  if (path.basename(report) === 'index.html') {
    check(
      meta.details &&
        fs.lstatSync(report).isFile() &&
        fs.readFileSync(report, 'utf8').includes('<!--annual-reading-' + ticket + '-->'),
      '私版已完成解读。',
    );
  }
  const year = meta.year;
  const settings = {
    ...opts,
    year,
    zone: meta.zone,
    lang: meta.lang,
    now: meta.now,
    from: Date.UTC(year, 0, 1) - 86400000,
    to: Math.min(meta.now, Date.UTC(year + 1, 0, 2)),
    local: true,
    redact: true,
    quotes: false,
  };
  const local = opts.demo ? require('./demo.cjs').demo(settings) : await collect(opts.inputs, settings);
  const data = merge([local, ...opts.files.flatMap((f) => unpack(f, process.env.AAR_PASSWORD))]);
  check(
    !Object.values(local.stats).some((stat) => stat.issues.unreadable || stat.issues.missing),
    '原来源不可读，请检查路径与访问权限。',
  );
  const profile = material(data, settings);
  check(profile.coverage.usableAfterMasking > 0, '没有可用于解读的消息。');
  const proof = hash(ticket, 'posters', meta.digest);
  return { status: 'ready', ticket: path.basename(report) === 'index.html' ? ticket : proof, profile };
}
function scopePath(report) {
  check(
    ['analysis-scope.json', 'index.html'].includes(path.basename(report)) &&
      path.basename(path.dirname(report)) === 'private',
    '请选择本机生成的分析凭据。',
  );
  return path.join(path.dirname(report), 'analysis-scope.json');
}
function bind(target, opts, ticket, s) {
  const { year, zone, now, lang, details, theme, nickname, demo } = opts;
  const digest = hash(ticket, scope(opts), year, zone, now, lang);
  const view = require('./report/story.cjs').story(s, opts);
  const { name, range } = view;
  const ids = s.posterPlan.map((x) => x.id);
  // Only sparse decks need their public display values again for a changed page count.
  const redraw = ids.includes('impression') && ids.includes('letter') ? undefined : view;
  const file = path.join(target, 'private', 'analysis-scope.json');
  fs.mkdirSync(path.dirname(file), { mode: 0o700, recursive: true });
  fs.writeFileSync(
    file,
    JSON.stringify({
      year,
      zone,
      now,
      lang,
      digest,
      ticket,
      details,
      theme,
      demo,
      name,
      range,
      ids,
      redraw,
      rangeStart: s.rangeStart,
      rangeEnd: s.rangeEnd,
    }),
    { mode: 0o600, flag: 'wx' },
  );
}
function validateNote(note, en) {
  function field(value, n) {
    check(
      typeof value === 'string' &&
        value.trim() &&
        value.length <= n &&
        !/[<>@/\\\x00-\x1f]|https?:|www\.|\d{5,}|[\u202a-\u202e\u2066-\u2069]/i.test(value),
      '请检查海报文案的字数和敏感内容。',
    );
    return value.trim();
  }
  check(
    Array.isArray(note?.keywords) &&
      note.keywords.length >= 1 &&
      note.keywords.length <= 5 &&
      Array.isArray(note.letter) &&
      [2, 3].includes(note.letter.length),
    '请提供关键词和两至三行交接信。',
  );
  const keywords = note.keywords.map((t) => field(t, en ? 18 : 7));
  check(new Set(keywords).size === keywords.length, '关键词不能重复。');
  return {
    keywords,
    impression: field(note.impression, en ? 36 : 14),
    letter: note.letter.map((t) => field(t, en ? 32 : 14)),
    why: field(note.why, en ? 74 : 32),
    ai: true,
  };
}
async function personalize(file, proof, note) {
  check(scopePath(file) === file, '请传入分析凭据。');
  const meta = readJSON(file, 128 * 1024);
  check(proof === hash(meta.ticket, 'posters', meta.digest), '票据不匹配。');
  const copy = validateNote(note, meta.lang === 'en');
  const root = path.dirname(path.dirname(file));
  const result = await require('./report/render.cjs').personalized(root, meta, copy);
  fs.unlinkSync(file);
  return result;
}
module.exports = { prepare, bind, consent, personalize, validateNote };
