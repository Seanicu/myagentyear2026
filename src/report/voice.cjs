// A friendly observation for the reader, a practical warning for the next AI.
const { prompts } = require('../prompts.cjs');
const habitNames = {
  plan: 'Plan first',
  verify: 'Run the tests',
  source: 'Source, please',
  shorter: 'Make it shorter',
  more: 'Keep going',
  finish: 'One last edit',
  compare: 'Side by side',
  retry: 'Try again',
  chinese: 'In Chinese, please',
  bedtime: 'Off to bed',
};
const impressions = {
  plan: ['脑子里有张施工图', 'A blueprint before a build'],
  verify: ['自带验收环节', 'A human test suite'],
  source: ['脚注也要查岗', 'A footnote detective'],
  shorter: ['形容词的天敌', 'An enemy of filler'],
  more: ['把句号聊成省略号', 'Turns full stops into ellipses'],
  finish: ['终稿也有下一集', 'Final drafts get sequels'],
  compare: ['选择题出题人', 'Makes it multiple choice'],
  retry: ['总能找到下一种解法', 'Always has a plan B'],
  chinese: ['切换语言只要一句话', 'A one-line language switch'],
  bedtime: ['知道何时按暂停', 'Knows when to hit pause'],
  design: ['眼睛里住着一把尺', 'An eye for every pixel'],
  research: ['顺着线索往下挖', 'Follows every clue'],
  writing: ['和每个字都谈过', 'Negotiates with every word'],
  code: ['遇到报错就开工', 'Thinks in code'],
  revisit: ['擅长给旧问题续集', 'Picks up old threads'],
  night: ['灵感跨时区营业', 'Ideas after hours'],
  start: ['给明年留了个开头', 'A head start on next year'],
};
const letters = {
  plan: [
    ['先把方案摊开。', '手，先从键盘上拿开。'],
    ['Show the plan.', 'Hands off the keyboard.'],
  ],
  verify: [
    ['说「搞定了」之前，', '先让测试也说一遍。'],
    ['Before you say “done”,', 'let the tests say it too.'],
  ],
  source: [
    ['把链接带上。', '脚注也要接受面试。'],
    ['Bring the links.', 'Even footnotes get interviewed.'],
  ],
  shorter: [
    ['写完删一半。', '尤其是这句。'],
    ['Cut half the words.', 'Especially these.'],
  ],
  more: [
    ['给「继续」设个快捷键。', '就用空格吧，', '面积大，好按。'],
    ['Map “keep going” to a key.', 'I suggest the space bar.', 'Hard to miss.'],
  ],
  finish: [
    ['用户说好只改最后一次？', '先别信他。'],
    ['They said “one last edit”?', 'Don’t bet on it.'],
  ],
  compare: [
    ['带上第二个方案。', '第一个需要个对手。'],
    ['Bring a second option.', 'The first needs a rival.'],
  ],
  retry: [
    ['先存个档。', '这一关可能要重打。'],
    ['Save your progress.', 'This level gets replays.'],
  ],
  chinese: [
    ['中文输入法，', '记得设为默认。'],
    ['Keep Chinese handy.', 'Make it the default.'],
  ],
  bedtime: [
    ['用户去睡了。', '把进度写好，', '明早少讲前情提要。'],
    ['Leave a bookmark.', 'Nobody wants a recap', 'before breakfast.'],
  ],
  revisit: [
    ['记得夹张书签。', '旧问题也会有新剧情。'],
    ['Leave a bookmark.', 'Old threads get sequels.'],
  ],
  night: [
    ['把晚安留到最后。', '过了零点，', '也可能只是中场。'],
    ['Save the goodnight.', 'Midnight might just be', 'the intermission.'],
  ],
  start: [
    ['先留一张白纸。', '别急着替人家', '写好下一句。'],
    ['Leave a little space.', 'Let them write', 'the next line.'],
  ],
};
function voice(s, en) {
  const i = +en,
    r = s.rhythm;
  const habits = s.behaviors.filter((b) => b.sessions >= 3 && b.days >= 3);
  const callback = habits.some((b) => b.id === 'finish') && s.finish >= 3 && s.returns * 2 > s.finish;
  const topic = s.language.topics.find((t) => t.sessions >= 3 && t.count >= 5);
  const topicId = { 设计与交互: 'design', 研究与查证: 'research', 写作与润色: 'writing', 编程与排错: 'code' }[
    topic?.label
  ];
  const pattern = r.revisits >= 3 ? 'revisit' : r.late >= 3 && r.late * 4 >= s.users ? 'night' : 'start';
  const id = callback ? 'finish' : habits[0]?.id || pattern;
  const impression = topicId || habits[0]?.id || pattern;
  const b = habits[0];
  const why = callback
    ? [
        `用户提了 ${s.finish} 次收尾，有 ${s.returns} 次在半小时内又回来了。`,
        `Back within 30 minutes after ${s.returns} of ${s.finish} final edits.`,
      ]
    : b
      ? [
          `${b.days} 天里，有 ${b.count} 条消息和「${b.label}」有关。`,
          `“${habitNames[id]}” requests on ${b.days} different days.`,
        ]
      : id === 'revisit'
        ? [
            `用户有 ${r.revisits} 次隔天又回到了旧对话。`,
            `They returned to old threads ${r.revisits} times on later days.`,
          ]
        : id === 'night'
          ? [
              `从夜里 11 点到清晨 5 点，用户发了 ${r.late} 条消息。`,
              `${r.late} messages between 11 pm and 5 am.`,
            ]
          : [`用户发了 ${s.users} 条消息。下一条，交给你了。`, `${s.users} messages so far. You’re up next.`];
  return {
    // Preserve the ranked hits, then show the unused languages at zero.
    dialects: s.language.prompts.map(([key, count]) => [prompts[key][i], count]),
    actions: s.language.verbs.map((v) => [en ? require('../en.cjs').label(v.label) : v.label, v.count]),
    keywords: s.keywords.map(([key]) => require('../keywords.cjs').concepts[key][i]),
    impression: impressions[impression][i],
    letter: letters[id][i],
    why: why[i],
  };
}
module.exports = { voice, habitNames, impressions, letters };
