const { habits, clean } = require('./core.cjs');

// The only labels that can leave the local analyzer are from this vocabulary.
const topics = {
  code: ['编程与排错', /代码|编程|重构|报错|调试|单元测试|修复|数据库|\b(?:code|bug|debug|refactor|sql|database)\b/i],
  design: ['设计与交互', /交互|界面|配色|视觉|图标|排版|布局|原型|\b(?:ui|ux|layout|typography|interface|design|palette|poster)\b/i],
  writing: ['写作与润色', /文案|改写|润色|翻译|措辞|文章|草稿|标题|\b(?:rewrite|translate|draft)\b/i],
  research: ['研究与查证', /文献|论文|研究|出处|检索|调研|引用|\b(?:research|citations?|sources|papers?)\b/i],
  data: ['数据与图表', /数据分析|数据集|图表|可视化|统计|指标|表格|\b(?:dataset|chart|spreadsheet)\b/i],
  ops: ['部署与运维', /上线|部署|服务器|域名|容器|网络|回滚|\b(?:deploy|deployment|server|docker)\b/i],
  learn: ['学习与解释', /解释|为什么|原理|怎么理解|举个例子|教我|\b(?:explain|why|teach)\b/i],
};
const verbs = {
  analyze: ['分析', /分析|梳理|拆解|\banaly[sz]e\b/i],
  plan: ['规划', /规划|计划|方案|\bplan\b/i],
  compare: ['比较', /对比|比较|区别|\bcompare\b/i],
  create: ['创作', /生成|创作|写一|设计|\b(?:create|generate|design)\b/i],
  edit: ['修改', /修改|改成|调整|改写|优化|\b(?:edit|change|revise|improve|adjust)\b/i],
  check: ['检查', /检查|核对|确认|验证|测试|\b(?:check|verify|test)\b/i],
  explain: ['解释', /解释|说明|讲解|\bexplain\b/i],
  ship: ['发布', /发布|部署|上线|\b(?:deploy|publish)\b/i],
};
const { prompts, promptIds } = require('./prompts.cjs');
const dictionaries = { topics, verbs, prompts };
function classify(raw) {
  const text = clean(raw).normalize('NFKC')
    .replace(/https?:\/\/\S+|\S+@\S+|\x60[^\x60]*\x60|(?:^|\s)(?:~?\/|[A-Za-z]:\\)\S+/g, ' ');
  const parts = text.split(/[，,。！？!?；;\n]+/);
  const clauses = parts.filter(c => !/不用|不必|无需|不要|别再|don't|do not/i.test(c));
  const hits = dict => Object.keys(dict).filter(k => clauses.some(c => dict[k][1].test(c)));
  return { topics: hits(topics), verbs: hits(verbs), prompts: promptIds(parts) };
}

function language(users) {
  const analyzed = users.filter(e => e.analyzed && e.words);
  const pairs = new Map(), last = new Map();
  const counts = Object.fromEntries(Object.keys(dictionaries).map(key => [key, new Map()]));
  function add(map, id, session) {
    if (!map.has(id)) map.set(id, { count: 0, sessions: new Set() });
    const item = map.get(id);
    item.count++;
    item.sessions.add(session);
  }
  for (const e of analyzed) {
    for (const key of Object.keys(dictionaries))
      for (const id of e.words[key] || []) add(counts[key], id, e.session);
    const before = last.get(e.session);
    if (before && e.at - before.at <= 86400000) {
      for (const a of before.words.verbs)
        for (const b of e.words.verbs)
          if (a !== b) add(pairs, a + '/' + b, e.session);
    }
    last.set(e.session, e);
  }
  const rank = (map, label) => [...map].map(([id, v]) => ({
    label: label(id), count: v.count, sessions: v.sessions.size,
  })).sort((a,b) => b.count - a.count || b.sessions - a.sessions);
  return {
    n: analyzed.length,
    prompts: analyzed.some(e => e.words.prompts) ?
      Object.keys(prompts).map(id => [id, counts.prompts.get(id)?.count || 0]).sort((a,b) => b[1] - a[1]) : [],
    topics: rank(counts.topics, id => topics[id][0]),
    verbs: rank(counts.verbs, id => verbs[id][0]),
    pairs: rank(pairs, id => id.split('/').map(k => verbs[k][0]).join(' → ')),
  };
}

// Reconstruct the brief from fixed labels and coarse ratios only. Never serialize
// a message, arbitrary term, date, client, path, exact count or raw summary.
function brief(s) {
  const l = s.language;
  if (s.textCount < 20) return null;
  const eligible = r => r.count >= 5 && r.sessions >= 3;
  const rounded = (n, base) => Math.max(1, Math.round(n / base * 20) * 5);
  function select(rows, n, dict) {
    const allowed = new Set(Object.values(dict).map(v => v[0]));
    return rows.filter(r => eligible(r) && allowed.has(r.label)).slice(0, 4)
      .map(r => [r.label, r.count / n < .025 ? '低于 2.5%' : '约 ' + rounded(r.count, n) + '%']);
  }
  const result = {
    话题: select(l.topics, l.n, topics),
    动作: select(l.verbs, l.n, verbs),
    协作习惯: select(s.behaviors, s.textCount, habits),
  };
  if (Object.values(result).flat().length < 2) return null;
  const actions = Object.values(verbs).map(([label]) => label);
  const pair = l.pairs.find(r => eligible(r) && actions.some(a => actions.some(b => r.label === a+' → '+b)));
  if (pair) result.相邻动作 = pair.label;
  return result;
}
module.exports = { dictionaries, classify, language, brief };
