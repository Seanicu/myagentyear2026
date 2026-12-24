const { tasks, directions } = require('../signals.cjs');
const { tools: toolNames } = require('../tools.cjs');
const { courtesyCard } = require('./courtesy.cjs');
const { voice } = require('./voice.cjs');
const reminders = {
  plan: '先讲讲你打算怎么做。',
  verify: '做完了，记得再查一遍。',
  source: '把出处也一起带上。',
  compare: '有几种选择，就摆在一起看。',
  shorter: '说到点上就好。',
  scope: '说好改哪儿，就改哪儿。',
  autonomy: '这回，交给你来定。',
};
const poles = {
  return: [
    ['另开一聊', '旧聊续杯'],
    ['Fresh starts', 'Back to old threads'],
  ],
  short: [
    ['慢慢说', '短句派'],
    ['Long messages', 'Short notes'],
  ],
  night: [
    ['白天见', '夜里聊'],
    ['Daytime', 'After dark'],
  ],
  loyal: [
    ['轮流上场', '主力常驻'],
    ['Mix it up', 'One favorite'],
  ],
};
function plan(s, en, theme) {
  const paper = theme === 'paper';
  const list = [],
    say = (zh, eng) => (en ? eng : zh),
    i = +en;
  const { models, peaks, typing, longest: t, tools, subagent, axes, language: l } = s.yearbook;
  const uses = l.uses.filter((x) => x.sessions >= 2),
    controls = l.controls.filter((x) => x.sessions >= 2);
  const courtesy = courtesyCard(l, tools, en, paper);
  const count = (n) => n.toLocaleString('en-US');
  const month = (n) =>
    ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][n - 1];
  const date = (d) =>
    en ? month(+d.slice(5, 7)) + ' ' + +d.slice(8) : +d.slice(5, 7) + ' 月 ' + +d.slice(8) + ' 日';
  function add(id, title, fields = {}) {
    list.push({ id, title, ...fields });
  }
  const v = s.users ? voice(s, en) : null;
  const p = peaks[0];
  if (s.users)
    add('days', say('你和 Agent 见面的日子', 'Days together'), {
      days: s.days,
      messages: s.users,
      streak: s.longest,
      peaks,
      ...(typing?.n === 1 ? { characters: typing.total } : {}),
      ...(p
        ? {
            caption:
              peaks.length === 1
                ? say(
                    date(p.day) +
                      '最热闹。' +
                      (p.sessions === 1
                        ? '光是一段对话，你就发了 '
                        : '你在 ' + p.sessions + ' 段对话里发了 ') +
                      p.count +
                      ' 条消息。',
                    date(p.day) +
                      ' led with ' +
                      p.count +
                      ' messages in ' +
                      (p.sessions === 1 ? 'one thread.' : p.sessions + ' threads.'),
                  )
                : say(
                    peaks.length + ' 天并列，每天 ' + p.count + ' 条。',
                    peaks.length + ' days tied at ' + p.count + ' messages.',
                  ),
          }
        : {}),
    });
  if (s.tokens)
    add('usage', s.estimate.covered ? say('用量与费用', 'Tokens & cost') : say('年度用量', 'Token usage'), {
      tokens: s.tokens,
      ...(s.estimate.covered ? { estimate: s.estimate } : {}),
    });
  else if (!s.users && Object.keys(s.audits).length) add('usage', 'CC Switch');
  if (models) {
    const { annual, months, changes, unit } = models;
    const active = months.filter((m) => (paper ? m.total : m.known));
    const single = active.length === 1;
    const last = changes.at(-1);
    const lead = single ? active[0].leader : annual.leader;
    const run = models.runs.at(-1);
    const title = single
      ? say('这个月用过的模型', 'Models this month')
      : lead
        ? unit === 'messages'
          ? say('今年，你最爱的模型是：', 'Your favorite model this year')
          : say('今年，用量最多的模型是：', 'Your most used model by tokens')
        : say('这一年用过的模型', 'Models this year');
    add('models', single && lead ? say('这个月的主力', 'This month’s leader') : title, {
      unit,
      ...(lead ? { lead } : {}),
      ...(paper && (last || run?.end > run?.start) ? {
        caption: last
          ? say(
              last.month + ' 月，' + last.to + ' 接过了 ' + last.from + ' 的位置。',
              month(last.month) + ' saw ' + last.to + ' take over from ' + last.from + '.',
            )
          : say(
              run.start + ' 月到 ' + run.end + ' 月，排第一的都是 ' + run.model + '。',
              run.model + ' led from ' + month(run.start) + ' to ' + month(run.end) + '.',
            ),
      } : {}),
    });
  }
  if (tools)
    add('work', say('这一年，你的 Agent 动手进行了', 'This year, your Agent made'), {
      unit: 'calls',
      n: tools.n,
      sources: tools.bySource,
      rows: tools.categories.slice(0, 3).map(([key, n]) => [toolNames[key][i], n]),
      caption: say('按记录到的工具调用计，含重试。', 'Recorded tool calls, including retries.'),
    });
  else if (subagent)
    add('work', say('子 Agent 也来帮忙了', 'A little help from subagents'), {
      unit: 'tokens',
      ...subagent,
      caption: say('占已标明角色的用量', 'Share of tokens with known roles'),
    });
  if (s.users)
    add('rhythm', say('你常在什么时候来？', 'When did you stop by?'), {
      weekdays: s.rhythm.weekdays,
      hourly: s.rhythm.hourly,
    });
  if (typing?.n > 1)
    add('typing', say('你发给 AI 的文字', 'What you wrote to AI'), {
      characters: typing.total,
      n: typing.n,
      max: typing.max,
      median: typing.median,
      bins: typing.bins,
      caption: say(
        '共 ' + count(typing.total) + ' 个字符，最长一条占了 ' + count(typing.max) + ' 个。含粘贴内容。',
        count(typing.total) +
          ' characters, including pasted text. Your longest message had ' +
          count(typing.max) +
          '.',
      ),
    });
  if (t)
    add(
      'thread',
      t.span > 1
        ? say('这段对话，跨了 ' + t.span + ' 天', 'One thread spanned ' + t.span + ' days')
        : say('一段对话，发了 ' + t.messages + ' 条', 'One thread, ' + t.messages + ' messages'),
      {
        caption:
          t.span > 1
            ? say(
                date(t.first) +
                  ' 到 ' +
                  date(t.last) +
                  '。你在 ' +
                  t.days.length +
                  ' 个不同的日子里，发了 ' +
                  t.messages +
                  ' 条消息。',
                date(t.first) +
                  ' to ' +
                  date(t.last) +
                  ' · ' +
                  t.days.length +
                  ' active days · ' +
                  t.messages +
                  ' messages',
              )
            : date(t.first) + ' · ' + t.start + ' – ' + t.end,
      },
    );
  if (uses.length >= 2)
    add('uses', say('你和 AI 一起做过 ' + uses.length + ' 种事', uses.length + ' ways you put AI to work'), {
      sessions: l.sessions,
      rows: uses.map((x) => ({ ...x, label: tasks[x.id][i] })),
    });
  if (controls.length)
    add('direction', say(paper ? '和你搭档，得记住什么？' : '和你搭档，Agent 要记住什么？', 'Working with you'), {
      sessions: l.sessions,
      reminder: say(
        reminders[controls[0].id],
        {
          plan: 'Let’s see the plan first.',
          verify: 'Check it one more time.',
          source: 'Bring the sources, too.',
          compare: 'Show me the options.',
          shorter: 'Keep it short.',
          scope: 'Stick to the brief.',
          autonomy: 'Your call this time.',
        }[controls[0].id],
      ),
      rows: controls.slice(0, 3).map((x) => ({ ...x, label: directions[x.id][i] })),
      caption:
        controls.length === 1 || controls[0].sessions > controls[1].sessions
          ? say(
              reminders[controls[0].id] + '这样的叮嘱，出现在 ' + controls[0].sessions + ' 段对话里。',
              directions[controls[0].id][1] + ' came up in ' + controls[0].sessions + ' threads.',
            )
          : say('这些要求，常常能见到。', 'A few recurring requests.'),
    });
  const thanks = !courtesy && l.courtesy.find((x) => x.id === 'thanks' && x.messages >= 2);
  if (v && (v.dialects.some(([, n]) => n) || v.actions.length || thanks))
    add('phrases', say('你的「编程语言」', 'Your programming language'), {
      rows: v.dialects.some(([, n]) => n) ? v.dialects.filter(([, n]) => n) : v.actions,
      ...(thanks ? { thanks: thanks.messages } : {}),
    });
  if (courtesy) add('courtesy', courtesy.title, courtesy);
  if (axes.length >= 3)
    add('style', say('你是哪一派？', 'Which side are you on?'), {
      rows: axes.map((x) => ({ ...x, labels: !paper && !en && x.id === 'return' ? ['只聊一天', '跨天接着聊'] : poles[x.id][i] })),
      caption: say(
        '短句最多 20 个字符，夜间为 20 点至次日 6 点。',
        'Short ≤ 20 characters. Night runs from 8 pm to 6 am.',
      ),
    });
  if (v && (v.keywords.length || v.observed || uses.length === 1))
    add('impression', say('你的 Agent 眼中的你', 'Through your Agent’s eyes'), {
      keywords: v.keywords,
      ...(v.observed ? { impression: v.impression } : {}),
      ...(uses.length === 1 ? { use: tasks[uses[0].id][i] } : {}),
    });
  if (v?.handoff)
    add('letter', say('写给下一任 Agent', 'To the next Agent'), { letter: v.letter, why: v.why });
  if (!list.length) return [];
  list.unshift({ id: 'cover', title: say('我的 Agent 年度报告', 'My Agent year') });
  add('closing', say('明年，接着聊', 'Until next year'));
  return list.map((page, j) => ({ ...page, number: j + 1, total: list.length }));
}
module.exports = { plan };
