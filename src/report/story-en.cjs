const { client, label, md, compact } = require('../en.cjs');
const { pad } = require('../core.cjs');
const fmt = n=>n.toLocaleString('en-US');
function scenes(s) {
  if(!s.users)return [];
  const r=s.rhythm, rows=[];
  function add(title,caption,score=0){rows.push({title,caption,score,topic:'Your rhythm'});}
  if(r.midnight)add('Past midnight',`You crossed midnight in the same thread ${r.midnight} times.`,r.midnight/s.days*5);
  if(r.mostDays>=3)add('To be continued',`One thread kept you coming back on ${r.mostDays} different days.`,r.mostDays/s.days);
  if(r.widest.sessions>=2)add('Many tabs',`${fmt(r.widest.count)} messages across ${r.widest.sessions} threads on ${md(r.widest.day)}.`,r.widest.sessions/12);
  if(r.short>=3 && r.short*3>=s.users)add('In a word',`${fmt(r.short)} messages had five characters or fewer.`,r.short/s.users);
  if(r.late*4>=s.users)add('Night owl',`${fmt(r.late)} messages between 11 pm and 5 am.`,r.late/s.users);
  if(r.oneShot>=3 && r.oneShot*2>=s.sessions)add('One and done',`You sent just one message in ${fmt(r.oneShot)} threads.`,r.oneShot/s.sessions);
  add('Peak day',`You sent ${fmt(r.busiest.count)} messages on ${md(r.busiest.day)}.`);
  return rows.sort((a,b)=>b.score-a.score);
}
function english(d,s,opts) {
  const {nickname,opening,quote,sharePaid}=opts, r=s.rhythm,w=s.work;
  const [hour,count]=s.hours[0]||[0,0], top=s.winner?s.models[0]:s.frequency[0];
  const tie=!s.winner && top && s.frequency[1]?.[1]===top[1];
  const pay=s.paid && sharePaid;
  const habit=s.behaviors.find(x=>x.days>=3 && x.sessions>=3);
  const phrases={
    plan:['Before you','get started,','show the plan.'],verify:['Done?','Run the tests','one more time.'],
    source:['Keep the','sources','close at hand.'],shorter:['Read it back.','Now make it','shorter.'],
    more:['Stick around.','There’s always','one more idea.'],compare:['Bring options.','Let’s see them','side by side.'],
    finish:['Leave room','for one more','little edit.']
  };
  const phrase=quote ? {title:quote.text,topic:'On repeat',caption:`${quote.count} times in ${quote.sessions} threads.`} :
    habit ? {title:label(habit.label),topic:'Your style',caption:`${fmt(habit.count)} messages in ${fmt(habit.sessions)} threads followed this pattern.`} :
      scenes(s).find(x=>!d.solo||x.title!=='Many tabs');
  let letter=['Start here.','See where','it takes us.'], why='Your first recorded day was '+md(s.first)+'.';
  if(s.finish>=3 && s.returns*2>s.finish && s.behaviors.some(b=>b.id==='finish'&&b.sessions>=3&&b.days>=3)){
    letter=['One last edit?','Keep the','laptop open.'];
    why=`You followed up within 30 minutes on ${s.returns} of ${s.finish} final edits.`;
  } else if(habit){letter=phrases[habit.id];why=`This pattern appeared on ${habit.days} days.`;}
  else if(w.quietDays){letter=['Quiet days.','Still a little','hum of work.'];why=`${compact(w.quietTokens)} tokens on ${w.quietDays} days with no recorded messages.`;}
  else if(s.gap>=2){letter=['Save a spot.','We might','come back.'];why=`You returned to one thread after ${s.gap} days.`;}
  else if(s.longest>1){letter=['Same time','tomorrow?','Let’s see.'];why=`Your longest streak lasted ${s.longest} days.`;}
  const billing=pay ? {title:'Paid this year',value:d.billing.value,key:'Tokens',detail:s.tokens?compact(s.tokens):'Unknown',
    caption:`Subscription ¥${fmt(s.paid.subscription)} · Metered ¥${fmt(s.paid.api)}`} :
    s.tokens ? {title:'Tokens used',value:compact(s.tokens),key:w.extra?'Other runs':'Peak day',
      detail:w.extra?compact(w.extra):md(w.peak.day),caption:w.extra?
      `Forks and background runs used ${Math.round(w.extra*100/s.tokens)}% of all tokens.`:
      `${compact(w.peak.tokens)} tokens on ${md(w.peak.day)} alone.`} :
    s.users ? {title:'Active days',value:d.days,key:'Estimate',detail:fmt(s.minutes[1])+' min',caption:'Five minutes per message, with overlaps counted once.'} :
    {title:'CC Switch',value:String(Object.keys(s.audits).length),key:'Groups',detail:'By channel',caption:'See the private report for channel details.'};
  return {...d,en:true,name:nickname || (d.demo?'Alex':'My year'),billing,letter,why,phrase,
    longestText:s.days>1 ? `${fmt(r.busiest.count)} of them came on ${md(r.busiest.day)}.`:`Longest message: ${fmt(s.chars)} characters.`,
    peakName:s.hours[1]?.[1]===count?'A tie for busiest hour':'Your busiest hour',
    peakDetail:`${fmt(count)} messages from ${d.time} to ${pad((hour+1)%24)}:00.`,
    partner:d.solo?(r.widest.sessions>1?'Many tabs':'Solo'):tie?'A tie':s.winner?top[0]:client(top?.[0]),
    rate:d.solo?fmt(r.widest.sessions):d.rate,
    partnerTitle:d.solo?'Most threads in one day':s.winner?'Most used model':'Most used app',
    partnerDetail:d.solo?`${r.widest.sessions} threads on ${md(r.widest.day)}.`:top?`${tie?'Each tied app had ':''}${fmt(top[1])} of ${fmt(s.users)} messages.`:'',
    receiptTitle:pay?'Spending':s.tokens?'Tokens':s.users?'Time':'Usage',paid:!!pay,
    opening:opening?'“'+opening+'”':s.users?'See you next year.':'A year in numbers.',
    lastTitle:opening?'First words':s.users?'Day one':'Looking back',
    lastIntro:opening?'Your first message on '+md(s.first):'It started on '+md(s.first)+'.',
    lastLine:s.users?'Until the next idea.':'See you next year.'};
}
module.exports={english,scenes};
