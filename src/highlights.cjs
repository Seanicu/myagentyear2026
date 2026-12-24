function highlights(users, usage, local) {
  const daily = new Map(), threads = new Map();
  const weekdays = Array(7).fill(0), hourly = Array(24).fill(0);
  let late = 0, weekend = 0, short = 0, revisits = 0, midnight = 0;
  for (const e of users) {
    const { day, hour } = local(e.at);
    const weekday = new Date(day).getUTCDay();
    weekdays[(weekday+6)%7]++;
    hourly[hour]++;
    if (weekday === 0 || weekday === 6) weekend++;
    if (hour >= 23 || hour < 5) late++;
    if (e.chars > 0 && e.chars <= 5) short++;
    if (!daily.has(day)) daily.set(day, { day, count: 0, ids: new Set() });
    const bucket = daily.get(day);
    bucket.count++;
    bucket.ids.add(e.session);
    if (!threads.has(e.session)) threads.set(e.session, { count: 0, days: 0 });
    const thread = threads.get(e.session);
    if (thread.day !== day) {
      thread.days++;
      if (thread.day) {
        revisits++;
        if (e.at - thread.at <= 30 * 60000) midnight++;
      }
    }
    Object.assign(thread, { day, at: e.at, count: thread.count + 1 });
  }
  let busiest, widest, longestThread = 0, mostDays = 0, oneShot = 0;
  for (const { day, count, ids } of daily.values()) {
    const item = { day, count, sessions: ids.size };
    if (!busiest || busiest.count < count) busiest = item;
    if (!widest || widest.sessions < ids.size) widest = item;
  }
  for (const t of threads.values()) {
    longestThread = Math.max(longestThread, t.count);
    mostDays = Math.max(mostDays, t.days);
    if (t.count === 1) oneShot++;
  }
  const work = {
    months: Array(12).fill(0), byRole: {}, byModel: [], days: 0, quietDays: 0, quietTokens: 0,
    sessions: new Set(usage.map(e => e.session)).size, extra: 0, extraSessions: 0,
    input: 0, output: 0, cached: 0, reasoning: 0, cacheBase: 0, reasoningBase: 0, unknown: 0,
  };
  const dates = new Map(), models = new Map(), extra = new Set();
  for (const e of usage) {
    const { day } = local(e.at);
    const role = e.role || 'unknown', model = e.model || '未知模型';
    work.months[Number(day.slice(5,7)) - 1] += e.tokens;
    dates.set(day, (dates.get(day) || 0) + e.tokens);
    models.set(model, (models.get(model) || 0) + e.tokens);
    work.byRole[role] = (work.byRole[role] || 0) + e.tokens;
    if (role !== 'main' && role !== 'unknown') {
      work.extra += e.tokens;
      extra.add(e.session);
    }
    const p = e.parts;
    if (!p) { work.unknown += e.tokens; continue; }
    work.input += p.input;
    work.output += p.output;
    if (p.cached != null) { work.cached += p.cached; work.cacheBase += p.input; }
    if (p.reasoning != null) { work.reasoning += p.reasoning; work.reasoningBase += p.output; }
  }
  work.days = dates.size;
  work.extraSessions = extra.size;
  work.byModel = [...models].sort((a,b) => b[1] - a[1]);
  for (const [day, tokens] of dates) {
    if (!daily.has(day)) { work.quietDays++; work.quietTokens += tokens; }
    if (!work.peak || work.peak.tokens < tokens)
      work.peak = { day, tokens, messages: daily.get(day)?.count || 0 };
  }
  return {
    rhythm: { weekdays, hourly, daily:Object.fromEntries([...daily].map(([day,b]) => [day,b.count])),
      busiest, widest, longestThread, mostDays, revisits, midnight, late, weekend, short,
      oneShot, median: median([...threads.values()].map(t => t.count)) },
    work,
  };
}
function median(values) {
  values.sort((a,b) => a-b);
  const i = Math.floor(values.length / 2);
  return values.length % 2 ? values[i] : values.length ? (values[i-1] + values[i]) / 2 : 0;
}
module.exports = { highlights };
