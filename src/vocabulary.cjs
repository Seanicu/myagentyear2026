const { clean } = require('./core.cjs');

// These terms exist only in memory on the source machine. Symbols do not enter
// the merge digest, export format, or JSON event payloads.
const terms = Symbol('local terms');
const segmenter = new Intl.Segmenter('zh', { granularity: 'word' });
const stop = new Set(('一下 一个 一些 这个 那个 这些 那些 这里 那里 什么 怎么 为什么 如何 ' +
  '如果 这样 还是 然后 但是 可以 已经 还有 我们 你们 请问 帮我 现在 需要 使用 进行 是否 ' +
  '不用 不要 之前 之后 这个 问题 样例 消息 一遍 继续 想想 能否 一起 希望 根据 关于 所有 ' +
  'the and for to in of it this that with from how can would could you your please is on an are my ' +
  'what we do not or as be at if by into about me some have no just should then give want demo message').split(' '));
const compounds = /数据库|可视化|优化|机器学习|人工智能|大模型|数据集|工作流|自动化|用户体验|服务器|微服务|前端|后端|交互设计|单元测试|时间线|关键词|数据分析|响应式|图标|算法|排版|配色|图表|部署|调试|重构|原型|文案|海报|界面|布局|测试|修改|验证|分析|检查|设计|代码|解释/g;
function tokenize(raw) {
  const text = clean(raw).normalize('NFKC').toLowerCase()
    .replace(/\x60[^\x60]*\x60/g,' ').replace(/\S+/g, part => /[@\\/]/.test(part) ? ' ' : part)
    .replace(/(?:密钥|口令|密码|姓名|地址|账号|电话|token|secret|password|api[_ -]?key)\s*[:=：]?\s*[^\s,，。;；]+/gi,' ')
    .replace(/[a-z0-9_.-]+/gi, word => /[0-9_.-]/.test(word) ? ' ' : word);
  const result = [];
  const chunks = text.split(new RegExp('(' + compounds.source + ')','g'));
  for (const [i,chunk] of chunks.entries()) {
    if (result.length >= 256) break;
    if (i % 2) { result.push(chunk); continue; }
    for (const { segment: word, isWordLike } of segmenter.segment(chunk)) {
      if (!isWordLike || stop.has(word) || !/^(?:[a-z]{2,20}|\p{Script=Han}{2,10})$/u.test(word)) continue;
      result.push(word);
      if (result.length === 256) break;
    }
  }
  return result;
}
// Keep imported bags separate from ordered local terms used for excerpt analysis.
const wordsOf = e => e[terms] || e.termBag;
const rank = (a,b) => b.count - a.count || a.word.localeCompare(b.word,'zh');
function analyze(users, local, expanded = false) {
  const docs = users.filter(e => e.analyzed && wordsOf(e));
  if (!docs.length) return;
  const totals = new Map(), months = Array(12).fill(0), sizes = [0,0,0,0];
  for (const e of docs) {
    const month = Number(local(e.at).day.slice(5,7))-1;
    months[month]++;
    const seen = new Set();
    for (const word of wordsOf(e)) {
      if (!totals.has(word)) totals.set(word, {word,count:0,messages:0,months:Array(12).fill(0)});
      const item = totals.get(word);
      item.count++;
      item.months[month]++;
      sizes[Math.floor(month/3)]++;
      if (!seen.has(word)) item.messages++;
      seen.add(word);
    }
  }
  const common = [...totals.values()].filter(t => t.messages >= 3).sort(rank);
  const top = common.slice(0,expanded ? 100 : 48);
  const selected = new Set(top.map(t => t.word)), pairs = new Map();
  for (const e of docs) {
    const unique = [...new Set(wordsOf(e).filter(w => selected.has(w)))].sort();
    for (let i=0;i<unique.length;i++) for (let j=i+1;j<unique.length;j++) {
      const word = unique[i] + ' × ' + unique[j];
      pairs.set(word,(pairs.get(word)||0)+1);
    }
  }
  const cooccurrence = [...pairs].map(([word,count])=>({word,count}))
    .filter(t=>t.count>=3).sort(rank).slice(0,expanded ? 50 : 5);
  // Quarters are documents. Suppress ubiquitous words so that a seasonal
  // keyword says something different from the annual frequency list.
  const n = sizes.filter(Boolean).length;
  const seasons = sizes.map(()=>[]);
  if (n > 1) for (const t of common) {
    const freq = sizes.map((_,q)=>t.months.slice(q*3,q*3+3).reduce((a,b)=>a+b,0));
    const df = freq.filter(Boolean).length;
    const idf = Math.log((n+1)/(df+1));
    freq.forEach((count,q)=>{
      if (count >= 2 && idf > 0)
        seasons[q].push({word:t.word,count,score:count/sizes[q]*idf});
    });
  }
  return { n:docs.length, months, frequent:top.slice(0,expanded ? 100 : 10), cooccurrence,
    seasons:seasons.map(list=>list.sort((a,b)=>b.score-a.score||rank(a,b)).slice(0,expanded ? 30 : 3)) };
}
module.exports = { wordsOf, terms, tokenize, analyze };
