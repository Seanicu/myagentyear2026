const { clients, clock } = require('../core.cjs');
const fmt = (n) => n.toLocaleString('en-US');
const compact = (n) =>
  n >= 1e8 ? +(n / 1e8).toFixed(2) + ' 亿' : n >= 1e4 ? +(n / 1e4).toFixed(2) + ' 万' : fmt(n);
const md = (d) => +d.slice(5, 7) + ' 月 ' + +d.slice(8, 10) + ' 日';
const leading = (items) => items.filter((i) => i[1] === items[0]?.[1]);
// A headline always has a checkable observation. No text analysis is needed.
function moments(s) {
  if (!s.users) return [];
  const r = s.rhythm,
    scenes = [];
  function add(topic, title, caption, score = 0) {
    scenes.push({ topic, title, caption, score });
  }
  if (r.midnight)
    add(
      '跨午夜',
      '聊到明天',
      `有 ${fmt(r.midnight)} 次，同一段对话里的两条消息在半小时内跨过了午夜。`,
      (r.midnight / s.days) * 5,
    );
  if (r.mostDays >= 3)
    add(
      '总有下文',
      '未完待续',
      `同一段对话里，你在 ${fmt(r.mostDays)} 个不同的日子留下了消息。`,
      r.mostDays / s.days,
    );
  if (r.widest.sessions >= 2)
    add(
      '分身有术',
      '一心多用',
      `${md(r.widest.day)}，你在 ${fmt(r.widest.sessions)} 段对话里发了 ${fmt(r.widest.count)} 条消息。`,
      r.widest.sessions / 12,
    );
  if (r.short >= 3 && r.short * 3 >= s.users)
    add(
      '惜字如金',
      '长话短说',
      `${fmt(s.users)} 条消息里，${fmt(r.short)} 条不超过 5 个字符。`,
      r.short / s.users,
    );
  if (r.late && r.late * 4 >= s.users)
    add('深夜场', '夜还长', `晚上 11 点到清晨 5 点，你发了 ${fmt(r.late)} 条消息。`, r.late / s.users);
  if (r.oneShot >= 3 && r.oneShot * 2 >= s.sessions)
    add('一句就够了', '说走就走', `${fmt(r.oneShot)} 段对话里，你只发过一条消息。`, r.oneShot / s.sessions);
  add('年度发言峰值', '这一天', `${md(r.busiest.day)}，你一共发了 ${fmt(r.busiest.count)} 条消息。`);
  return scenes.sort((a, b) => b.score - a.score);
}
const { equivalent } = require('../value.cjs');
const { voice } = require('./voice.cjs');
const english = require('../en.cjs');
function story(s, opts = {}) {
  const { lang = 'zh', nickname, theme = 'cosmos', demo = false, quote, opening, sharePaid } = opts;
  const en = lang === 'en',
    r = s.rhythm;
  const date = en ? english.md : md;
  const day = (d) => d.slice(5).replace('-', '.');
  const range = [...new Set([day(s.rangeStart), day(s.rangeEnd)])].join(' – ');
  const scenes = en ? require('./story-en.cjs').scenes(s) : moments(s);
  const { covered, usd } = s.estimate;
  const paid = sharePaid && s.paid ? '¥' + fmt(+(s.paid.subscription + s.paid.api).toFixed(2)) : null;
  const book = equivalent(s.tokens, lang);
  const money = usd == null ? null : usd < 0.01 ? '< $0.01' : '$' + fmt(+usd.toFixed(2));
  const coverage =
    !covered || covered === s.tokens
      ? ''
      : ((covered / s.tokens) * 100)
          .toFixed(1)
          .replace(/^100\.0$/, '>99.9')
          .replace(/^0\.0$/, '<0.1') + '%';
  const copies = book && fmt(+book.copies.toFixed(book.copies < 1 ? 2 : book.copies < 10 ? 1 : 0));
  const tiny = book?.copies < 0.01;
  const billing = {
    tokens: s.tokens ? fmt(s.tokens) : null,
    money,
    paid,
    coverage,
    books:
      book &&
      (en
        ? `${tiny ? '< 0.01' : '≈ ' + copies} × ${book.book}`
        : `${tiny ? '不到 0.01' : '约等于 ' + copies} 本《${book.book}》`),
    audit: !s.users && !s.tokens ? Object.keys(s.audits).length : 0,
  };
  const startDate = en ? date(s.first) + ', ' + s.year : s.year + ' 年 ' + date(s.first);
  // The demo clock includes all fixture events. Cap its displayed period at today
  // when possible, without excluding events for a future or simulated year.
  const today = demo ? clock(s.zone)(Date.now()).day : s.through;
  const end = today < s.rangeEnd ? s.rangeEnd : today < s.through ? today : s.through;
  const period = startDate + (s.first === end ? '' : ' - ' + date(end));
  const base = {
    en,
    theme,
    demo,
    range,
    year: String(s.year),
    onlyUsage: !s.users,
    plan: s.posterPlan,
    models: s.yearbook.models,
    thread: s.yearbook.longest,
    name: nickname || (demo ? (en ? 'Alex' : '阿澈') : en ? 'My year' : '我的年度报告'),
    billing,
    messages: fmt(s.users),
    opening: opening ? '“' + opening + '”' : en ? 'See you next year' : '明年，接着聊',
    lastIntro: opening
      ? en
        ? 'First words on ' + startDate
        : startDate + '，你发来的第一句话是'
      : theme === 'paper'
        ? en
          ? 'It started on ' + startDate
          : startDate + '，是这份记录的起点'
        : period,
    lastLine: en ? 'Until the next idea' : '下个想法见',
    lastTitle: en ? 'Until next time' : '尾声',
  };
  if (!s.users) return base;
  const models = s.modelRanking,
    top = models[0],
    unknown = s.users - s.known;
  const tied = top && models[1]?.[1] === top[1];
  const favorite = top && s.known >= s.users * 0.8 && top[1] - (models[1]?.[1] || 0) > unknown;
  const rankings = models.length
    ? models
    : s.frequency.map(([id, n]) => [en ? english.client(id) : clients[id], n]);
  const phrase = quote
    ? {
        title: quote.text,
        caption: en
          ? `${quote.count} times across ${quote.sessions} threads.`
          : `在 ${quote.sessions} 段对话里出现了 ${quote.count} 次。`,
      }
    : scenes[0];
  return {
    ...base,
    ...voice(s, en),
    phrase,
    quote: !!quote,
    days: s.days,
    longest: s.longest,
    daily: r.daily,
    through: s.through,
    peak: r.busiest.count,
    total: s.users,
    weekdays: r.weekdays,
    hourly: r.hourly,
    zone: s.zone,
    rankings: rankings.slice(0, 5),
    unknown,
    favorite,
    tied,
    hasModels: !!models.length,
    first: date(s.first),
    sessions: fmt(s.sessions),
  };
}
module.exports = { moments, compact, story, fmt, md, leading };
