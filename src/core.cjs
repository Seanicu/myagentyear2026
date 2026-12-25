const { createHash } = require('node:crypto');
const fs = require('node:fs');
const clients = {
  codex: 'Codex',
  'claude-code': 'Claude Code',
  opencode: 'OpenCode',
  'cc-switch': 'CC Switch',
  copilot: 'Copilot',
  workbuddy: 'WorkBuddy',
  qoder: 'Qoder',
  antigravity: 'Antigravity',
  deepseek: 'DeepSeek',
  gemini: 'Gemini CLI',
  other: '其他工具',
};
const names = Object.keys(clients);
const hash = (...parts) => createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 32);
const isoDay = (n) => new Date(n).toISOString().slice(0, 10);
const pad = (n) => String(n).padStart(2, '0');
const allowedNum = (n) => Number.isSafeInteger(n) && n >= 0;
class Problem extends Error {}
function check(ok, msg) {
  if (!ok) throw new Problem(msg);
}
function clock(zone) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const cache = new Map();
  return (ms) => {
    const key = Math.floor(ms / 60000);
    if (!cache.has(key)) {
      const parts = Object.fromEntries(fmt.formatToParts(ms).map((x) => [x.type, x.value]));
      cache.set(key, {
        day: [parts.year, parts.month, parts.day].join('-'),
        hour: +parts.hour,
        time: parts.hour + ':' + parts.minute,
      });
    }
    return cache.get(key);
  };
}
function timestamp(value) {
  if (typeof value === 'number') return value < 1e11 ? value * 1000 : value;
  if (typeof value !== 'string' || !/(?:Z|[+-]\d\d:?\d\d)$/i.test(value)) return NaN;
  return Date.parse(value);
}
function modelName(value) {
  if (typeof value !== 'string') return '';
  const s = value.toLowerCase().split('/').pop();
  const gpt = s.match(/^(gpt-\d{1,2}(?:\.\d{1,2})?[a-z]?|o[134])(?:[-.:]|$)/);
  if (gpt) return gpt[1].toUpperCase().replace(/O/, 'o');
  const claude = s.match(/^claude-(?:\d[-.]\d-)?(opus|sonnet|haiku)(?:[-.]|$)/);
  if (claude) return 'Claude ' + claude[1][0].toUpperCase() + claude[1].slice(1);
  return (
    Object.entries({
      gemini: 'Gemini',
      deepseek: 'DeepSeek',
      kimi: 'Kimi',
      qwen: 'Qwen',
      grok: 'Grok',
      glm: 'GLM',
      minimax: 'MiniMax',
      doubao: 'Doubao',
      seed: 'Seed',
      claude: 'Claude',
      llama: 'Llama',
    }).find(([key]) => s === key || s.startsWith(key + '-'))?.[1] || ''
  );
}
const habits = {
  plan: [
    '先看方案',
    /先.{0,8}(分析|方案|计划|规划|步骤|思路|列提纲)|等我确认|先别动手|先不要改|不要直接(改|操作)|plan first|(?:give|show|draft).{0,12} plan|before (?:you )?(?:edit|change|code)|start with a plan/i,
  ],
  verify: [
    '验证结果',
    /(?:测试|验证|测|核实|核对)(?:一下|能否|是否)|(?:实际|再|需要|请|帮我|现在|去|完成后|进行)(?:做|跑|执行|一下)?(?:测试|验证(?!码)|自测|验收)|(?:进行|做).{0,4}(测试|验证(?!码))|(?:跑|运行|执行|补).{0,8}(?:测试|用例)|(?:请|再|实际|帮我|^)(?:验证(?!码)|核实|复查|检查一下|核对结果)|跑一遍$|实测|交叉验证|double[ -]?check|run (?:the )?test suite|run (?:the |all |unit |integration )?tests|verify (?:it|this|the)|test (?:it|this|the)/i,
  ],
  source: [
    '追问出处',
    /(?:给|附|列|找出|标注|提供|注明|查).{0,8}(出处|来源|原文|引用|链接|依据)|有.{0,4}依据|哪里看到|cite (?:your )?sources|show (?:me )?(?:the )?sources/i,
  ],
  shorter: [
    '精简表达',
    /精简|长话短说|言简意赅|缩短|简短一点|简洁点|太啰嗦|shorten (?:it|this)|make it shorter|keep it brief/i,
  ],
  more: [
    '继续追问',
    /还有呢|再来几个|还有什么|^继续[吧。！!\s]*$|what else|tell me more|^keep going[.! ]*$/i,
  ],
  retry: ['重新尝试', /还是不对|重来一次|再试一次|try again|still (?:wrong|broken)/i],
  chinese: [
    '中文回复',
    /(?:用|换成|改用)中文(?:回答|回复|说|解释)|(?:请|说)中文|(?:answer|reply) in chinese/i,
  ],
  bedtime: ['准备休息', /(?:我|先|要)去睡觉|我要睡了|i(?:’|')m (?:off to bed|going to sleep)/i],
  finish: [
    '追加修改',
    /最后(?:再)?改(?:一下|一次|一处)|最后一处修改|one (?:last|more) (?:change|edit|tweak)/i,
  ],
  compare: [
    '比较选项',
    /对比|比较一下|优缺点|优劣|有什么(?:区别|差别|差异)|哪(?:个|种).{0,8}(?:更好|好一些|更适合)|(?:几个|多个|两种|两套|三个)(?:方案|选项)|pros and cons|weigh the options|compare (?:the|these|both)|side by side/i,
  ],
};
function clean(text) {
  return text
    .slice(0, 32768)
    .replace(/```[\s\S]*?(?:```|$)/g, ' ')
    .replace(/<[^>]+>[\s\S]*?<\/[^>]+>/g, ' ')
    .replace(/^(?:>|\s{4}|\$ ).*$/gm, ' ')
    .trim();
}
function features(text) {
  return require('./signals.cjs').signals(text, habits).tags;
}
function candidate(t) {
  if (typeof t !== 'string') return '';
  t = t.trim();
  if (
    /^[A-Za-z ,.!?']{3,32}$/.test(t) &&
    !/password|account|secret|address|customer|project|name|client|token/i.test(t)
  )
    return t;
  return /^[\p{Script=Han}，。！？、… !?]{2,12}$/u.test(t) &&
    !/姓名|地址|密码|账号|公司|客户|密钥|电话|项目|身份|银行|账号|支付/.test(t)
    ? t
    : '';
}
function countTokens(...raw) {
  const a = raw.map((n) => n ?? 0);
  return a.every((n) => allowedNum(n) && n <= 1e12) && raw.some((n) => n != null)
    ? a.reduce((x, y) => x + y, 0)
    : null;
}
function escapeHtml(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}
function readJSON(file, max = 64 * 1024 ** 2) {
  const info = fs.lstatSync(file);
  check(info.isFile() && info.size <= max, '输入需要是大小在限制内的普通文件。');
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}
module.exports = {
  clients,
  names,
  hash,
  pad,
  isoDay,
  Problem,
  check,
  allowedNum,
  clock,
  timestamp,
  modelName,
  habits,
  features,
  clean,
  candidate,
  countTokens,
  escapeHtml,
  readJSON,
};
