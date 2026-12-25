const { display } = require('./value.cjs');
const { isoDay } = require('./core.cjs');
const day = 86400000;
function tally(rows, key, weight = () => 1) {
  const map = new Map();
  for (const e of rows) {
    const id = key(e);
    if (id) map.set(id, (map.get(id) || 0) + weight(e));
  }
  return [...map].sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
}
function migration(users, usage, local, paper) {
  // Never switch the denominator midway through a timeline.
  const label = paper ? (e) => e.sku ? display(e) : e.model : display;
  const byMessage = paper ? users.length > 0 : users.some((e) => label(e));
  const rows = byMessage ? users : usage;
  const weight = byMessage ? () => 1 : (e) => e.tokens;
  const annual = tally(rows, label, weight);
  if (!annual.length) return null;
  const legend = annual.slice(0, paper ? 3 : 4).map(([id]) => id);
  const buckets = Array.from({ length: 12 }, () => []);
  for (const e of rows) buckets[+local(e.at).day.slice(5, 7) - 1].push(e);
  function breakdown(group, rank, monthly) {
    const total = group.reduce((n, e) => n + weight(e), 0);
    const known = rank.reduce((n, [, x]) => n + x, 0),
      unknown = total - known;
    const leader = rank[0]?.[0],
      gap = rank[0]?.[1] - (rank[1]?.[1] || 0);
    const observations = paper ? group.length : byMessage ? known : group.filter((e) => e.tokens && label(e)).length;
    const status = !total
      ? 'empty'
      : !known
        ? 'unknown'
        : monthly && observations < 10
          ? 'sparse'
          : !gap
            ? 'tie'
            : paper && (known < total * 0.8 || gap <= unknown)
              ? 'uncertain'
              : 'clear';
    const counts = new Map(rank),
      values = legend.map((id) => counts.get(id) || 0);
    return {
      total,
      known,
      unknown,
      values,
      other: known - values.reduce((a, b) => a + b, 0),
      status,
      leader: status === 'clear' ? leader : null,
    };
  }
  const months = buckets.map((g, i) => ({ month: i + 1, ...breakdown(g, tally(g, label, weight), true) }));
  const runs = [],
    changes = [];
  for (const m of months) {
    if (!m.leader) continue;
    const prev = runs.at(-1);
    if (prev?.end === m.month - 1 && prev.model === m.leader) prev.end = m.month;
    else {
      if (prev?.end === m.month - 1) changes.push({ month: m.month, from: prev.model, to: m.leader });
      runs.push({ start: m.month, end: m.month, model: m.leader });
    }
  }
  return {
    unit: byMessage ? 'messages' : 'tokens',
    legend,
    annual: breakdown(rows, annual, false),
    months,
    runs,
    changes,
  };
}

function threads(users, local, paper) {
  const limits = paper ? [10, 50, 200] : [10, 100, 299];
  const groups = new Map(),
    calendar = new Map(),
    lengths = [],
    bins = [0, 0, 0, 0];
  let total = 0,
    night = 0;
  for (const e of users) {
    const { day: d, time, hour } = local(e.at);
    if (!groups.has(e.session))
      groups.set(e.session, { first: d, start: time, days: new Set(), messages: 0 });
    const item = groups.get(e.session);
    item.last = d;
    item.end = time;
    item.days.add(d);
    item.messages++;
    if (!calendar.has(d)) calendar.set(d, { day: d, count: 0, ids: new Set() });
    const date = calendar.get(d);
    date.count++;
    date.ids.add(e.session);
    if (hour >= 20 || hour < 6) night++;
    if (e.chars > 0) {
      lengths.push(e.chars);
      total += e.chars;
      bins[limits.filter((max) => e.chars > max).length]++;
    }
  }
  let longest = null,
    crossDay = 0;
  for (const t of groups.values()) {
    if (t.days.size > 1) crossDay++;
    if (t.messages < 2) continue;
    const span = (Date.parse(t.last) - Date.parse(t.first)) / day + 1;
    if (
      !longest ||
      span > longest.span ||
      (span === longest.span &&
        (t.days.size > longest.days.size ||
          (t.days.size === longest.days.size && t.messages > longest.messages)))
    )
      longest = { ...t, span };
  }
  if (longest) longest.days = [...longest.days];
  const days = [...calendar.values()].sort((a, b) => b.count - a.count);
  const peaks = days
    .filter((t) => t.count === days[0].count)
    .map(({ day, count, ids }) => ({ day, count, sessions: ids.size }));
  lengths.sort((a, b) => a - b);
  const n = lengths.length;
  const typing = n
    ? { total, n, bins, median: (lengths[(n - 1) >> 1] + lengths[n >> 1]) / 2, max: lengths.at(-1) }
    : null;
  return {
    typing,
    longest,
    peaks: peaks.length === days.length ? [] : peaks,
    night,
    crossDay,
    short: lengths.filter((x) => x <= 20).length,
  };
}
function repeated(rows, key) {
  const map = new Map();
  for (const e of rows)
    for (const id of e.signals[key]) {
      if (!map.has(id)) map.set(id, { id, messages: 0, sessions: new Set() });
      const item = map.get(id);
      item.messages++;
      item.sessions.add(e.session);
    }
  return [...map.values()]
    .map((t) => ({ ...t, sessions: t.sessions.size }))
    .sort((a, b) => b.sessions - a.sessions || b.messages - a.messages || a.id.localeCompare(b.id));
}
// Count only consecutive pairs of requests of the same thread, never infer that AI complied.
function sequences(rows) {
  const state = new Map(),
    paths = new Map();
  for (const e of rows) {
    const before = state.get(e.session);
    const current = e.analyzed && e.signals ? [...e.signals.controls, ...e.signals.uses] : [];
    if (before && e.at > before.at && e.at - before.at <= day)
      for (const from of before.current) {
        for (const to of current) {
          if (from === to) continue;
          const id = from + '>' + to;
          if (!paths.has(id)) paths.set(id, { from, to, threads: new Set() });
          paths.get(id).threads.add(e.session);
        }
      }
    state.set(e.session, { at: e.at, current });
  }
  return [...paths.values()]
    .map(({ from, to, threads }) => ({ from, to, sessions: threads.size }))
    .filter((p) => p.sessions >= 3)
    .sort((a, b) => b.sessions - a.sessions || a.from.localeCompare(b.from) || a.to.localeCompare(b.to))
    .slice(0, 12);
}
// One message may contain both a request and a thank-you. Count it once
// in the overall rate but keep both facets available for writing the card.
const hasCourtesy = (e) => e.analyzed && e.signals && e.signals.lang !== 'other';
function courtesyStats(rows) {
  const sample = rows.filter(hasCourtesy);
  const n = sample.length;
  if (!n) return null;
  const hits = sample.filter((e) => e.signals.courtesy.length).length;
  const types = repeated(sample, 'courtesy');
  return {
    total: rows.length,
    n,
    hits,
    rate: hits / n,
    types,
    thanks: types.find((t) => t.id === 'thanks')?.messages ?? 0,
    zh: sample.filter((e) => e.signals.lang === 'zh').length / n,
  };
}
function politeness(users, local, paper) {
  const candidates = [];
  for (const source of new Set(users.map((e) => e.source))) {
    const rows = users.filter((e) => e.source === source);
    // Unlabeled imports must not move the comparison windows.
    const sample = paper ? rows : rows.filter(hasCourtesy);
    if (!sample.length) continue;
    const first = Date.parse(local(sample[0].at).day),
      last = Date.parse(local(sample.at(-1).at).day);
    if (last - first < 89 * day) continue;
    const windows = [first, last - 29 * day].map((at) => {
      const start = isoDay(at),
        end = isoDay(at + 29 * day);
      const all = rows.filter((e) => {
        const d = local(e.at).day;
        return d >= start && d <= end;
      });
      return { start, end, ...courtesyStats(all) };
    });
    const [a, b] = windows;
    if (windows.some((x) => !x.n || x.n < 20 || (paper && x.n < x.total * 0.8)) || Math.abs(a.zh - b.zh) > 0.3) continue;
    // Editorial filter. Messages from a single conversation aren't independent.
    const hits = a.hits + b.hits;
    const pooled = hits / (a.n + b.n);
    const se = Math.sqrt(pooled * (1 - pooled) * (1 / a.n + 1 / b.n));
    const change = b.rate - a.rate;
    const clear = hits >= 8 && Math.abs(change) + 1e-12 >= Math.max(0.05, 1.96 * se);
    candidates.push({ source, windows, points: +(change * 100).toFixed(1), clear });
  }
  // Choose coverage, never the biggest swing.
  return (
    candidates.sort(
      (a, b) =>
        Math.min(...b.windows.map((w) => w.n)) - Math.min(...a.windows.map((w) => w.n)) ||
        a.source.localeCompare(b.source),
    )[0] || null
  );
}
// One unlock per local active day. Only user timestamps and thread IDs are needed.
function achievements(users, local) {
  const totals = { parallel: 0, marathon: 0, switch: 0, comeback: 0 };
  const last = new Map();
  let date, counts, unlocked, prev, n = 0;
  for (const e of users) {
    const current = local(e.at).day;
    if (date !== current) {
      date = current;
      counts = new Map();
      unlocked = new Set();
      prev = null;
      n++;
    }
    const unlock = (key) => {
      if (!unlocked.has(key)) totals[key]++;
      unlocked.add(key);
    };
    const count = (counts.get(e.session) || 0) + 1;
    counts.set(e.session, count);
    if (counts.size === 3) unlock('parallel');
    if (count === 10) unlock('marathon');
    if (prev && prev.session !== e.session && e.at > prev.at && e.at - prev.at <= 60000) unlock('switch');
    if (e.at - last.get(e.session) >= 7 * day) unlock('comeback');
    last.set(e.session, e.at);
    prev = e;
  }
  return Object.entries(totals).map(([id, hits]) => ({ id, hits, n }));
}

function yearbook(s, users, usage, calls, local, theme = 'cosmos') {
  const paper = theme === 'paper';
  const models = migration(users, usage, local, paper);
  const { typing, longest, peaks, night, crossDay, short } = threads(users, local, paper);
  const axes = [];
  if (users.length >= 20) {
    if (s.sessions >= 5) axes.push({ id: 'return', hits: crossDay, n: s.sessions });
    if (typing?.n >= 20) axes.push({ id: 'short', hits: short, n: typing.n });
    axes.push({ id: 'night', hits: night, n: users.length });
    // Preserve the original minimum of 16 known messages even when other devices are added.
    if (paper ? s.known >= users.length * 0.8 : s.known >= 16)
      axes.push({ id: 'loyal', hits: s.modelRanking[0][1], n: s.known });
  }
  const rows = users.filter((e) => e.analyzed && e.signals);
  const language = {
    n: rows.length,
    sessions: new Set(rows.map((e) => e.session)).size,
    paths: sequences(users),
    uses: repeated(rows, 'uses'),
    controls: repeated(rows, 'controls'),
    courtesy: repeated(rows, 'courtesy'),
    annualCourtesy: courtesyStats(users),
    trend: rows.length ? politeness(users, local, paper) : null,
  };
  const tools = calls.length
    ? {
        n: calls.length,
        bySource: tally(calls, (e) => e.source),
        categories: tally(calls, (e) => e.category),
      }
    : null;
  const subagent = s.work.byRole.subagent
    ? {
        tokens: s.work.byRole.subagent,
        known: usage.reduce((n, e) => n + (e.role && e.role !== 'unknown' ? e.tokens : 0), 0),
      }
    : null;
  const awards = theme === 'cosmos' && users.length >= 20 ? achievements(users, local) : [];
  return { models, tools, subagent, typing, longest, peaks, axes, language, ...(awards.length ? { awards } : {}) };
}
module.exports = { yearbook };
