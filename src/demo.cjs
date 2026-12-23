const { collector } = require('./inputs/index.cjs');
// Deterministic synthetic conversations, including an 18-day run and two clients.
function demo(opts) {
  const configs = ['codex', 'claude-code'].map((name) => collector(name, opts));
  const active = [];
  for (let i = 0; active.length < 164; i++) {
    if (i < 18 || i % 2) active.push(Date.UTC(opts.year, 1, 15 + i, 0));
  }
  let n = 0;
  for (const [j, date] of active.entries()) {
    const ctx = configs[j % 3 === 2 ? 1 : 0];
    for (let k = 0; k < 23 + (j < 70 ? 1 : 0); k++) {
      const at = date + (k >= 19 ? 15 : Math.floor(k / 3)) * 3600000 + k * 40000;
      const sid = k === 2 && j % 4 === 0 ? 'returning' : 'demo-' + j + (k < j % 9 ? '-' + k : ''),
        model = ctx.source === 'codex' ? 'gpt-5.4' : 'claude-sonnet-4-6';
      const text = opts.lang === "en" ? english(n,j,k,date) :
        n === 0
          ? '我有个想法。'
          : n === 6
            ? '帮我想想这个问题。'.repeat(234)
            : k === 1 && j < 126
              ? '还有呢？'
              : k === 3 && j < 27
                ? '最后改一下'
                : k === 4 && j % 5 === 0
                  ? '先给方案'
                  : k === 8 ? '分析一下界面布局和配色'
                  : k === 9 ? '调整一下界面设计'
                  : k === 10 && j % 2 === 0 ? '请验证代码，跑一遍测试'
                  : k === 11 && j % 3 === 0 ? '解释一下图表'
                  : k === 12 ? ['分析论文引用和文献','修改海报排版和图标','验证数据库和服务器部署','优化工作流和自动化测试'][Math.floor(new Date(date).getUTCMonth()/3)]
                  : '样例消息 ' + n;
      ctx.user({ at, sid, model, key: String(n), text });
      const input = 8000 + n * 3;
      ctx.usage({ at: at + 1000, sid, key: String(n), model, tokens: input + 2000,
        role: ctx.source === 'codex' ? 'main' : undefined,
        parts: { input, output: 2000, cached: Math.floor(input * 0.64), reasoning: 750 } });
      if (ctx.source === 'codex' && k === 0) {
        const role = ['automation', 'subagent', 'fork', 'exec', 'agent'][j % 5];
        ctx.usage({ at: date + (j % 4 ? 10000 : 86400000), sid: 'extra-' + j, key: 'extra-' + j,
          model, role, tokens: 50000 + j * 800,
          parts: { input: 40000 + j * 800, output: 10000, cached: 24000, reasoning: 5000 } });
      }
      n++;
    }
  }
  return {
    events: configs.flatMap((c) => c.events),
    stats: Object.fromEntries(configs.map((c) => [c.source, { files: 1, issues: {} }])),
    phrases: new Map(configs.flatMap((c) => [...c.phrases])),
  };
}
module.exports = { demo };

function english(n,j,k,date) {
  if (!n) return 'I have an idea.';
  if (n===6) return 'Help me understand the problem. '.repeat(70);
  if (k===1 && j<126) return 'What else?';
  if (k===3 && j<27) return 'One last change';
  if (k===4 && j%5===0) return 'Plan first';
  if (k===8) return 'Analyze the interface layout and color palette';
  if (k===9) return 'Revise the interface design';
  if (k===10 && j%2===0) return 'Check the code and run the tests';
  if (k===11 && j%3===0) return 'Explain the chart';
  if (k===12) return ['Compare research papers and citations','Revise poster typography and icons',
    'Check database and server deployment','Improve workflow automation and testing'][Math.floor(new Date(date).getUTCMonth()/3)];
  return 'Demo message ' + n;
}
