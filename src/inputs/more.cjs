const { separate } = require('../usage.cjs');
const path = require('node:path');
const { timestamp, countTokens, hash } = require('../core.cjs');
const { userText, injected } = require('./logs.cjs');

async function deepseek(rows, ctx) {
  let sid,
    pending,
    cut = 0;
  for await (const r of rows) {
    if (['header', 'session'].includes(r.type)) {
      if (r.origin === 'subagent' || r.delegationDepth > 0 || r.id === ctx.exclude) {
        ctx.issue('excluded');
        return;
      }
      sid = r.id;
      cut = r.seedLength || 0;
      continue;
    }
    if (!sid || (r.seq <= cut && cut > 0) || !r.data) continue;
    const d = r.data,
      at = timestamp(r.time);
    if (
      r.type === 'user/message' &&
      (!d.source?.kind || d.source.kind === 'user') &&
      (!r.surfaceOp || r.surfaceOp === 'append')
    ) {
      const text = userText(d.content);
      if (!text.trim() || injected(text)) continue;
      pending = ctx.user({ sid, key: d.id, at, text });
    } else if (['assistant/message', 'compaction/summary'].includes(r.type)) {
      const model = String(d.message?.source?.model || d.model || '')
        .split(':')
        .pop();
      if (r.type === 'assistant/message') ctx.attach(pending, model);
      const u = d.usage;
      if (!u) continue;
      const tokens =
        u.totalTokens ?? countTokens(u.inputTokens, u.outputTokens, u.cacheReadTokens, u.cacheWriteTokens);
      ctx.usage({ sid, at, key: d.message?.id || d.id || hash(sid, r.seq, at), model, tokens,
        parts: separate(tokens,u.inputTokens,u.outputTokens,u.cacheReadTokens,u.cacheWriteTokens) });
    }
  }
  if (!sid) ctx.issue('unsupported');
}
async function antigravity(rows, ctx, file) {
  const dir = path.dirname(file);
  const sid =
    path.basename(dir) === 'logs' ? path.basename(path.dirname(path.dirname(dir))) : path.basename(dir);
  if (sid === ctx.exclude) return;
  let pending;
  for await (const row of rows) {
    const at = timestamp(row.created_at ?? row.timestamp);
    if (row.step_index == null) {
      ctx.issue('invalid');
      continue;
    }
    const key = hash(sid, row.step_index);
    if (row.type === 'USER_INPUT') {
      const text = row.content;
      if (typeof text !== 'string' || !text.trim() || injected(text) || /^changed setting /i.test(text))
        continue;
      pending = ctx.user({ sid, key, text, at });
    } else if (row.type === 'PLANNER_RESPONSE' && row.status === 'DONE') {
      const model = String(row.model || '').replaceAll(' ', '-');
      ctx.attach(pending, model);
      const tokens = countTokens(
        row.input_tokens,
        row.output_tokens,
        row.cache_read_tokens,
        row.cache_write_tokens,
      );
      if (tokens > 0) ctx.usage({ sid, at, key, model, tokens,
        parts: separate(tokens,row.input_tokens,row.output_tokens,row.cache_read_tokens,row.cache_write_tokens) });
    }
  }
}
module.exports = { deepseek, antigravity };
