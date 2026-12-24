const { hash, timestamp, countTokens } = require('../core.cjs');
const { codexRole, split } = require('../usage.cjs');
function userText(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter(
      (p) =>
        p &&
        ['text', 'input_text'].includes(p.type) &&
        !p.synthetic &&
        !p.ignored &&
        typeof p.text === 'string',
    )
    .map((p) => p.text)
    .join('\n');
}
const injected = (t) =>
  /^\s*(?:<(?:(?:environment_context|permissions instructions|system-reminder|local-command|command-name|command-message|turn_aborted|subagent_notification|task-notification|user_instructions|collaboration_mode|instructions)\b)|# AGENTS\.md instructions|This session is being continued from a previous conversation|<INSTRUCTIONS>|Automation: )/i.test(
    t,
  );
// Prefer one representation within a rollout. Fallback input_text is only used on older logs.
async function codex(rows, ctx) {
  let sid = '',
    model = '',
    turn = '',
    skip = false,
    role = 'main',
    forkStart = NaN,
    snapshot,
    previous = null,
    priorSnapshot = false,
    primary = false,
    seq = 0;
  let fallback = [],
    pending,
    pendingTurn;
  for await (const row of rows) {
    const { type, timestamp: time, payload: p } = row;
    if (!p || typeof p !== 'object') continue;
    if (type === 'session_meta') {
      const { id } = p;
      if (typeof id !== 'string' || !id) {
        ctx.issue('invalid');
        continue;
      }
      sid = id;
      skip = ctx.exclude === id;
      role = codexRole(p);
      forkStart = role === 'fork' ? timestamp(p.timestamp || time) : NaN;
      snapshot = undefined;
      seq = 0;
      if (skip) ctx.issue('excluded');
      model = '';
      turn = '';
      previous = null;
      priorSnapshot = false;
      pending = null;
      continue;
    }
    if (skip || !sid) continue;
    if (type === 'turn_context') {
      turn = p.turn_id || '';
      model = p.model || '';
      if (!pendingTurn || pendingTurn === turn) ctx.attach(pending, model);
      continue;
    }
    if (type === 'event_msg' && p.type === 'task_started') {
      if (turn !== p.turn_id) {
        model = '';
        turn = p.turn_id || '';
        pending = null;
      }
    }
    if (
      type === 'response_item' &&
      ['function_call', 'custom_tool_call', 'web_search_call', 'local_shell_call'].includes(p.type)
    ) {
      const at = timestamp(time);
      if (!(at < forkStart))
        ctx.tool({
          sid,
          at,
          key: p.call_id || p.id,
          name: p.type === 'web_search_call' ? p.type : p.type === 'local_shell_call' ? 'shell' : p.name,
        });
    }
    const canonical = type === 'event_msg' && p.type === 'user_message';
    const alt = type === 'response_item' && p.type === 'message' && p.role === 'user';
    if (role === 'main' && (canonical || alt)) {
      const text = canonical ? (typeof p.message === 'string' ? p.message : '') : userText(p.content);
      if (!text.trim() || injected(text)) continue;
      const at = timestamp(time);
      // Timestamps + text distinguish successive interruptions sharing one turn id.
      const entry = { sid, key: p.id || hash(sid, at, text), at, text, model };
      if (canonical) {
        primary = true;
        for (const old of fallback) ctx.phrases.delete(old.id);
        fallback = [];
        pending = ctx.user(entry);
        pendingTurn = turn;
      } else if (!primary) {
        pending = ctx.user(entry, fallback);
        pendingTurn = turn;
      }
    }
    if (type !== 'event_msg' || p.type !== 'token_count' || !p.info) continue;
    const { total_token_usage: t, last_token_usage: last } = p.info;
    const total = t?.total_tokens ?? countTokens(t?.input_tokens, t?.output_tokens);
    const delta = last?.total_tokens ?? countTokens(last?.input_tokens, last?.output_tokens);
    let n;
    const at = timestamp(time);
    function record(key, tokens, parts) {
      // Replayed pre-fork snapshots establish a baseline but are not new work.
      if (at < forkStart) return;
      ctx.usage({ sid, key, at, tokens, model, role, parts });
    }
    if (Number.isSafeInteger(total) && total >= 0) {
      if (previous === null) {
        n = delta ?? (priorSnapshot ? null : total);
        if (n !== total) ctx.issue('baseline');
      } else if (total < previous) {
        ctx.issue('reset');
        n = null;
      } else n = total - previous;
      if (n > 0) {
        const parts = split(n, t, snapshot) ?? (delta === n ? split(n, last) : undefined);
        record(hash(sid, seq, total), n, parts);
      }
      snapshot = t;
      if (previous !== null && total < previous) seq++;
      previous = total;
      priorSnapshot = true;
    } else if (delta > 0) {
      record(hash(sid, time, delta), delta, split(delta, last));
      snapshot = undefined;
      previous = null;
      priorSnapshot = true;
    }
  }
  if (!primary) for (const entry of fallback) ctx.events.push(entry);
  if (!sid) ctx.issue('unsupported');
}
async function claude(rows, ctx) {
  let pending;
  for await (const r of rows) {
    if (
      r.isSidechain ||
      r.agentId ||
      r.isMeta ||
      r.isCompactSummary ||
      r.type === 'summary' ||
      r.sessionId === ctx.exclude
    )
      continue;
    if (!r.sessionId || !r.message) continue;
    const sid = r.sessionId,
      at = timestamp(r.timestamp),
      msg = r.message;
    if (r.type === 'user' && msg.role === 'user') {
      if (Array.isArray(msg.content) && msg.content.some((c) => c?.type === 'tool_result')) continue;
      const text = userText(msg.content);
      if (!text.trim() || injected(text)) continue;
      pending = { sid, event: ctx.user({ at, sid, text, key: r.uuid || hash(sid, at, text) }) };
    } else if (r.type === 'assistant' && msg.role === 'assistant' && msg.model !== '<synthetic>') {
      if (pending?.sid === sid) ctx.attach(pending.event, msg.model);
      if (Array.isArray(msg.content))
        for (const part of msg.content)
          if (part?.type === 'tool_use' || part?.type === 'server_tool_use')
            ctx.tool({ sid, at, key: part.id, name: part.name });
      if (!msg.usage) continue;
      const u = msg.usage;
      const tokens = countTokens(
        u.input_tokens,
        u.output_tokens,
        u.cache_creation_input_tokens,
        u.cache_read_input_tokens,
      );
      const cached = u.cache_read_input_tokens;
      const input = countTokens(u.input_tokens, cached, u.cache_creation_input_tokens);
      const parts =
        input != null && u.input_tokens != null && u.output_tokens != null
          ? {
              input,
              output: u.output_tokens,
              ...(cached != null ? { cached } : {}),
              ...(u.cache_creation_input_tokens != null ? { created: u.cache_creation_input_tokens } : {}),
            }
          : undefined;
      ctx.usage({ sid, at, model: msg.model, key: msg.id || r.requestId || r.uuid, tokens, parts });
    }
  }
}
async function normalized(rows, ctx) {
  for await (const r of rows) {
    if (!['user', 'usage'].includes(r.kind) || !r.session || !r.id) {
      ctx.issue('invalid');
      continue;
    }
    const entry = { at: timestamp(r.time), sid: r.session, key: r.id, model: r.model };
    if (r.kind === 'user' && typeof r.text === 'string' && !injected(r.text))
      ctx.user({ ...entry, text: r.text });
    else if (r.kind === 'usage') ctx.usage({ ...entry, tokens: r.tokens, parts: r.parts });
  }
}
// WorkBuddy projects/<workspace>/<session>.jsonl. Ignore traces, titles and tool results.
async function workbuddy(rows, ctx) {
  for await (const r of rows) {
    if (r.type !== 'message' || r.role !== 'user' || r.isMeta || r.isSidechain || r.agentId) continue;
    const sid = r.sessionId;
    if (typeof sid !== 'string' || !sid || typeof r.id !== 'string' || !r.id) {
      ctx.issue('invalid');
      continue;
    }
    if (sid === ctx.exclude) continue;
    if (Array.isArray(r.content) && r.content.some(c => c?.type === 'tool_result')) continue;
    const body = userText(r.content).replace(/<system-reminder\b[^>]*>[\s\S]*?<\/system-reminder>/gi,'').trim();
    const queries = [...body.matchAll(/<user_query>([\s\S]*?)<\/user_query>/gi)];
    const text = queries.length ? queries.map(m => m[1].trim()).join('\n') : body;
    if (!text || injected(text) || /<\/?(?:user_query|system-reminder)\b/i.test(text)) continue;
    ctx.user({ sid, key: hash(sid, r.id), at: timestamp(r.timestamp), text });
  }
}
module.exports = { workbuddy, codex, claude, normalized, userText, injected };
