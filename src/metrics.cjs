const { language } = require('./language.cjs');
const { highlights } = require('./highlights.cjs');
const { clock, isoDay, habits, pad, clients, check, Problem } = require('./core.cjs');
const dayMs = 86400000;
function rank(values) {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
  return [...counts].sort(([a, x], [b, y]) => y - x || String(a).localeCompare(String(b)));
}
function windows(users, width, end) {
  let last = 0,
    total = 0;
  for (const e of users) {
    const until = Math.min(e.at + width * 60000, end);
    total += Math.max(0, until - Math.max(e.at, last));
    last = until;
  }
  return Math.round(total / 60000);
}
// Only compare samples from the same client. These are patterns, not inferred productivity.
function evolution(users, local) {
  const groups = new Map();
  for (const e of users) {
    if (!e.analyzed) continue;
    if (!groups.has(e.source)) groups.set(e.source, []);
    groups.get(e.source).push(e);
  }
  let result = null;
  for (const [source, list] of groups) {
    const dates = list.map((e) => local(e.at).day);
    const first = Date.parse(dates[0]),
      last = Date.parse(dates.at(-1));
    if (last - first < 89 * dayMs) continue;
    const intervals = [
      [first, first + 29 * dayMs],
      [last - 29 * dayMs, last],
    ];
    const sets = intervals.map(([a, b]) =>
      list.filter((_, i) => dates[i] >= isoDay(a) && dates[i] <= isoDay(b)),
    );
    if (sets.some((set) => set.length < 20)) continue;
    for (const [id, [label]] of Object.entries(habits)) {
      const samples = sets.map((set, i) => ({
        first: isoDay(intervals[i][0]),
        last: isoDay(intervals[i][1]),
        n: set.length,
        hits: set.filter((e) => e.tags.includes(id)).length,
      }));
      const change = samples[1].hits / samples[1].n - samples[0].hits / samples[0].n;
      if (Math.abs(change) >= 0.05 && (!result || Math.abs(result.change) < Math.abs(change)))
        result = { source, label, samples, change };
    }
  }
  return result;
}
function summarize(data, options) {
  const { year, zone, now } = options;
  const local = clock(zone);
  const inside = (e) => e.at <= now && local(e.at).day.startsWith(year + '-');
  const events = data.events.filter(inside),
    users = events.filter((e) => e.kind === 'user'),
    usage = events.filter((e) => e.kind === 'usage');
  const audit = events.filter((e) => e.kind === 'audit');
  if (!events.length) {
    const error = new Problem('所选年份没有可读事件。请确认年份、来源和日志保留期限。');
    error.code = 'NO_RECORDS';
    throw error;
  }
  const active = new Map(),
    months = Array(12).fill(0),
    bySource = {};
  for (const s of Object.keys(data.stats))
    bySource[s] = { users: 0, calls: 0, tokens: 0, days: new Set(), first: null, last: null };
  for (const e of events) {
    const { day, hour } = local(e.at),
      m = Number(day.slice(5, 7)) - 1;
    const b = bySource[e.source];
    check(b, '合并包的来源与事件不一致。');
    b.first ??= day;
    b.last = day;
    if (e.kind === 'user') {
      b.users++;
      b.days.add(day);
      months[m]++;
      if (!active.has(day)) active.set(day, hour);
    } else if (e.kind === 'usage') {
      b.tokens += e.tokens;
      b.calls++;
    }
  }
  for (const b of Object.values(bySource)) b.days = b.days.size;
  const days = [...active.keys()];
  let longest = 0,
    current = 0,
    previous = -Infinity,
    streakEnd = '';
  for (const d of days) {
    const n = Date.parse(d);
    current = n === previous + dayMs ? current + 1 : 1;
    if (current > longest) {
      longest = current;
      streakEnd = d;
    }
    previous = n;
  }
  const hours = rank(users.map((e) => local(e.at).hour));
  const firstHours = rank([...active.values()].map((hour) => Math.floor(hour / 6) * 6));
  const models = rank(users.map((e) => e.model).filter(Boolean));
  const known = models.reduce((a, b) => a + b[1], 0);
  const winner =
    known > 0 && known >= users.length * 0.8 && models[0][1] - (models[1]?.[1] || 0) > users.length - known;
  const frequency = rank(users.map((e) => e.source));
  const sessions = new Set(users.map((e) => e.session)).size;
  const textCount = users.filter((e) => e.analyzed).length;
  const behaviors = Object.entries(habits)
    .map(([id, [label]]) => {
      const matches = users.filter((e) => e.tags.includes(id)),
        dates = new Set(matches.map((e) => local(e.at).day));
      return {
        id,
        label,
        count: matches.length,
        sessions: new Set(matches.map((e) => e.session)).size,
        days: dates.size,
        dates: [...dates].slice(0, 5),
      };
    })
    .filter((b) => b.count)
    .sort((a, b) => b.count - a.count);
  let returns = 0,
    finish = 0,
    largestGap = 0;
  const next = new Map();
  for (let i = users.length - 1; i >= 0; i--) {
    const u = users[i],
      following = next.get(u.session);
    if (following) largestGap = Math.max(largestGap, following - u.at);
    if (
      u.tags.includes('finish') &&
      u.at + 1800000 <= now &&
      local(u.at + 1800000).day.startsWith(year + '-')
    ) {
      finish++;
      if (following - u.at <= 1800000) returns++;
    }
    next.set(u.session, u.at);
  }
  const tokens = usage.reduce((sum, e) => sum + e.tokens, 0);
  const audits = {};
  for (const e of audit) {
    const key = e.app + '/' + e.channel,
      b = (audits[key] ??= { calls: 0, input: 0, output: 0, micros: 0, priced: 0 });
    b.calls++;
    b.input += e.input;
    b.output += e.output;
    b.micros += e.micros;
    if (e.micros) b.priced++;
  }
  // Find the exact local year end even for fractional UTC offsets.
  let lo = Date.UTC(year, 11, 30),
    hi = Date.UTC(year + 1, 0, 2);
  while (hi - lo > 1) {
    let m = Math.floor((lo + hi) / 2);
    if (local(m).day.startsWith(year + '-')) lo = m;
    else hi = m;
  }
  const minutes = [2, 5, 10].map((n) => windows(users, n, Math.min(now, hi)));
  const devices = data.segments.map((s) => {
    const rows = s.events.filter(inside);
    return {
      sources: Object.keys(s.stats),
      uniqueUsers: new Set(rows.filter((e) => e.kind === 'user').map((e) => e.id)).size,
    };
  });
  const reconciliation = data.groups && require('./reconciliation.cjs').reconcile(data.groups, data, inside);
  const summary = {
    ...highlights(users, usage, local),
    language: language(users),
    recurring: require('./deep.cjs').evidence(users, local),
    vocabulary: require('./vocabulary.cjs').analyze(users, local),
    year,
    zone,
    through: local(Math.min(now, hi - 1)).day,
    rangeStart: local(events[0].at).day,
    rangeEnd: local(events.at(-1).at).day,
    days: days.length,
    dayList: days,
    first: days[0] || local(events[0].at).day,
    last: days.at(-1) || local(events.at(-1).at).day,
    longest,
    streakEnd,
    months,
    hours,
    firstHours,
    keywords: rank(users.flatMap((e) => (e.analyzed ? e.keywords || [] : []))).slice(0, 5),
    modelRanking: rank(users.map(require('./value.cjs').display).filter(Boolean)),
    estimate: require('./value.cjs').estimate(usage),
    models,
    known,
    winner,
    frequency,
    sessions,
    users: users.length,
    textCount,
    evolution: evolution(users, local),
    chars: users.reduce((a, b) => Math.max(a, b.chars), 0),
    behaviors,
    returns,
    finish,
    gap: Math.floor(largestGap / dayMs),
    minutes,
    tokens,
    usage: usage.length,
    usageModels: rank(usage.map((e) => e.model).filter(Boolean)),
    audits,
    bySource,
    devices,
    stats: data.stats,
    reconciliation,
    duplicates: reconciliation?.duplicates ?? data.duplicates,
    conflicts: reconciliation?.conflicts ?? data.conflicts,
    paid: options.paid ?? null,
  };
  summary.yearbook = require('./yearbook.cjs').yearbook(
    summary,
    users,
    usage,
    events.filter((e) => e.kind === 'tool'),
    local,
  );
  summary.posterPlan = require('./report/plan.cjs').plan(summary, options.lang === 'en');
  return summary;
}
module.exports = { summarize, rank };
