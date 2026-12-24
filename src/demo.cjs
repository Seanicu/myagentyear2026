const { collector } = require('./inputs/index.cjs');
// Deterministic synthetic conversations, including an 18-day run and two clients.
function demo(opts) {
  const configs = ['codex', 'claude-code'].map((name) => collector(name, opts));
  const active = [];
  for (let i = 0; active.length < 164; i++) {
    if (i < 18 || i % 2) active.push(Date.UTC(opts.year, 1, 15 + i, 0));
  }
  // Keep the fixture totals stable but make weekdays and activity levels distinct.
  const weights = active.map((date,j)=>(.1+Math.sin(17*j)**4)*[.45,1,1.18,1.5,1,.85,.55][new Date(date).getUTCDay()]);
  const total = weights.reduce((a,b)=>a+b);
  let cumulative=0, n=0;
  for (const [j, date] of active.entries()) {
    const ctx = configs[j % 3 === 2 ? 1 : 0];
    cumulative+=weights[j];
    const messages=8*(j+1)+Math.round((3842-8*active.length)*cumulative/total)-n;
    for (let k = 0; k < messages; k++) {
      const hour = Math.floor(15*((k===4?3:k)/messages)**1.45);
      const at = date + hour * 3600000 + k * 10000;
      const sid = k === 2 && j % 4 === 0 ? 'returning' : 'demo-' + j + (k < j % 9 && (k!==3 || j%5===0) && k!==4 ? '-' + k : ''),
        model = ctx.source === 'codex'
          ? (j%11===0?'gpt-5.4-mini':j<47||j%8===0?'gpt-5.3-codex':'gpt-5.4')
          : j%4===0?'claude-opus-4-6':'claude-sonnet-4-6';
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
                  : k === 2 && j < 94 ? '用中文回答'
                  : k === 5 && j < 67 ? '还是报错'
                  : k === 6 && j < 42 ? '我说了要复用现有接口'
                  : k === 7 && j < 24 ? '别又给我生成一堆 TODO'
                  : k === 8 ? '分析一下界面布局和配色'
                  : k === 9 ? '调整一下界面设计'
                  : k === 10 && j % 2 === 0 ? '请验证代码，跑一遍测试'
                  : k === 11 && j % 3 === 0 ? '解释一下图表'
                  : k === 12 ? ['分析论文引用和文献','修改海报排版和图标','验证数据库和服务器部署','优化工作流和自动化测试'][Math.floor(new Date(date).getUTCMonth()/3)]
                  : '样例消息 ' + n;
      ctx.user({ at, sid, model, key: String(n), text });
      const actions = ['exec_command','read_file','exec_command','apply_patch','web_search'];
      for (let i = 0; i < n % 5; i++)
        ctx.tool({ at: at + 200 + i, sid, key: 'tool-' + n + '-' + i, name: actions[(n + i) % actions.length] });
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
  if (k===2 && j<94) return 'Answer in Chinese';
  if (k===5 && j<67) return 'Still getting errors';
  if (k===6 && j<42) return 'Reuse the existing API';
  if (k===7 && j<24) return 'No more TODOs';
  if (k===8) return 'Analyze the interface layout and color palette';
  if (k===9) return 'Revise the interface design';
  if (k===10 && j%2===0) return 'Check the code and run the tests';
  if (k===11 && j%3===0) return 'Explain the chart';
  if (k===12) return ['Compare research papers and citations','Revise poster typography and icons',
    'Check database and server deployment','Improve workflow automation and testing'][Math.floor(new Date(date).getUTCMonth()/3)];
  return 'Demo message ' + n;
}
