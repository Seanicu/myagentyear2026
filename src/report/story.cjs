const { clients, pad } = require('../core.cjs');
const fmt = (n) => n.toLocaleString('en-US');
const compact = (n) =>
  n >= 1e8 ? +(n / 1e8).toFixed(2) + ' 亿' : n >= 1e4 ? +(n / 1e4).toFixed(2) + ' 万' : fmt(n);
const md = (d) => +d.slice(5, 7) + ' 月 ' + +d.slice(8, 10) + ' 日';
const leading = (items) => items.filter((i) => i[1] === items[0]?.[1]);
const letters = {
  plan: ['动手之前', '先给方案', '等一句确认。'],
  verify: ['说做完了', '还不够', '记得跑测试。'],
  source: ['资料找齐了', '记得留好', '原文和出处。'],
  shorter: ['写完第一稿', '再读一遍', '还能更短吗？'],
  more: ['回答完一个', '别急着走', '还有下一问。'],
  compare: ['给出答案前', '多找几个', '放一起比较。'],
  finish: ['到了最后', '留点时间', '可能还要改。'],
};
// A headline always has a checkable observation. No text analysis is needed.
function moments(s) {
  if (!s.users) return [];
  const r = s.rhythm, scenes = [];
  function add(topic, title, caption, score = 0) { scenes.push({ topic, title, caption, score }); }
  if (r.midnight)
    add('跨午夜', '聊到明天', `有 ${fmt(r.midnight)} 次，同一段对话里的两条消息在半小时内跨过了午夜。`, r.midnight / s.days * 5);
  if (r.mostDays >= 3)
    add('总有下文', '未完待续', `同一段对话里，你在 ${fmt(r.mostDays)} 个不同的日子留下了消息。`, r.mostDays / s.days);
  if (r.widest.sessions >= 2)
    add('分身有术', '一心多用', `${md(r.widest.day)}，你在 ${fmt(r.widest.sessions)} 段对话里发了 ${fmt(r.widest.count)} 条消息。`, r.widest.sessions / 12);
  if (r.short >= 3 && r.short * 3 >= s.users)
    add('惜字如金', '长话短说', `${fmt(s.users)} 条消息里，${fmt(r.short)} 条不超过 5 个字符。`, r.short / s.users);
  if (r.late && r.late * 4 >= s.users)
    add('深夜场', '夜还长', `晚上 11 点到清晨 5 点，你发了 ${fmt(r.late)} 条消息。`, r.late / s.users);
  if (r.oneShot >= 3 && r.oneShot * 2 >= s.sessions)
    add('一句就够了', '说走就走', `${fmt(r.oneShot)} 段对话里，你只发过一条消息。`, r.oneShot / s.sessions);
  add('年度发言峰值', '这一天', `${md(r.busiest.day)}，你一共发了 ${fmt(r.busiest.count)} 条消息。`);
  return scenes.sort((a,b) => b.score - a.score);
}
function story(s, opts = {}) {
  const d = baseStory(s, opts);
  return opts.lang === 'en' ? require('./story-en.cjs').english(d,s,opts) : d;
}
function baseStory(s, { nickname = '', theme = 'paper', sharePaid = false, quote, opening, demo = false } = {}) {
  const scenes = moments(s);
  const { work: w, rhythm: r } = s;
  const solo = s.users && !s.winner && s.frequency.length === 1;
  const habit = s.behaviors.find((x) => x.days >= 3 && x.sessions >= 3);
  const top = s.winner ? s.models[0] : s.frequency[0];
  const tied = !s.winner && leading(s.frequency).length > 1;
  const partner = s.winner ? top[0] : tied ? '并列第一' : clients[top?.[0]];
  const [hour, count] = s.hours[0] || [0, 0];
  const rate = s.users ? Math.round((top[1] * 100) / s.users) : 0;
  const span = (d) => d.slice(5).replace('-', '.');
  const from = span(s.rangeStart),
    to = span(s.rangeEnd);
  const pay = s.paid && sharePaid;
  const auditCount = Object.keys(s.audits).length;
  const peakName = leading(s.hours).length > 1 ? '消息数并列最多的时段' : '消息最密集的一小时';
  let letter, why;
  if (
    s.finish >= 3 &&
    s.returns * 2 > s.finish &&
    s.behaviors.some((b) => b.id === 'finish' && b.sessions >= 3 && b.days >= 3)
  ) {
    letter = ['听到要收尾', '先别急着', '关电脑。'];
    why = `提到最后修改的 ${s.finish} 次里，${s.returns} 次半小时内又发来消息。`;
  } else if (habit) {
    letter = letters[habit.id];
    why = `在 ${habit.days} 个不同的日子里，你都有过类似的表达。`;
  } else if (w.quietDays && s.users) {
    letter = ['安静的日子', '也有数字', '在跳动。'];
    why = `有 ${w.quietDays} 天没读到你的发言，却记下了 ${compact(w.quietTokens)} Token。`;
  } else if (s.gap >= 2) {
    letter = ['旧的对话', '留个书签', '还会再见。'];
    why = `有一段对话，隔了 ${s.gap} 天你又回来了。`;
  } else if (s.longest >= 2) {
    letter = ['合上电脑前', '记下进度', '明天接着聊。'];
    why = `你曾连续 ${s.longest} 天发来消息。`;
  } else {
    letter = ['先听听', '新的想法', '从这里开始。'];
    why = `在记录里，我们的故事从 ${md(s.first)} 开始。`;
  }
  const bursts = habit
    ? {
        topic: '协作习惯',
        title: habit.label,
        caption: `在 ${habit.sessions} 段对话里，${habit.count} 条消息出现过这类表达。`,
      }
    : scenes.find(x => !solo || x.title !== '一心多用') || {
        topic: '对话记录',
        title: fmt(s.sessions) + ' 段',
        caption: `你在这些对话里发来了 ${fmt(s.users)} 条消息。`,
      };
  const billing = pay
    ? {
        title: '已确认的实付金额',
        value: '¥' + fmt(s.paid.subscription + s.paid.api),
        key: '模型用量',
        detail: s.tokens ? compact(s.tokens) + ' Token' : '暂无记录',
        caption: `订阅费 ${fmt(s.paid.subscription)} 元，按量付费 ${fmt(s.paid.api)} 元。`,
      }
    : s.tokens
      ? {
          title: '全年 Token 用量',
          value: compact(s.tokens),
          key: w.extra ? '派生与后台' : '用量最高日',
          detail: w.extra ? compact(w.extra) : md(w.peak.day),
          caption: w.extra
            ? `${fmt(w.extraSessions)} 段派生与后台会话，占总用量的 ${Math.round(w.extra / s.tokens * 100)}%。`
            : `${md(w.peak.day)}，一天用掉 ${compact(w.peak.tokens)} Token。`,
        }
      : s.users
        ? {
            title: '发消息的日子',
            value: fmt(s.days) + ' 天',
            key: '互动时间估算',
            detail: fmt(s.minutes[1]) + ' 分钟',
            caption: '每条消息计 5 分钟，重叠时段只算一次。',
          }
        : {
            title: 'CC Switch 对账',
            value: fmt(auditCount) + ' 组',
            key: '统计范围',
            detail: '按渠道分列',
            caption: '不同渠道可能重复，具体用量请看私版明细。',
          };
  const phrase = quote
    ? {
        topic: '常用短句',
        title: quote.text,
        caption: `这句话出现了 ${quote.count} 次，来自 ${quote.sessions} 段对话。`,
      }
    : bursts;
  return {
    year: String(s.year),
    name: nickname || (demo ? '阿澈' : '可见记录'),
    theme,
    demo,
    range: from === to ? from : from + ' — ' + to,
    days: String(s.days),
    longest: s.longest,
    end: s.streakEnd,
    daysList: new Set(s.dayList),
    messages: fmt(s.users),
    longestText: s.days > 1 && r.busiest.count > 1
      ? `光是 ${md(r.busiest.day)}这一天，你就发了 ${fmt(r.busiest.count)} 条。`
      : `最长的那条消息，记录了 ${fmt(s.chars)} 个字符。`,
    time: pad(hour) + ':00',
    peakName,
    peakDetail: `这一年，${pad(hour)}:00 到 ${pad((hour + 1) % 24)}:00 有 ${fmt(count)} 条消息。`,
    partner: solo ? (r.widest.sessions > 1 ? '一心多用' : '单曲循环') : partner,
    solo,
    rate: solo ? fmt(r.widest.sessions) + ' 段' : rate + '%',
    partnerTitle: solo ? '一天最多聊了几段对话？' : s.winner ? '记录中最常用的模型' : '最常用的客户端',
    partnerDetail: solo ? `${md(r.widest.day)}，你在 ${fmt(r.widest.sessions)} 段对话里发了 ${fmt(r.widest.count)} 条消息。` : tied
      ? `有 ${leading(s.frequency).length} 个客户端并列，各有 ${fmt(top[1])} 条消息。`
      : `${fmt(s.users)} 条消息里，${fmt(top?.[1] || 0)} 条${s.winner ? '关联到这个模型' : '发自这个客户端'}。`,
    phrase,
    billing,
    tokenMonths: s.tokens ? w.months : null,
    letter,
    why,
    opening: opening
      ? '“' + opening + '”'
      : s.users
        ? s.days > 1
          ? '明年，接着聊。'
          : '故事刚开始。'
        : '这一年，留下了记录。',
    lastTitle: opening ? '记录里的第一句话' : s.users ? '回到第一天' : '年度回顾',
    lastIntro: opening ? md(s.first) + '，你发来的第一句话是' : md(s.first) + '，是这份记录的起点。',
    lastLine: opening ? '明年，接着聊。' : s.users ? '下个想法见。' : '明年见。',
    onlyUsage: !s.users,
    receiptTitle: pay ? '年度账单' : s.tokens ? '模型用量' : s.users ? '互动时间' : '用量对账',
  };
}
module.exports = { moments, compact, story, fmt, md, leading };
