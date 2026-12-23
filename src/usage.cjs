const { allowedNum } = require('./core.cjs');

const roles = {
  main: '主会话',
  subagent: '子 Agent',
  automation: '自动化',
  exec: '执行会话',
  fork: '分叉会话',
  agent: '其他 Agent 角色',
  unknown: '未区分会话类型',
};
function codexRole({ source, forked_from_id, agent_role }) {
  if (forked_from_id) return 'fork';
  if (source?.subagent || source?.sub_agent || ['subagent', 'sub_agent'].includes(source)) return 'subagent';
  if (source === 'automation' || source === 'exec') return source;
  return agent_role ? 'agent' : 'main';
}

// Keep only a reconciled input/output pair. Cache and reasoning are subsets.
function validSplit(p, tokens) {
  return (
    p &&
    allowedNum(p.input) &&
    allowedNum(p.output) &&
    p.input + p.output === tokens &&
    (p.cached === undefined || (allowedNum(p.cached) && p.cached <= p.input)) &&
    (p.created === undefined || (allowedNum(p.created) && p.created + (p.cached ?? 0) <= p.input)) &&
    (p.reasoning === undefined || (allowedNum(p.reasoning) && p.reasoning <= p.output))
  );
}
function split(tokens, current, previous) {
  function diff(key) {
    const n = current?.[key],
      base = previous ? previous[key] : 0;
    if (allowedNum(n) && allowedNum(base) && n >= base) return n - base;
  }
  const parts = { input: diff('input_tokens'), output: diff('output_tokens') };
  const cached = diff('cached_input_tokens'),
    reasoning = diff('reasoning_output_tokens');
  if (cached <= parts.input) parts.cached = cached;
  if (reasoning <= parts.output) parts.reasoning = reasoning;
  if (validSplit(parts, tokens)) return parts;
}
// For formats that report cache reads and writes separately from fresh input.
function separate(tokens, fresh, output, cached = 0, created = 0) {
  if (![fresh, output, cached, created].every(allowedNum)) return;
  const p = { input: fresh + cached + created, output, cached, created };
  if (validSplit(p, tokens)) return p;
}
module.exports = { separate, roles, codexRole, split, validSplit };
