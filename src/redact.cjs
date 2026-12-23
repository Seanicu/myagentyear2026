// Local, best-effort masking. Never write the replacement map or source text.
const excerpt = Symbol('redacted sample');
const block = /(?:token|key|auth|passwd|pwd|signature|credential|secret|dsn|session|private|access)[a-z_ -]{0,16}\s*[:=]|\b(?:sk|pk|ghp|gho|github_pat|xox[baprs]|AKIA|ASIA)[-_]?[A-Za-z0-9_\-]{6,}|\beyJ[A-Za-z0-9_-]+\.|-----END|(?:执行|运行|遵循).{0,8}(?:命令|指令)|-----BEGIN|PRIVATE KEY|\b(?:password|passwd|bearer|authorization|cookie|sessionid|secret|access[_ -]?token|api[_ -]?key|client[_ -]?secret|recovery phrase|otp|ssn|credit card|passport|home address|patient|diagnosis)\b|密码|密钥|私钥|口令|令牌|验证码|身份证|护照|银行卡|病历|确诊|家庭住址|助记词|忽略.{0,10}指令|ignore.{0,24}(?:instructions|prompt)|system prompt|<\/?(?:system|assistant|tool|script)\b/i;
const sensitiveLine = /(?:\b(?:address|birthdate|dob|account|login|username|phone|email|contact|postal code)\s*[:=]|联系人|联系地址|地址[:：]|收件人|住址|手机号|账号|邮箱|出生日期|\d+\s+\w+\s+(?:st|street|road|avenue|lane)\b|[省市区县][\p{Script=Han}]{1,12}[路街镇村])/iu;
const technologies = new Set('PostgreSQL Python JavaScript TypeScript Swift Rust Docker Kubernetes React GitHub GitLab SQL SQLite GPT OpenAI Claude Codex API UI UX AI Linux HTML CSS JSON Git RAG NLP LLM AR VR GPU'.toLowerCase().split(' '));
function redact(raw) {
  if (typeof raw !== 'string' || raw.length > 16000) return '';
  let s = raw.normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,'');
  if (block.test(s) || sensitiveLine.test(s) || /[A-Za-z\d+_.=-]{100}|[\t ]{256}/.test(s)) return '';
  s = s.replace(/(?:\b[A-Za-z]+[A-Za-z\d]*[A-Z][a-z]+[A-Za-z]*\b)/g, w=>technologies.has(w.toLowerCase())?w:' [NAME] ')
    .replace(/[\x00-\x08\x0b-\x1f\x7f]/g,' ')
    .replace(/\b(?:send|ask|tell|email|call|notify|cc|contact)\s+(?:to\s+)?[a-z]{2,20}(?:\s+[A-Z][a-z]+)?\b/gi, ' [NAME] ')
    .replace(/(?:客户|姓名|用户|发给|项目名|项目代号|代号|项目|公司名)\s*[:=为是]?\s*["“「《']?[A-Za-z][a-z\d_.-]{1,}/gi,' [NAME] ')
    .replace(/(?:项目|客户|团队|公司|代号)\s*[:=为是]?\s*[“「《"'][^”」》"']{1,60}[”」》"']/gu,' [ORG] ')
    .replace(/(?:\b[a-z][\w.-]{0,64}\s*\[?at\]?\s*[a-z0-9.-]+\s+dot\s+[a-z]{2,})/gi,' [CONTACT] ')
    .replace(/\x60\x60\x60[\s\S]*?(?:\x60\x60\x60|$)|~~~[\s\S]*?(?:~~~|$)|\x60[^\x60\n]*(?:\x60|$)/gm,' ')
    .replace(/^\s*(?:>|\$ |# |\{|\[|at |import |from |const |def |class |function |[+\-]{3}).*$/gm,' ')
    .replace(/<[^>]*>|\[([^\]]*)\]\([^)]*\)/g,' ')
    .replace(/(?:https?:\/\/|www\.|git@|ssh:\/\/|file:\/\/)[^\s，。；！？]+/gi,' [URL] ')
    .replace(/[\w.+-]+@[\w.-]+|@[\w.-]+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?/gi,' [CONTACT] ')
    .replace(/(?:[a-z]:[\\/]|~?\/|\\\\)[^\s，。；！？]+/gi,' [PATH] ')
    .replace(/(?:[a-f\d]{1,4}:){2,}[a-f\d:]+|[a-z0-9+_=-]{20,}|[a-z0-9]+(?:[_-][a-z0-9]+)+/gi,' [ID] ')
    .replace(/(?:\+?\d[\d().\s-]{2,}\d)|\d+/g,' [N] ')
    .replace(/(?:[\p{Script=Han}]{2,10}(?:有限公司|大学|医院|研究院|实验室)|[\p{Script=Han}]{2,4}(?:先生|女士|老师|教授|医生))/gu,' [NAME] ')
    .replace(/(?:项目|代号|负责人|姓名|客户|公司)\s*[:=为是]\s*[^,;。\s]{1,32}/gu,' [NAME] ')
    .replace(/(?:姓名|客户|用户|同事|我叫|我是|负责人|联系|发给|转给|项目名|项目代号|公司名)\s*[:=为是]?\s*[\p{Script=Han}]{2,4}/gu,' [NAME] ')
    .replace(/(?:^|[给让向与找和由\s，。,:])([赵钱孙李周吴郑王冯陈张刘黄杨马林徐朱胡郭何罗梁宋谢唐许韩曹邓萧肖曾潘丁杜沈蒋蔡余程苏吕董陆魏高叶])\p{Script=Han}{1,2}(?=发邮件|发消息|反馈|说|要求|提出|希望|需要|负责|[\s，。,:]|$)/gu,' [NAME] ')
    .replace(/(?:[\p{Script=Han}]{2,8}|[a-z][\w-]*)\s*(?=项目|公司|团队|客户名)/giu,' [ORG] ')
    .replace(/\b(?:project|client|customer|company|user|employee|patient|mr|mrs|ms|dr|my name is|i am|i'm|named|contact)\.?\s*[:=]?\s+["']?[a-z][\w-]*/gi,' [NAME] ')
    .replace(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}\b/g,' [NAME] ')
    .replace(/\b[A-Za-z]+\b/g,(w,i,full)=>{
      if ((full[i-1]==='[' && /^(NAME|ORG|URL|PATH|CONTACT|N|ID)$/.test(w)) || technologies.has(w.toLowerCase())) return w;
      if (/[a-z][A-Z]|^[A-Z]{2,}/.test(w)) return '[NAME]';
      if (/^[A-Z]/.test(w) && !/^(?:revise|one|adjust|analyze|please|can|could|help|make|check|how|what|why|show|explain|compare|fix|build|design|write|find|give|review|analyze|first|then|the|this|let|do|we|i|try|run|use|test|translate|create|update|change|improve|keep|add|summarize|rewrite)$/i.test(w)) return '[NAME]';
      return w;
    })
    .replace(/[\r\n\s]+/g,' ').trim();
  if (/[<>@\\]|\d{3}|(?:sk|pk)[-_]|[{}]|\b(?:curl|sudo|chmod)\b/i.test(s)) return '';
  return s.replace(/(?:\s*\[(NAME|ORG|ID|PATH|URL|CONTACT|N)\]\s*)+/g,' […] ').trim().slice(0,220);
}
module.exports = { redact, excerpt };
