// Tell one story. The same words can be frequent without changing over time.
function courtesyCard({ annualCourtesy: year, trend }, tools, en, paper) {
  const say = (zh, eng) => (en ? eng : zh);
  const fmt = (n) => n.toLocaleString('en-US');
  if (trend?.clear) {
    const [first, last] = trend.windows;
    const more = trend.points > 0;
    const thanksOnly = trend.windows.every((w) => w.hits === w.thanks);
    const title = thanksOnly
      ? more
        ? say('后来，你更常说谢谢了', 'More thank-yous lately')
        : say('后来，你少说了几声谢谢', 'Fewer thank-yous lately')
      : more
        ? say('越聊越熟，你倒是越聊越客气。', 'You got more polite over time.')
        : say('聊着聊着，你说话随意了些。', 'You got a little less formal.');
    const pct = (w) => +(w.rate * 100).toFixed(1) + '%';
    const caption = say(
      (thanksOnly ? '道谢' : '礼貌用语') + '在消息中的占比，从 ' + pct(first) + ' 到 ' + pct(last) + '。',
      (thanksOnly ? 'Thank-yous' : 'Polite expressions') +
        ' in ' +
        pct(first) +
        ' of messages at first and ' +
        pct(last) +
        ' later.',
    );
    return { mode: more ? 'rise' : 'fall', title, caption, ...trend };
  }
  // With no usable language labels there is no evidence for a zero.
  if (!year || year.n < 30 || (paper && year.n < year.total * 0.8)) return null;
  const { rate, hits, n, thanks } = year;
  const base = { annual: year };
  const frequency = say(
    '可分析的 ' + fmt(n) + ' 条消息里，' + fmt(hits) + ' 条用了礼貌用语。',
    fmt(hits) + ' of ' + fmt(n) + ' analyzed messages included a polite expression.',
  );
  if (rate >= 0.2) {
    const grateful = thanks * 2 >= hits;
    return {
      ...base,
      mode: 'warm',
      title: grateful
        ? say('你的 Agent 攒了一整年的谢谢。', 'Your Agent collected your thank-yous.')
        : say('都这么熟了，你还这么客气。', 'After all these chats, you’re still so polite.'),
      caption: grateful
        ? say(
            '你发来的 ' + fmt(n) + ' 条可分析消息里，' + fmt(thanks) + ' 条在道谢。',
            'You said thanks in ' + fmt(thanks) + ' of ' + fmt(n) + ' analyzed messages.',
          )
        : frequency,
    };
  }
  if (rate <= 0.05) {
    if (thanks / n <= 0.01) {
      // The line belongs to the narrator. Don't claim to know how often an AI replied.
      const work = paper && tools?.n >= 100 ? tools.n : null;
      const evidence = say(
        '翻了 ' +
          fmt(n) +
          ' 条消息，' +
          (thanks ? '其中 ' + fmt(thanks) + ' 条在道谢。' : '没找到一句谢谢。'),
        thanks
          ? 'You thanked your Agent in ' + fmt(thanks) + ' of ' + fmt(n) + ' analyzed messages.'
          : 'No thank-yous detected in ' + fmt(n) + ' analyzed messages.',
      );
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
        title: paper ? say('你的 Agent 有句话想说。', 'Your Agent saved this line for the yearbook.') : require('./deck.cjs').courtesyTitle(en),
        punchline: say('不客气。', 'You’re welcome.'),
        lines,
        caption: lines.join(en ? ' ' : ''),
      };
    }
    return {
      ...base,
      mode: 'direct',
      title: say('你和 Agent 一见面就聊正事。', 'You usually get straight to work.'),
      caption: frequency,
    };
  }
  const lead = year.types.slice().sort((a, b) => b.messages - a.messages)[0];
  const titles = {
    thanks: say('这些谢谢，你的 Agent 都收到了。', 'Your Agent heard every thank-you.'),
    please: say('一声「请」，你的 Agent 就开工。', 'A little “please” goes a long way.'),
    sorry: say('你还会跟 Agent 说抱歉。', 'No apologies needed here.'),
  };
  const labels = {
    please: ['客气地提了请求', 'polite requests'],
    thanks: ['道了谢', 'thank-yous'],
    sorry: ['说了抱歉', 'apologies'],
  };
  return {
    ...base,
    mode: 'habit',
    title: titles[lead.id],
    caption: say(
      fmt(n) + ' 条消息里，你有 ' + fmt(lead.messages) + ' 次' + labels[lead.id][0] + '。',
      fmt(lead.messages) + ' ' + labels[lead.id][1] + ' across ' + fmt(n) + ' messages.',
    ),
  };
}
module.exports = { courtesyCard };
