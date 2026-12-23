const insights = require('./insights.cjs');
const { clients, escapeHtml: esc, pad } = require('../core.cjs');
const { fmt, leading } = require('./story.cjs');
const issues = {
  invalid: '缺字段或格式错误',
  unsupported: '不支持的格式',
  excluded: '已排除的会话或链接',
  baseline: '缺少累计基线',
  partial: '推理量未明确',
  reset: '用量重置',
  limit: '超出处理上限',
  unreadable: '文件或表不可读',
  missing: '来源不存在',
};
const head = (s, fn) =>
  leading(s)
    .map(([k]) => fn(k))
    .join('、') || '未知';
const preferences = {
  plan: '先列出方案和影响范围，等我确认后开始。',
  verify: '交付前请实际验证，并说清楚哪些情况尚未测过。',
  source: '引用材料时请附上可核对的原始出处。',
  shorter: '先用简短的话说结论，再给必要的背景。',
  compare: '请给我几个可选方案，说明各自的取舍。',
  more: '回答之后，请指出值得继续追问的地方。',
  retry: '再次尝试前先说明上次哪里出了问题。',
  chinese: '请优先用中文回答。',
  bedtime: '暂停前记下进度和下一步。',
  finish: '修改时请保留前一版，便于我回看。',
};
function reflection(s) {
  const items = s.behaviors.filter((b) => b.days >= 3 && b.sessions >= 3).slice(0, 3);
  const e = s.evolution;
  return (
    (e
      ? `<h3>前后两段时间，我的问法有变化吗？</h3><p>在 ${clients[e.source]} 的两段记录中，「${e.label}」的比例${e.change > 0 ? '上升' : '下降'}了 ${(Math.abs(e.change) * 100).toFixed(1)} 个百分点。</p><ul>${e.samples.map((r) => `<li>${r.first} 至 ${r.last}　${r.hits} / ${r.n} 条（${((100 * r.hits) / r.n).toFixed(1)}%）</li>`).join('')}</ul><small>对比同一客户端首尾各 30 天，展示变化较大的一类表达。受任务类型和记录留存影响。</small>`
      : '') +
    (items.length
      ? `<h3>可以带给下一个 Agent 的偏好</h3><ul>${items.map((b) => '<li>' + preferences[b.id] + '</li>').join('')}</ul><small>根据多个日期和会话中的表达拟写。只复制你认可的句子，不会自动修改任何配置。</small>`
      : '')
  );
}
function detail(s, variants, demo, ticket, lang) {
  const en = lang === "en";

  const metrics = [
    ['活跃日', s.days || '未知'],
    ['本人发言', s.users ? fmt(s.users) : '未知'],
    ['连续活跃', s.days ? s.longest + ' 天' : '未知'],
    ['常用客户端', head(s.frequency, (k) => clients[k])],
    ['常用模型', s.winner ? s.models[0][0] : '未定'],
    ['每日首次发言', head(s.firstHours, (k) => pad(k) + '–' + pad(k + 6) + ' 时')],
  ];
  const subtitle = demo ? '虚构样例' : '仅限本人查看';
  const sourceRows = Object.entries(s.bySource)
    .map(([id, b]) => {
      const source = s.stats[id];
      const notes = Object.entries(source.issues)
        .map(([k, v]) => issues[k] + ' × ' + v)
        .join(' · ');
      return `<tr><td>${clients[id]}<small>${source.files} 份文件</small></td><td>${b.first ? b.first + ' 至 ' + b.last : '无记录'}<small>${notes || '仅含可见记录'}</small></td><td>${b.days || '—'}</td><td>${b.users ? fmt(b.users) : '—'}</td><td>${b.tokens ? fmt(b.tokens) : '—'}</td></tr>`;
    })
    .join('');
  const table = (thead, rows) =>
    `<div class="scroll"><table><thead><tr>${thead.map((t) => '<th>' + t + '</th>').join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
  return `<!doctype html><html lang="${en?"en":"zh-CN"}"><meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
 <title>${en?"My Agent Yearbook":"我的 Agent 年度报告"} · ${s.year}</title>
 <style>
 *{box-sizing:border-box}body{background:#fff8e9;color:#111116;margin:auto;padding:32px 20px 90px;max-width:1060px;font:16px/1.65 system-ui,sans-serif}
 header,nav{display:flex;align-items:center;justify-content:space-between;gap:16px}nav{font-weight:800}nav small{font-weight:500}
 a{color:inherit}h1{font-size:clamp(42px,7vw,88px);line-height:1.02;letter-spacing:-.05em;margin:.8em 0 .3em}
 .year{color:#2445db}h2{font-size:26px;letter-spacing:-.03em;margin:0 0 18px}
 section{border-top:2px solid;margin-top:36px;padding-top:24px}
 .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;background:#111116;border:2px solid;margin-top:32px}
 .grid div{padding:18px;background:#fffdf4}.grid div:nth-child(2){background:#e4ff5a}
 strong{font-size:clamp(23px,3.4vw,38px);display:block;line-height:1.3;word-break:break-word}
 .btn{background:#111116;color:white;font:inherit;font-weight:600;border:none;display:inline-block;padding:10px 16px;border-radius:24px;cursor:pointer;text-decoration:none}
 p,small{color:#4c4941}small{display:block}
 .scroll{overflow:auto}table{width:100%;white-space:nowrap;border-collapse:collapse;text-align:left}
 th,td{padding:12px 16px 12px 0;border-bottom:1px solid #11111628;vertical-align:top}
 .quote{background:#e6defe;padding:18px;margin-top:18px}.quote img{display:block;width:min(100%,360px);margin-bottom:12px}.quote [hidden]{display:none}
 details{margin:16px 0}summary{cursor:pointer;font-weight:650}ul{padding:0 0 0 20px}
 @media(max-width:640px){.grid{grid-template-columns:repeat(2,1fr)}.grid div{padding:12px}body{font-size:14px;padding:18px 14px 48px}header{display:block}}
 ${insights.styles}
 </style>
 ${en ? require("./private-en.cjs").panel(s,variants,demo,ticket,table) : `<nav><b>↵　Agent 年度报告</b><small>${subtitle}</small></nav>
 <header><h1><span class="year">${s.year}</span><br>我的协作记录</h1><a class="btn" href="../share/index.html">看连续海报 ↗</a></header>
 <p>可见记录 ${s.rangeStart} 至 ${s.rangeEnd}　·　${esc(s.zone)}　·　截至 ${s.through}</p>
 ${ticket ? '<!--annual-reading-' + ticket + '-->' : ''}
 ${s.users ? insights.scenes(s) : ''}
 ${insights.vocabularyPanel(s.vocabulary)}
 ${insights.languagePanel(s.language)}
 ${s.users ? `<div class="grid">${metrics.map(([name, value]) => `<div>${name}<strong>${esc(value)}</strong></div>`).join('')}</div>` : ''}
 ${s.users || s.tokens ? `<section>${insights.months(s)}</section>` : ''}
 ${insights.workload(s)}
 ${
   s.users
     ? `<section><h2>你的发言节奏</h2>
 <p>最常发言的时段为 ${head(s.hours, (k) => pad(k) + ':00–' + pad((k + 1) % 24) + ':00')}。共涉及 ${fmt(s.sessions)} 段对话。</p>
 <details><summary>估算互动时间 · ${fmt(s.minutes[1])} 分钟</summary>
 <p>每次发言后假设互动 5 分钟，跨设备、跨客户端取并集。改按 2 分钟或 10 分钟，分别约 ${fmt(s.minutes[0])} 和 ${fmt(s.minutes[2])} 分钟。这个估计只反映发言密度，不能代表真实工作时长。</p></details></section>
 <section><h2>常用搭档</h2><p>能归属模型的发言有 ${fmt(s.known)} / ${fmt(s.users)} 条。按记录中的主模型统计，客户端配置与实际路由可能不同。可识别不足 80% 或领先不足以排除未知项影响时，标为未定。</p>
 ${s.models.length ? table(['模型族', '关联发言', '占已知比例'], s.models.map(([m, n]) => `<tr><td>${esc(m)}</td><td>${fmt(n)}</td><td>${((100 * n) / s.known).toFixed(1)}%</td></tr>`).join('')) : ''}</section>
 ${s.textCount ? `<section><h2>有哪些协作习惯？</h2>
 <p>在 ${fmt(s.textCount)} 条发言上以本机规则识别。一条可能匹配多种意图，也可能误判。</p>
 ${s.behaviors.length ? table(['表达方式', '发言', '对话', '活跃日', '示例日期'], s.behaviors.map((b) => `<tr><td>${b.label}</td><td>${b.count}</td><td>${b.sessions}</td><td>${b.days}</td><td>${b.dates.join(' · ')}</td></tr>`).join('')) : ''}
 ${reflection(s)}
 </section>` : ''}`
     : ''
 }`}
 ${
   variants.length
     ? `<section><h2>${en?'Quote previews · Private':'原话候选 · 仅你可见'}</h2><p>${en?'Check for sensitive information before saving. These images are excluded from the shared gallery.':'请逐张核对是否含敏感信息。默认分享目录不含这些图片。勾选只会启用该张的本机保存。'}</p>
 ${variants.map((v, i) => `<div class="quote"><img alt="${en?'Poster preview':'候选海报'}" src="data:image/png;base64,${v.png}"><label><input type="checkbox"> ${en?'I approve this quote for sharing':'我确认这句原话可公开'}</label>　<a class="btn" download="selected-${i + 1}.png" hidden>${en?'Save image':'保存这张'}</a></div>`).join('')}
 <script>document.querySelectorAll('.quote').forEach(section=>{const box=section.querySelector('input'),link=section.querySelector('a');box.onchange=()=>{link.hidden=!box.checked;if(box.checked)link.href=section.querySelector('img').src;else link.removeAttribute('href')}})</script></section>`
     : ''
 }
 ${en ? "" : `<section><details${s.paid || Object.keys(s.audits).length ? ' open' : ''}><summary>用量与账单</summary>
 <p>可计量的原生记录 ${fmt(s.usage)} 条。不同模型的分词方式有差异。累计快照已差分，缓存与推理分项不重复累加。</p>
 <p>${s.paid ? '手填实付金额 ¥' + fmt(s.paid.subscription + s.paid.api) + '，其中订阅 ¥' + fmt(s.paid.subscription) + '，按量 ¥' + fmt(s.paid.api) + '。' : '未提供实付账单，无法得知订阅或实际支出。'}</p>
 ${
   Object.keys(s.audits).length
     ? `<h3>CC Switch 独立对账</h3>
 <p>本地路由与导入记录可能重叠，未加入上方用量。仅含成功请求明细，按原表列出输入、输出和已有的正值估价，不把估价视作扣款。</p>
 ${table(
   ['工具 / 渠道', '请求', '输入', '输出', '估价 USD', '有估价'],
   Object.entries(s.audits)
     .map(([id, b]) => {
       const [a, c] = id.split('/');
       return `<tr><td>${clients[a]} / ${c}</td><td>${b.calls}</td><td>${fmt(b.input)}</td><td>${fmt(b.output)}</td><td>${b.priced ? (b.micros / 1e6).toFixed(4) : '—'}</td><td>${b.priced}</td></tr>`;
     })
     .join(''),
 )}`
     : ''
 }
 </details><details><summary>来源核对 · 仅统计可读取的记录</summary>
 ${table(['客户端', '可见日期', '活跃日', '本人发言', 'Token'], sourceRows)}
 <p>去重时遇到 ${fmt(s.duplicates)} 条重复记录，另有 ${fmt(s.conflicts)} 组冲突未计入。— 表示没有对应的可用数据。</p>
 ${s.devices.length > 1 ? '<h3>各导入包</h3>' + s.devices.map((d, i) => `<p>第 ${i + 1} 包 · ${d.sources.map((k) => clients[k]).join('、')} · ${d.uniqueUsers} 条发言（包内去重）</p>`).join('') : ''}
 <small>统计规则 v2 · 本页包含私人信息。公开前只挑选你希望分享的海报。</small></details></section>`}</html>`;
}
module.exports = { detail };
