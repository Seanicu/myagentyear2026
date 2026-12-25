const { catalog, translator } = require('./presets.cjs');
const { courtesyCard } = require('./courtesy.cjs');
const { voice } = require('./voice.cjs');
function plan(s, en, theme = 'cosmos', draft) {
  const presets = catalog(theme, draft);
  const tCopy = translator({ en, presets });
  const { tasks } = presets.uses, { tools: toolNames } = presets.work;
  const { labels: directions, reminders } = presets.direction;
  const paper = theme === 'paper';
  const list = [],
    say = (zh, eng) => (en ? eng : zh),
    i = +en;
  const { models, peaks, typing, longest: t, tools, subagent, axes, language: l } = s.yearbook;
  const uses = l.uses.filter((x) => x.sessions >= 2),
    controls = l.controls.filter((x) => x.sessions >= 2);
  const courtesy = courtesyCard(l, tools, en, paper, presets);
  const count = (n) => n.toLocaleString('en-US');
  const month = (n) =>
    ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][n - 1];
  const date = (d) =>
    en ? month(+d.slice(5, 7)) + ' ' + +d.slice(8) : +d.slice(5, 7) + ' 月 ' + +d.slice(8) + ' 日';
  function add(id, title, fields = {}) {
    list.push({ id, title, ...fields });
  }
  const v = s.users ? voice(s, en, presets) : null;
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
      ? tCopy('models.modelsThisMonth')
      : lead
        ? unit === 'messages'
          ? tCopy('models.yourFavoriteModelThisYear')
          : tCopy('models.yourMostUsedModelBy')
        : tCopy('models.modelsThisYear');
    add('models', single && lead ? tCopy('models.thisMonthSLeader') : title, {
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
    add('work', tCopy('work.thisYearYourAgentMade'), {
      unit: 'calls',
      ...(theme === 'cosmos' ? { messages: s.users } : {}),
      n: tools.n,
      sources: tools.bySource,
      rows: tools.categories.slice(0, 3).map(([key, n]) => [toolNames[key][i], n]),
      caption: tCopy('work.recordedToolCallsIncludingRetries'),
    });
  else if (subagent)
    add('work', tCopy('work.aLittleHelpFromSubagents'), {
      unit: 'tokens',
      ...subagent,
      caption: tCopy('work.shareOfTokensWithKnown'),
    });
  if (s.users)
    add('rhythm', say('你常在什么时候来？', 'When did you stop by?'), {
      weekdays: s.rhythm.weekdays,
      hourly: s.rhythm.hourly,
    });
  if (typing?.n > 1)
    add('typing', tCopy('typing.whatYouWroteToAI'), {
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
    add('direction', tCopy('direction.title'), {
      sessions: l.sessions,
      reminder: reminders[controls[0].id][i],
      rows: controls.slice(0, 3).map((x) => ({ ...x, label: directions[x.id][i] })),
      caption:
        controls.length === 1 || controls[0].sessions > controls[1].sessions
          ? tCopy('direction.caption', {
              reminder: reminders[controls[0].id][i],
              label: directions[controls[0].id][i],
              sessions: controls[0].sessions,
            })
          : tCopy('direction.tiedCaption'),
    });
  const thanks = !courtesy && l.courtesy.find((x) => x.id === 'thanks' && x.messages >= 2);
  if (v && (v.dialects.some(([, n]) => n) || v.actions.length || thanks))
    add('phrases', tCopy('phrases.yourProgrammingLanguage'), {
      rows: v.dialects.some(([, n]) => n) ? v.dialects.filter(([, n]) => n) : v.actions,
      ...(thanks ? { thanks: thanks.messages } : {}),
    });
  if (courtesy) {
    // Keep trend data for the summary. The Cosmos punchline always uses the annual rate.
    if (theme === 'cosmos') {
      courtesy.annual = l.annualCourtesy;
      courtesy.title = tCopy('courtesy.cosmosHeading');
      courtesy.punchline = tCopy('courtesy.youReWelcome');
    }
    add('courtesy', courtesy.title, courtesy);
  }
  if (theme === 'cosmos') {
    const awards = s.yearbook.awards || [];
    if (awards.some((x) => x.hits))
      add('style', tCopy('style.cosmosAwards'), {
        awards: true,
        rows: awards.map((x) => ({ ...x, labels: presets.style.cosmosPoles[x.id][i] })),
      });
  } else if (axes.length >= 3)
    add('style', tCopy('style.whichSideAreYouOn'), {
      rows: axes.map((x) => ({ ...x, labels: presets.style.poles[x.id][i] })),
      caption: tCopy('style.caption'),
    });
  if (v && (v.keywords.length || v.observed || uses.length === 1))
    add('impression', tCopy('impression.throughYourAgentSEyes'), {
      keywords: v.keywords,
      ...(v.observed ? { impression: v.impression } : {}),
      ...(uses.length === 1 ? { use: tasks[uses[0].id][i] } : {}),
    });
  if (v?.handoff)
    add('letter', tCopy('letter.toTheNextAgent'), { letter: v.letter, why: v.why });
  if (!list.length) return [];
  list.unshift({ id: 'cover', title: say('我的 Agent 年度报告', 'My Agent year') });
  add('closing', say('明年，接着聊', 'Until next year'));
  return list.map((page, j) => ({ ...page, number: j + 1, total: list.length }));
}
module.exports = { plan };
