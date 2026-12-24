// A friendly observation for the reader, a practical warning for the next AI.
const { prompts } = require('../prompts.cjs');
const habitNames = {
  scope: 'Limit changes',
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
const evidenceLines = {
  scope: '特意划出了改动范围',
  plan: '先问了方案',
  verify: '要求核实结果',
  source: '追问出处',
  shorter: '希望回答再短一点',
  more: '接着往下问',
  compare: '要把不同选项放在一起看',
  retry: '提出再试一次',
  chinese: '特意要求用中文回答',
  bedtime: '提到准备休息',
};
const impressions = {
  scope: ['你会交代哪里要留原样', 'You point out what should stay'],
  plan: ['你喜欢先看看路怎么走', 'You want a plan before starting'],
  verify: ['听到「搞定了」，你还要看结果', 'You like to see it work'],
  source: ['你总要追问一句，出处呢', 'Ever follow a link to page one?'],
  shorter: ['写了一段，你只想留一句', 'You turn a page into a line.'],
  more: ['回答的最后一句，是你的下一问', 'Each answer sparks another question'],
  finish: ['你的最后一版还有下一版', 'Your final drafts have sequels'],
  compare: ['你喜欢把选择摆在一起看', 'You like options side by side'],
  retry: ['你愿意再换个办法试试', 'You give it another go'],
  chinese: ['你还是用中文聊得顺', 'You prefer Chinese'],
  bedtime: ['你有时也会来道声晚安', 'Sometimes you say goodnight'],
  design: ['你常琢磨一张图该怎么摆', 'You care about what goes where'],
  research: ['你经常一路追到原文', 'You keep coming back to sources'],
  writing: ['你常为一句话换好几种说法', 'You keep refining the wording'],
  code: ['代码是你的老话题', 'You keep coming back to code'],
  revisit: ['隔天回来，你还记得上回', 'You pick up where you left off'],
  night: ['夜深了，你还带着问题来', 'You drop by long after dark'],
  start: ['你和 Agent 的故事从这里开始', 'Your story starts here'],
};
const letters = {
  scope: [
    ['有些地方，', '原样留着，', '就是改对了。'],
    ['One more little tweak?', 'Hands off the keyboard.', 'Stick to the brief.'],
  ],
  plan: [
    ['先说打算怎么做。', '键盘往远处推一推，', '别一不小心就写完了。'],
    ['Show the plan first.', 'Keep your hands off the keys.'],
  ],
  verify: [
    ['先跑一遍。', '那句「搞定了」，', '等结果出来再发。'],
    ['Run it first.', 'Then you can say it’s done.'],
  ],
  source: [
    ['把原文也捎上。', '有时最要紧的那句，', '就在链接那头。'],
    ['Bring the source along.', 'The best bit may be in there.'],
  ],
  shorter: [
    ['长话短说。', '这封信就到这。'],
    ['Keep it short.', 'That’s the whole note.'],
  ],
  more: [
    ['讲完了别急着走。', '把椅子拉回来，', '还有下文呢。'],
    ['Pull up a chair.', 'There’s a follow-up coming.'],
  ],
  finish: [
    ['改完最后一处，', '先别合上电脑。', '下一处就快到了。'],
    ['One last edit?', 'Keep the laptop open.', 'Another edit is on its way.'],
  ],
  compare: [
    ['带两个方案来。', '让它们坐一排，', '差别就好说了。'],
    ['Bring two options.', 'Sit them side by side.'],
  ],
  retry: [
    ['再试一次的时候，', '记得换条路走。'],
    ['When you try again,', 'take a different route.'],
  ],
  chinese: [
    ['交接就用中文吧。', '这句也省得翻译了。'],
    ['Start in Chinese.', 'Even this note could use it.'],
  ],
  bedtime: [
    ['道过晚安，', '替明天留个开头。'],
    ['After goodnight,', 'leave a note for tomorrow.'],
  ],
  revisit: [
    ['记得夹张书签。', '过些天翻到这一页，', '还得接着往下聊。'],
    ['Leave a bookmark.', 'We’ll need this page again.'],
  ],
  night: [
    ['夜里碰见的时候，', '先别急着说晚安。'],
    ['After dark,', 'save goodnight for later.'],
  ],
  start: [
    ['座位给你留好了。', '下一句，换你来接。'],
    ['Your seat is ready.', 'The next line is yours.'],
  ],
};
function voice(s, en) {
  const i = +en,
    r = s.rhythm;
  const habits = s.behaviors.filter((b) => b.sessions >= 3 && b.days >= 3);
  const callback = habits.some((b) => b.id === 'finish') && s.finish >= 3 && s.returns * 2 > s.finish;
  // A line about last edits needs a return, not just the word "last".
  const regular = habits.filter((b) => b.id !== 'finish');
  // Leave the leading request to the direction card when a second,
  // comparably frequent habit gives the handoff a different story.
  const controls = s.yearbook?.language.controls || [];
  const scope = controls.find((c) => c.id === 'scope' && c.sessions >= 5);
  const separate = scope && controls[0]?.id === regular[0]?.id && scope.sessions * 2 >= controls[0].sessions;
  const b = callback ? habits.find((x) => x.id === 'finish') : separate ? scope : regular[0];
  const pattern = r.revisits >= 3 ? 'revisit' : r.late >= 3 && r.late * 4 >= s.users ? 'night' : 'start';
  const id = b?.id || pattern;
  const topic = s.yearbook?.language.uses.find(
    (t) => t.sessions >= 3 && t.messages >= 5 && ['design', 'research', 'writing', 'code'].includes(t.id),
  );
  const other = regular.find((x) => x.id !== id);
  const focus = topic?.id || other?.id || (pattern !== 'start' ? pattern : id);
  const scenes = {
    'code>learn': ['代码要写，来龙去脉也要讲', 'You ask for code and the why'],
    'learn>code': ['问清了怎么做，再动手写', 'First the how, then the code'],
    'learn>advice': ['问完怎么做，又问值不值得', 'You ask how, then weigh options'],
    'verify>learn': ['查完结果，还得讲清楚', 'You want the check explained'],
    'design>learn': ['聊完设计，你还想听个明白', 'You ask about design decisions'],
    'advice>learn': ['说完建议，还得讲清缘由', 'You like the why behind advice'],
    'design>shorter': ['聊完排版，你又替文字瘦身', 'You trim the text after the layout'],
    'plan>verify': ['你问过方案，还要看结果', 'You ask for plans, then for proof'],
    'writing>shorter': ['写长了，你又要删两句', 'You trim the longer drafts'],
    'compare>plan': ['比过几条路，你才问怎么走', 'You compare routes, then ask how'],
    'research>source': ['查完资料，你还要看原文', 'You ask to see the sources too'],
    'code>verify': ['写完代码，你还要看它跑', 'You want to see the code run'],
    'design>compare': ['画完一版，你还想比一比', 'You like designs side by side'],
    'learn>source': ['听完解释，你还会问出处', 'An explanation, then a source'],
  };
  const scene = s.yearbook?.language.paths.map((p) => scenes[p.from + '>' + p.to]).find(Boolean);
  const observed = !!scene || focus !== 'start';
  const why = callback
    ? [
        '提了 ' + s.finish + ' 次收尾，' + s.returns + ' 次在半小时内有了下文。',
        'Back within 30 minutes after ' + s.returns + ' of ' + s.finish + ' final edits.',
      ]
    : b
      ? [
          id === 'scope'
            ? '有 ' + b.sessions + ' 段对话，特意说了哪些地方能动。'
            : '在 ' + b.sessions + ' 段对话里，对方都' + evidenceLines[id] + '。',
          '“' + habitNames[id] + '” came up in ' + b.sessions + ' threads.',
        ]
      : id === 'revisit'
        ? [
            '隔天接着聊，这样的事发生了 ' + r.revisits + ' 次。',
            'They returned to old threads ' + r.revisits + ' times.',
          ]
        : id === 'night'
          ? [
              '夜里 11 点到清晨 5 点，收到了 ' + r.late + ' 条消息。',
              r.late + ' messages between 11 pm and 5 am.',
            ]
          : ['今年收到了 ' + s.users + ' 条消息。', s.users + ' messages so far.'];
  return {
    observed,
    handoff: id !== 'start',
    dialects: s.language.prompts.map(([key, count]) => [prompts[key][i], count]),
    actions: s.language.verbs.map((v) => [en ? require('../en.cjs').label(v.label) : v.label, v.count]),
    keywords: s.keywords.map(([key]) => require('../keywords.cjs').concepts[key][i]),
    impression: (scene || impressions[focus])[i],
    letter: letters[id][i],
    why: why[i],
  };
}
module.exports = { voice, habitNames, impressions, letters };
