const { clients } = require('./core.cjs');
const client = k => k === 'other' ? 'Other' : clients[k];
const labels = {
  编程与排错:'Coding and debugging',设计与交互:'Design and interaction',写作与润色:'Writing and editing',
  研究与查证:'Research',数据与图表:'Data and charts',部署与运维:'Deployment',学习与解释:'Learning',
  分析:'Analyze',规划:'Plan',比较:'Compare',创作:'Create',修改:'Revise',检查:'Check',解释:'Explain',发布:'Publish',
  先看方案:'Plan first',验证结果:'Check the work',追问出处:'Ask for sources',精简表达:'Keep it short',
  重新尝试:'Try again',中文回复:'Reply in Chinese',准备休息:'Bedtime',
  继续追问:'Follow up',追加修改:'One more edit',比较选项:'Weigh options',未知模型:'Unknown model',
};
const label = text => text.split(' → ').map(x=>labels[x] || x).join(' → ');
const roles = {main:'Main',subagent:'Subagents',automation:'Automation',exec:'Exec',fork:'Forks',agent:'Other roles',unknown:'Unclassified'};
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const md = d => months[Number(d.slice(5,7))-1]+' '+Number(d.slice(8));
const compact = n => Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2}).format(n);
function response(r) {
  if (r.candidates) r.candidates=r.candidates.map(c=>({...c,name:client(c.id)}));
  if (r.question) r.question = ({
    missing_source:'No conversation folders found. Which app or local export should I use?',
    export_scope:'Which apps should I include in one export? '+r.candidates?.map(c=>c.name).join(', '),
    scope:'Which sources should I use? '+r.candidates?.map(c=>c.name).join(', ')+'. Combine them or make separate reports?',
    no_records:'No usable records for this year. Try another year, source or device export?',
    permission:'Please grant access to the selected folder or choose another location.',
    personalization:'Do you allow this agent to interpret aggregate topic and habit statistics? Cloud processing is possible.',
  })[r.reason] || 'Which sources should I use?';
  if (r.message) r.message = r.reason==='runtime' ? 'Node.js 22.15 or later is required.' :
    'Could not complete the request. Check the selected sources, permissions, arguments and output folder.';
  r.unavailable?.forEach(response);
  return r;
}
module.exports={client,roles,label,months,md,compact,response};
