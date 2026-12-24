const { roles } = require('../usage.cjs');
const { escapeHtml: esc } = require('../core.cjs');
const { moments, fmt, md, compact } = require('./story.cjs');

const styles = `
.term{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,2fr);align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid #11111622;overflow-wrap:anywhere}
.wave{display:flex;align-items:end;gap:3px;height:34px}.wave i{flex:1}
.quarters{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr))}
.quarters article{background:#e6defe;padding:14px;overflow-wrap:anywhere}
.quarters article:nth-child(even){background:#e4ff5a}.quarters p{margin:6px 0 0}
.twins{display:flex;gap:8px;flex-wrap:wrap}.twins span{background:#111116;color:#fff8e9;padding:6px 12px;border-radius:18px;overflow-wrap:anywhere}
.quarters+small,.twins+small,.term+small{margin-top:10px}

.reading{background:#2445db;color:white;border:2px solid #111116;padding:24px;margin:18px 0}
.reading p,.reading small{color:inherit}.reading h2{margin:10px 0}
.wordlist{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px 40px}
.wordlist p{margin:8px 0}.wordlist b{float:right}.wordlist i{display:block;height:8px;background:#2445db}
.wordlist article+article i{background:#ff502a}.wordlist h3{margin:0}
.scenes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}
.scenes article{padding:20px;border:2px solid;background:#c4bafb}
.scenes article:nth-child(2){background:#e4ff5a}
.scenes article:nth-child(3){background:#ffc7ad}
.scenes strong{margin-bottom:12px;font-size:30px}
.duet{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:5px}
.duet summary{display:flex;flex-direction:column;align-items:center;font-size:13px;padding:4px}
.duet summary:hover,.duet details[open] summary{background:#e4ff5a}
.duet details{margin:0}
.pair{height:142px;width:100%;display:flex;align-items:end;justify-content:center;gap:2px}
.pair i{width:40%;background:#2445db}.pair i+i{background:#ff502a}
.duet:has([open]){padding-bottom:3.5em;position:relative}
.duet span{position:absolute;left:0;right:0;bottom:0}
.blue{color:#2445db}.red{color:#ba300e}
.ruler{display:flex;height:24px;background:#eee6da;overflow:hidden;border-radius:3px}
.ruler i{height:100%}
.legend{display:flex;gap:6px 20px;flex-wrap:wrap;margin:8px 0 24px;font-size:14px}
.legend i{display:inline-block;width:11px;height:11px;margin-right:5px}
@media(max-width:640px){.duet{gap:2px}.duet summary{padding:2px 0}.pair{height:105px}.duet:has([open]){padding-bottom:5em}}
`;

function scenes(s) {
  const r = s.rhythm;
  const picks = moments(s).slice(0, 3);
  return `<div class="scenes">${picks.map(x =>
    `<article><strong>${x.title}</strong>${x.caption}</article>`).join('')}</div>
    <p>你聊了 ${fmt(s.sessions)} 段对话，平均每段发 ${+(s.users / s.sessions).toFixed(1)} 条消息，中位数为 ${fmt(r.median)} 条。最长的一段收到了你 ${fmt(r.longestThread)} 条消息。</p>
    <p>有 ${fmt(r.oneShot)} 段对话你只说了一句。${r.revisits ? '你还曾 ' + fmt(r.revisits) + ' 次换了一天又接着聊。' : ''}${s.gap ? '最久的一次，隔了 ' + s.gap + ' 天。' : ''}最长一条消息有 ${fmt(s.chars)} 个字符。</p>
    <p>每个活跃日平均发 ${+(s.users / s.days).toFixed(1)} 条。周末发了 ${fmt(r.weekend)} 条，晚上 11 点至清晨 5 点发了 ${fmt(r.late)} 条。</p>`;
}

function months(s) {
  const w = s.work, max = Math.max(1,...s.months), peak = Math.max(1,...w.months);
  const height = (n, base) => n ? Math.max(2, n / base * 100) : 0;
  return `<h2>${s.users && s.tokens ? '你说得最多的那个月，Token 也用得最多吗？' : s.users ? '每个月，我说了多少次话？' : '每月 Token 用量'}</h2>
    <p>${s.users ? '<b class="blue">■ 本人发言</b>　' : ''}${s.tokens ? '<b class="red">■ Token</b>　' : ''}各自最高月为满格，点月份看明细。</p>
    <div class="duet">${s.months.map((n,i) => {
      const value = w.months[i];
      const line = [i+1+' 月', s.users && (n ? fmt(n)+' 条发言' : '无发言记录'),
        s.tokens && (value ? fmt(value)+' Token' : '无用量记录')].filter(Boolean).join(' · ');
      return `<details name="month"><summary title="${line}" aria-label="${line}"><b class="pair"><i style="height:${height(n,max)}%"></i><i style="height:${height(value,peak)}%"></i></b>${i+1}</summary><span>${line}</span></details>`;
    }).join('')}</div>`;
}

function chart(title, entries) {
  const colors = ['#2445db','#ff502a','#9482ed','#79b797','#deac00','#bc4280','#777'];
  const rows = entries.filter(([,n]) => n > 0);
  const sum = rows.reduce((a,[,n]) => a+n,0);
  if (!sum) return '';
  const color = i => colors[i % colors.length];
  return `<h3>${title}</h3><div class="ruler" aria-hidden="true">${rows.map(([,n],i) =>
    `<i style="width:${100*n/sum}%;background:${color(i)}"></i>`).join('')}</div>
    <div class="legend">${rows.map(([label,n],i) =>
      `<span><i style="background:${color(i)}"></i>${esc(label)}　${fmt(n)} · ${+(100*n/sum).toFixed(1)}%</span>`).join('')}</div>`;
}
function workload(s) {
  if (!s.tokens) return '';
  const w = s.work, p = w.peak;
  const models = w.byModel.slice(0,5);
  if (w.byModel.length > 5) models.push(['其他模型', w.byModel.slice(5).reduce((a,[,n])=>a+n,0)]);
  return `<section><h2>这一年，Agent 用了多少 Token？</h2>
    <strong>${fmt(s.tokens)} Token</strong>
    <p>${fmt(w.sessions)} 段会话在 ${w.days} 天里留下用量记录。${md(p.day)} 用量最高，达到 ${compact(p.tokens)} Token。${s.users ? '当天记录到你的发言 ' + fmt(p.messages) + ' 条。' : ''}</p>
    ${s.users && w.quietDays ? `<p>还有 <b>${w.quietDays} 天</b>没读到你的发言，却有 <b>${compact(w.quietTokens)} Token</b> 的用量。</p>` : ''}
    ${w.extra ? `<p>有 ${fmt(w.extraSessions)} 段派生与后台会话合计使用 ${compact(w.extra)} Token。</p>` : ''}
    ${w.byRole.unknown === s.tokens ? '' : chart('谁用掉了这些 Token？', Object.entries(roles).map(([k,label])=>[label,w.byRole[k]]))}
    ${w.input+w.output ? chart('输入与输出', [['输入',w.input],['输出',w.output],['未拆分',w.unknown]]) : ''}
    ${w.cacheBase ? chart('有缓存明细的输入', [['缓存命中',w.cached],['非缓存输入',w.cacheBase-w.cached]]) : ''}
    ${w.reasoningBase ? chart('有推理明细的输出', [['推理',w.reasoning],['其他输出',w.reasoningBase-w.reasoning]]) : ''}
    ${models.length === 1 && models[0][0] === '未知模型' ? '' : chart('按模型看用量', models)}
    </section>`;
}
function languagePanel(l) {
  if (!l.n || !(l.topics.length || l.verbs.length)) return '';
  const column = (label, rows) => !rows.length ? '' : `<article><h3>${label}</h3>${rows.slice(0,5).map(r =>
    `<p><b>${fmt(r.count)} 条 · ${+(100*r.count/l.n).toFixed(1)}%</b>${esc(r.label)}</p>
    <i style="width:${100*r.count/l.n}%"></i>`).join('')}</article>`;
  const pair = l.pairs.find(r => r.sessions >= 2 && r.count >= 3);
  return `<section><h2>你找 Agent，常聊些什么？</h2>
    <div class="wordlist">${column('话题',l.topics)}${column('常用动作',l.verbs)}</div>
    ${pair ? `<h3>聊着聊着，就从${esc(pair.label.replace(' → ','到了'))}</h3>
      <p>在 ${pair.sessions} 段对话中，这两个动作先后出现了 ${pair.count} 次。只看同一对话里相隔不超过一天的相邻发言。</p>` : ''}
    <small>本机词典匹配了 ${fmt(l.n)} 条发言。一条可命中多类，也可能漏判。</small></section>`;
}
function vocabularyPanel(v) {
  if (!v?.frequent.length) return '';
  const terms = v.frequent.slice(0,6);
  const row = t => {
    const peak = Math.max(...t.months);
    return `<div class="term"><b>${esc(t.word)}</b><span>${fmt(t.count)} 次</span>
      <div class="wave" aria-label="${esc(t.word)} 每月出现次数 ${t.months.join('，')}">${t.months.map((n,i)=>
        `<i title="${i+1} 月 · ${n} 次" style="height:${n ? Math.max(8,100*n/peak) : 3}%;background:${n===peak?'#ff502a':n?'#2445db':'#c4bafb'}"></i>`).join('')}</div></div>`;
  };
  return `<section><h2>这一年，哪些词总在你嘴边？</h2>
    <p>在 ${fmt(v.n)} 条有分词数据的发言中，「${esc(terms[0].word)}」出现在 ${fmt(terms[0].messages)} 条里。</p>
    ${terms.map(row).join('')}
    <small>从 1 月到 12 月，每行按该词的最高月缩放。橙色标出高峰。</small>
    ${v.seasons.some(items=>items.length) ? `<h3>换个季节，换个话题</h3>
    <div class="quarters">${v.seasons.map((items,i)=>`<article><b>第 ${i+1} 季度</b>
      <p>${items.map(x=>esc(x.word)).join(' · ') || '暂无突出词'}</p></article>`).join('')}</div>
    <small>用 TF-IDF 找出在某季集中出现、其他季度相对少见的词。</small>` : ''}
    ${v.cooccurrence.length ? `<h3>经常一起出现的词</h3><div class="twins">${v.cooccurrence.map(x=>
      `<span>${esc(x.word)}　${fmt(x.count)} 条</span>`).join('')}</div>` : ''}
    <small>只展示出现在至少 3 条发言中的词或组合。分词可能有误，私版词表可能含专名，请勿公开。</small>
    </section>`;
}
module.exports = { chart, vocabularyPanel, languagePanel, styles, scenes, months, workload };
