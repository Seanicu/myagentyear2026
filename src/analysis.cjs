const fs = require('node:fs');
const path = require('node:path');
const { check, clock, hash, readJSON } = require('./core.cjs');
const { collect } = require('./inputs/index.cjs');
const { merge, unpack } = require('./merge.cjs');
const { summarize } = require('./metrics.cjs');
const { terms, analyze } = require('./vocabulary.cjs');
const { excerpt } = require('./redact.cjs');

const consent = {
  zh: '本机版已完成。是否允许当前 Agent 深度解读？脚本会重读本次选定的本机记录，提供脱敏后的用户发言节选、表达习惯、开放关键词、季度趋势及使用统计。可能经云端处理，自动脱敏可能遗漏专名、身份或业务信息。拒绝不影响本机版。',
  en: 'Your local report is ready. Allow this agent to write a deeper review? A local script will reread the selected sources and share redacted excerpts of your messages, writing patterns, open keywords, quarterly trends and usage metrics with this agent. Cloud processing is possible. Automatic masking can miss names, identities or business details. Declining keeps the local report intact.',
};
function scope(opts) {
  return hash(opts.demo, Object.entries(opts.inputs).sort(), opts.files.map(f=>path.resolve(f)).sort(),
    opts.exclude || process.env.CODEX_THREAD_ID || '');
}
function material(data, opts) {
  const local = clock(opts.zone);
  const s = summarize(data, opts);
  const rows = data.events.filter(e=>e.kind==='user' && e[excerpt] && e.at<=opts.now &&
    local(e.at).day.startsWith(opts.year+'-'));
  const v = analyze(rows,local,true);
  const frequent = v?.frequent || [];
  const top = new Map(frequent.map((r,i)=>[r.word,1/(i+1)]));
  const buckets = Array.from({length:12},()=>[]);
  const styles = new Map();
  for(const e of rows) {
    const month = +local(e.at).day.slice(5,7)-1;
    const words = [...new Set(e[terms])];
    if (!words.length) continue;
    const score = words.reduce((a,w)=>a+(top.get(w)||0),0) + Math.min(words.length,12)/12;
    // Drop common request framing and select one clause, never a thread transcript.
    const text = e[excerpt].replace(/^(?:请你?|麻烦你?|帮我|能否|please |could you |can you )+/i,'')
      .split(/[。！？!?;；]|\.\s/).map(x=>x.trim()).sort((a,b)=>b.length-a.length)[0];
    buckets[month].push({score,session:e.session,text});
    const start = words.slice(0,3).join(' ');
    if (words.length>=3) styles.set(start,(styles.get(start)||0)+1);
  }
  const seen = new Set();
  const samples = buckets.map((bucket,i)=>{
    const picks=[],counts=new Map();
    for(const r of bucket.sort((a,b)=>b.score-a.score)) {
      const key=r.text.toLowerCase().replace(/[\s\p{P}]/gu,'');
      if (seen.has(key) || key.length<8 || (counts.get(r.session)||0)>=3) continue;
      seen.add(key);
      counts.set(r.session,(counts.get(r.session)||0)+1);
      picks.push(r.text);
      if(picks.length===10)break;
    }
    return {month:i+1,excerpts:picks};
  }).filter(m=>m.excerpts.length);
  const {work:w,rhythm:r}=s;
  return {
    language:opts.lang, coverage:{messages:s.users,usableAfterMasking:rows.length,sampled:seen.size},
    usage:{activeDays:s.days,streak:s.longest,sessions:s.sessions,monthlyMessages:s.months,
      monthlyTokens:w.months,tokens:s.tokens,models:w.byModel.map(([m,n])=>[m==='未知模型'&&opts.lang==='en'?'Unknown model':m,n]),roles:w.byRole,backgroundSessions:w.extraSessions,
      daysWithoutMessages:w.quietDays,peakHours:s.hours.slice(0,4),weekend:r.weekend,late:r.late,
      oneMessageThreads:r.oneShot,median:r.median,returnVisits:r.revisits},
    topics:s.language.topics.map(x=>[opts.lang==='en'?require('./en.cjs').label(x.label):x.label,x.count]),
    actions:s.language.pairs.slice(0,8).map(x=>[opts.lang==='en'?require('./en.cjs').label(x.label):x.label,x.count]),
    habits:s.behaviors.map(b=>[b.id,b.count,b.sessions]),
    terms:frequent.map(t=>[t.word,t.count]),pairs:v?.cooccurrence||[],
    quarterlyTFIDF:v?.seasons.map(list=>list.map(t=>[t.word,t.count]))||[],
    recurringOpeningTerms:[...styles].filter(([,n])=>n>=3).sort((a,b)=>b[1]-a[1]).slice(0,15),
    samples
  };
}
async function prepare(report, opts) {
  check(path.basename(report)==='index.html' && path.basename(path.dirname(report))==='private' &&
    fs.lstatSync(report).isFile(),'请选择本机生成的私版报告。');
  const meta=readJSON(path.join(path.dirname(report),'analysis-scope.json'),4096);
  const marker=fs.readFileSync(report,'utf8').match(/<!--annual-reading-([a-f0-9]{32})-->/);
  check(marker && meta.digest===hash(marker[1],scope(opts),meta.year,meta.zone,meta.now,meta.lang),
    '来源与报告不一致，或该报告已完成解读。');
  const year=meta.year;
  const settings={...opts,year,zone:meta.zone,lang:meta.lang,now:meta.now,from:Date.UTC(year,0,1)-86400000,
    to:Math.min(meta.now,Date.UTC(year+1,0,2)),local:true,redact:true,quotes:false};
  const local=opts.demo ? require('./demo.cjs').demo(settings) : await collect(opts.inputs,settings);
  const data=merge([local,...opts.files.flatMap(f=>unpack(f,process.env.AAR_PASSWORD))]);
  check(!Object.values(local.stats).some(stat=>stat.issues.unreadable || stat.issues.missing),
    '原来源不可读，请检查路径与访问权限。');
  const profile=material(data,settings);
  return {status:'ready',ticket:marker[1],profile};
}
function bind(target,opts,ticket) {
  const {year,zone,now,lang}=opts;
  const digest=hash(ticket,scope(opts),year,zone,now,lang);
  fs.writeFileSync(path.join(target,'private','analysis-scope.json'),JSON.stringify({year,zone,now,lang,digest}),
    {mode:0o600,flag:'wx'});
}
module.exports={prepare,bind,consent};
