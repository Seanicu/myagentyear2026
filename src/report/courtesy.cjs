const { catalog, translator } = require('./presets.cjs');
// Tell one story. The same words can be frequent without changing over time.
function courtesyCard(
  { annualCourtesy: year, trend },
  tools,
  en,
  paper,
  presets = catalog(paper ? 'paper' : undefined),
) {
  const tCopy = translator({ en, presets });
  const say = (zh, eng) => (en ? eng : zh);
  const fmt = (n) => n.toLocaleString('en-US');
  if (trend?.clear) {
    const [first, last] = trend.windows;
    const more = trend.points > 0;
    const thanksOnly = trend.windows.every((w) => w.hits === w.thanks);
    const title = thanksOnly
      ? more
        ? tCopy('courtesy.moreThankYousLately')
        : tCopy('courtesy.fewerThankYousLately')
      : more
        ? tCopy('courtesy.youGotMorePoliteOver')
        : tCopy('courtesy.youGotALittleLess');
    const pct = (w) => +(w.rate * 100).toFixed(1) + '%';
    const caption = tCopy(thanksOnly ? 'courtesy.thanksTrend' : 'courtesy.politeTrend', {
      first: pct(first),
      last: pct(last),
    });
    return { mode: more ? 'rise' : 'fall', title, caption, ...trend };
  }
  // With no usable language labels there is no evidence for a zero.
  if (!year || year.n < 30 || (paper && year.n < year.total * 0.8)) return null;
  const { rate, hits, n, thanks } = year;
  const base = { annual: year };
  const frequency = tCopy('courtesy.ofAnalyzedMessagesIncludedA', { n: fmt(n), hits: fmt(hits) });
  if (rate >= 0.2) {
    const grateful = thanks * 2 >= hits;
    return {
      ...base,
      mode: 'warm',
      title: grateful
        ? tCopy('courtesy.yourAgentCollectedYourThank')
        : tCopy('courtesy.afterAllTheseChatsYou'),
      caption: grateful ? tCopy('courtesy.youSaidThanksInOf', { n: fmt(n), thanks: fmt(thanks) }) : frequency,
    };
  }
  if (rate <= 0.05) {
    if (thanks / n <= 0.01) {
      // The line belongs to the narrator. Don't claim to know how often an AI replied.
      const work = paper && tools?.n >= 100 ? tools.n : null;
      const evidence = tCopy(thanks ? 'courtesy.fewThanks' : 'courtesy.noThanks', {
        n: fmt(n),
        thanks: fmt(thanks),
      });
      const lines = work
        ? [
            say(
              '今年，你的 Agent 调用了 ' + fmt(work) + ' 次工具。',
              'Your Agent made ' + fmt(work) + ' tool calls this year.',
            ),
            evidence,
          ]
        : [evidence];
      return {
        ...base,
        mode: 'dry',
        ...(work ? { calls: work } : {}),
        title: paper
          ? say('你的 Agent 有句话想说。', 'Your Agent saved this line for the yearbook.')
          : tCopy('courtesy.heading'),
        punchline: tCopy('courtesy.youReWelcome'),
        lines,
        caption: lines.join(en ? ' ' : ''),
      };
    }
    return {
      ...base,
      mode: 'direct',
      title: tCopy('courtesy.youUsuallyGetStraightTo'),
      caption: frequency,
    };
  }
  const lead = year.types.slice().sort((a, b) => b.messages - a.messages)[0];
  const titles = {
    thanks: tCopy('courtesy.yourAgentHeardEveryThank'),
    please: tCopy('courtesy.aLittlePleaseGoesA'),
    sorry: tCopy('courtesy.noApologiesNeededHere'),
  };
  return {
    ...base,
    mode: 'habit',
    title: titles[lead.id],
    caption: tCopy('courtesy.' + lead.id, { n: fmt(n), messages: fmt(lead.messages) }),
  };
}
module.exports = { courtesyCard };
