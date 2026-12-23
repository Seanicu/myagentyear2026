const {escapeHtml:esc,pad} = require('../core.cjs');
const {client,roles,label,md,months} = require('../en.cjs');
const {fmt,leading} = require('./story.cjs');
const {scenes} = require('./story-en.cjs');
const {chart} = require('./insights.cjs');
const leaders = (items,f)=>leading(items).map(([k])=>f(k)).join(', ')||'Unknown';
function panel(s,variants,demo,ticket,table) {
  const r=s.rhythm,w=s.work,l=s.language,v=s.vocabulary;
  const stats=[['Active days',s.days],['Messages',fmt(s.users)],['Longest streak',s.longest+' days'],
    ['Top app',leaders(s.frequency,client)],['Top model',s.winner?s.models[0][0]:'Undetermined'],
    ['First message of the day',leaders(s.firstHours,h=>pad(h)+':00–'+pad(h+6)+':00')]];
  const bar=(n,values)=>n?Math.max(2,n*100/Math.max(...values)):0;
  const picks=scenes(s).slice(0,3);
  const column=(title,rows)=>!rows.length?'':`<article><h3>${title}</h3>${rows.slice(0,5).map(x=>
    `<p><b>${fmt(x.count)} · ${+(100*x.count/l.n).toFixed(1)}%</b>${esc(label(x.label))}</p><i style="width:${100*x.count/l.n}%"></i>`).join('')}</article>`;
  const pair=l.pairs.find(x=>x.sessions>=2&&x.count>=3);
  const preferences={plan:'Show the plan first and wait for my confirmation.',verify:'Test your changes and flag what remains untested.',
    source:'Keep links to the original sources.',shorter:'Lead with a short answer.',compare:'Give me options and explain tradeoffs.',
    retry:'Explain what went wrong before trying again.', chinese:'Please reply in Chinese.',
    bedtime:'Leave a short progress note before pausing.',
    more:'Leave room for follow-up questions.',finish:'Keep the previous draft for comparison.'};
  const tips=s.behaviors.filter(b=>b.days>=3&&b.sessions>=3).slice(0,3);
  const evolution=s.evolution;
  return `<nav><b>↵ Agent Yearbook</b><small>${demo?'Fictional example':'Private report'}</small></nav>
  <header><h1><span class="year">${s.year}</span><br>My year with AI</h1><a class="btn" href="../share/index.html">View posters ↗</a></header>
  <p>${s.rangeStart} to ${s.rangeEnd} · ${esc(s.zone)} · Through ${s.through}</p>
  ${ticket?'<!--annual-reading-'+ticket+'-->':''}
  ${s.users?`<div class="scenes">${picks.map(x=>`<article><strong>${x.title}</strong>${x.caption}</article>`).join('')}</div>
  <p>${fmt(s.sessions)} threads, ${+(s.users/s.sessions).toFixed(1)} messages per thread on average and a median of ${r.median}. Your longest thread had ${fmt(r.longestThread)} messages.</p>
  <p>You left ${fmt(r.oneShot)} threads after one message and returned on a later day ${fmt(r.revisits)} times. Your longest message had ${fmt(s.chars)} characters. ${s.gap?'Longest break in a thread: '+s.gap+' days.':''}</p>
  <p>${+(s.users/s.days).toFixed(1)} messages per active day. ${fmt(r.weekend)} on weekends and ${fmt(r.late)} between 11 pm and 5 am.</p>` : ''}
  ${v?.frequent.length?`<section><h2>The words you kept coming back to</h2>
  ${v.frequent.slice(0,6).map(t=>`<div class="term"><b>${esc(t.word)}</b><span>${fmt(t.count)} times</span>
  <div class="wave">${t.months.map((n,i)=>`<i title="${months[i]} · ${n}" style="height:${n?bar(n,t.months):3}%;background:${n===Math.max(...t.months)?'#ff502a':n?'#2445db':'#c4bafb'}"></i>`).join('')}</div></div>`).join('')}
  <small>January to December. Orange marks the peak month for each word.</small>
  ${v.seasons.some(a=>a.length)?`<h3>What stood out each quarter</h3><div class="quarters">${v.seasons.map((a,i)=>`<article><b>Q${i+1}</b><p>${a.map(t=>esc(t.word)).join(' · ')||'No distinct terms'}</p></article>`).join('')}</div><small>TF-IDF highlights words concentrated in one quarter.</small>`:''}
  ${v.cooccurrence.length?'<h3>Words that travel together</h3><div class="twins">'+v.cooccurrence.map(x=>'<span>'+esc(x.word)+' · '+x.count+' messages</span>').join('')+'</div>':''}
  <small>Based on ${fmt(v.n)} local messages. Terms may include private names. Keep this page private.</small></section>`:''}
  ${l.topics.length||l.verbs.length?`<section><h2>What did you ask for?</h2><div class="wordlist">${column('Topics',l.topics)}${column('Actions',l.verbs)}</div>
  ${pair?'<h3>'+esc(label(pair.label))+'</h3><p>'+pair.count+' consecutive message pairs in '+pair.sessions+' threads within 24 hours.</p>':''}
  <small>Local dictionary matches can overlap or miss context.</small></section>`:''}
  ${s.users?'<div class="grid">'+stats.map(([k,n])=>'<div>'+k+'<strong>'+esc(n)+'</strong></div>').join('')+'</div>':''}
  ${s.users||s.tokens?`<section><h2>Month by month</h2><p>${s.users?'<b class="blue">■ Your messages</b> ':''}${s.tokens?'<b class="red">■ Tokens</b> ':''}Each series uses its own peak. Select a month for details.</p>
  <div class="duet">${s.months.map((n,i)=>{
    const text=[months[i],s.users&&fmt(n)+' messages',s.tokens&&fmt(w.months[i])+' tokens'].filter(Boolean).join(' · ');
    return `<details name="month"><summary aria-label="${text}" title="${text}"><b class="pair"><i style="height:${bar(n,s.months)}%"></i><i style="height:${bar(w.months[i],w.months)}%"></i></b>${i+1}</summary><span>${text}</span></details>`;
  }).join('')}</div></section>`:''}
  ${s.tokens?`<section><h2>Where did the tokens go?</h2><strong>${fmt(s.tokens)} tokens</strong>
  <p>${fmt(w.sessions)} threads across ${w.days} days. Peak usage on ${md(w.peak.day)} with ${fmt(w.peak.tokens)} tokens and ${fmt(w.peak.messages)} recorded messages.</p>
  ${s.users&&w.quietDays?'<p>'+fmt(w.quietTokens)+' tokens across '+w.quietDays+' days with no recorded messages.</p>':''}
  ${w.extra?'<p>'+fmt(w.extra)+' tokens in '+fmt(w.extraSessions)+' forks and background runs.</p>':''}
  ${chart('By session type',Object.entries(roles).map(([k,name])=>[name,w.byRole[k]]))}
  ${chart('Input and output',[['Input',w.input],['Output',w.output],['Unclassified',w.unknown]])}
  ${chart('Input with cache details',[['Cached',w.cached],['Uncached',w.cacheBase-w.cached]])}
  ${chart('Output with reasoning details',[['Reasoning',w.reasoning],['Other',w.reasoningBase-w.reasoning]])}
  ${chart('Tokens by model',w.byModel.map(([m,n])=>[label(m),n]))}</section>`:''}
  ${s.users?`<section><h2>Your rhythm</h2><p>Peak hour starting at ${leaders(s.hours,h=>pad(h)+':00')}.</p>
  <details><summary>Estimated interaction time · ${fmt(s.minutes[1])} minutes</summary>
  <p>Overlapping five-minute windows after each message count once. Two- and ten-minute windows give ${fmt(s.minutes[0])} and ${fmt(s.minutes[2])} minutes. Actual work time may differ.</p></details></section>
  <section><h2>Models you worked with</h2><p>${fmt(s.known)} of ${fmt(s.users)} messages have a known model. We name a leader only with at least 80% coverage and a lead larger than the unknown count.</p>
  ${s.models.length?table(['Model family','Messages','Share of known'],s.models.map(([m,n])=>`<tr><td>${esc(m)}</td><td>${fmt(n)}</td><td>${(100*n/s.known).toFixed(1)}%</td></tr>`).join('')):''}</section>`:''}
  ${s.behaviors.length?`<section><h2>How you collaborate</h2>${table(['Pattern','Messages','Threads','Days','Examples'],s.behaviors.map(b=>`<tr><td>${label(b.label)}</td><td>${b.count}</td><td>${b.sessions}</td><td>${b.days}</td><td>${b.dates.join(', ')}</td></tr>`).join(''))}
  ${tips.length?'<h3>Preferences to take to your next agent</h3><ul>'+tips.map(b=>'<li>'+preferences[b.id]+'</li>').join('')+'</ul><small>Suggested wording only. No settings have changed.</small>':''}
  ${evolution?`<p>${label(evolution.label)} changed by ${(evolution.change*100).toFixed(1)} percentage points between the first and last 30 days on ${client(evolution.source)}.</p>`:''}</section>`:''}
  <section><details><summary>Usage and billing</summary><p>${fmt(s.usage)} usage records. Cached input and reasoning are counted once.</p><p>${s.paid?'Subscription ¥'+fmt(s.paid.subscription)+' · Metered ¥'+fmt(s.paid.api):'No confirmed payment information.'}</p>
  ${Object.entries(s.audits).map(([k,b])=>`<p>CC Switch · ${esc(k)} · ${b.calls} requests · ${fmt(b.input)} in · ${fmt(b.output)} out · USD estimate ${b.priced?b.micros/1e6:'unknown'} (separate from usage)</p>`).join('')}</details>
  <details><summary>Sources and coverage</summary>${table(['App','Date range','Days','Messages','Tokens'],Object.entries(s.bySource).map(([k,b])=>
    `<tr><td>${client(k)}<small>${s.stats[k].files} files · ${Object.entries(s.stats[k].issues).map(([reason,n])=>esc(reason)+' × '+n).join(', ')}</small></td><td>${b.first?b.first+' to '+b.last:'—'}</td><td>${b.days}</td><td>${b.users}</td><td>${fmt(b.tokens)}</td></tr>`).join(''))}
  ${s.devices.length>1?s.devices.map((d,i)=>'<p>Import '+(i+1)+' · '+d.sources.map(client).join(', ')+' · '+d.uniqueUsers+' messages before merging</p>').join(''):''}
  <p>${s.duplicates} repeated entries. ${s.conflicts} conflicting groups excluded. Only available records are included.</p></details></section>`;
}
module.exports={panel};
