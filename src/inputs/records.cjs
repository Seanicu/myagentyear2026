const { separate } = require('../usage.cjs');
const { timestamp, hash, countTokens } = require('../core.cjs');
const { userText, injected } = require('./logs.cjs');
function opencode(entries, ctx) {
  const users = new Map();
  for (const item of entries) {
    const r = item.info || item;
    const key = r.id,
      sid = r.sessionID;
    if (!key || !sid || sid === ctx.exclude) continue;
    const at = timestamp(r.time?.created);
    if (r.role === 'user') {
      const text = userText(item.parts);
      if (!text.trim() || injected(text)) continue;
      const entry = { key, sid, at, text };
      users.set(key, ctx.user(entry));
    } else if (r.role === 'assistant' && !r.summary) {
      const parent = users.get(r.parentID);
      ctx.attach(parent, r.modelID);
      if (Array.isArray(item.parts))
        for (const p of item.parts)
          if (p?.type === 'tool') ctx.tool({ sid, at, key: p.callID, name: p.tool });
      if (!r.tokens) continue;
      const u = r.tokens;
      // Older exports may not specify whether reasoning is part of output.
      const tokens = u.total ?? countTokens(u.input, u.output, u.cache?.read, u.cache?.write);
      if (u.total == null && u.reasoning > 0) ctx.issue('partial');
      ctx.usage({
        key,
        sid,
        at,
        model: r.modelID,
        tokens,
        parts:
          u.reasoning && u.total == null
            ? undefined
            : separate(tokens, u.input, u.output, u.cache?.read, u.cache?.write),
      });
    }
  }
}
function opencodeJSON(data, ctx) {
  if (data.info?.parentID) {
    ctx.issue('excluded');
    return;
  }
  if (!Array.isArray(data.messages)) {
    ctx.issue('unsupported');
    return;
  }
  opencode(data.messages, ctx);
}
function gemini(data, ctx) {
  if (!Array.isArray(data.messages) || !data.sessionId) {
    ctx.issue('unsupported');
    return;
  }
  let pending;
  for (const r of data.messages) {
    const at = timestamp(r.timestamp),
      sid = data.sessionId,
      key = r.id;
    if (r.type === 'user') {
      const text =
        typeof r.content === 'string'
          ? r.content
          : Array.isArray(r.content)
            ? r.content.map((v) => (typeof v.text === 'string' ? v.text : '')).join('\n')
            : '';
      if (text && !injected(text)) {
        pending = ctx.user({ sid, at, key, text });
      }
    } else if (r.type === 'gemini') {
      ctx.attach(pending, r.model);
      if (Array.isArray(r.toolCalls))
        for (const p of r.toolCalls) if (p) ctx.tool({ sid, at, key: p.id, name: p.name });
      if (r.tokens?.total != null) {
        const { total, input, output, thoughts = 0, cached } = r.tokens;
        ctx.usage({
          sid,
          at,
          key,
          tokens: total,
          model: r.model,
          parts: { input, output: output + thoughts, cached },
        });
      }
    }
  }
}
function copilot(data, ctx) {
  if (!Array.isArray(data.requests)) {
    ctx.issue('unsupported');
    return;
  }
  const sid = data.sessionId || hash('vscode', data.creationDate, data.requests[0]?.requestId);
  for (const r of data.requests) {
    const at = timestamp(r.timestamp);
    const text = typeof r.message === 'string' ? r.message : r.message?.text;
    if (typeof text !== 'string' || injected(text)) continue;
    ctx.user({ sid, at, key: r.requestId || hash(sid, at, text), text });
  }
}
function database(file, ctx) {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(file, { readOnly: true, allowExtension: false });
  try {
    db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF; BEGIN');
    if (ctx.source === 'cc-switch') {
      // Reconciliation only. Proxied requests and imported sessions may overlap.
      const columns = new Set(
        db
          .prepare('PRAGMA table_info(proxy_request_logs)')
          .all()
          .map((c) => c.name),
      );
      const source = columns.has('data_source') ? 'data_source' : "'unknown'";
      const cost = columns.has('total_cost_usd') ? 'total_cost_usd' : 'NULL';
      const q = db.prepare(
        `SELECT request_id,created_at,input_tokens,output_tokens,app_type,${source} channel,${cost} cost FROM proxy_request_logs WHERE status_code BETWEEN 200 AND 299`,
      );
      for (const r of q.iterate()) {
        ctx.audit({
          key: r.request_id,
          at: timestamp(r.created_at),
          input: r.input_tokens,
          output: r.output_tokens,
          app: r.app_type,
          channel: r.channel,
          cost: r.cost,
        });
      }
    } else {
      // No credentials, project metadata or tool output columns are read.
      const q = db.prepare(
        'SELECT m.id,m.session_id,m.time_created,m.data FROM message m JOIN session s ON m.session_id=s.id WHERE s.parent_id IS NULL ORDER BY m.time_created,m.id',
      );
      const parts = db.prepare(
        "SELECT data FROM part WHERE message_id=? AND json_valid(data) AND json_extract(data,'$.type')='text' ORDER BY id",
      );
      const tools = db.prepare(
        "SELECT 'tool' AS type,json_extract(data,'$.callID') AS callID,json_extract(data,'$.tool') AS tool FROM part WHERE message_id=? AND json_valid(data) AND json_extract(data,'$.type')='tool'",
      );
      function* items() {
        for (const r of q.iterate()) {
          try {
            const m = JSON.parse(r.data);
            yield {
              info: { ...m, id: r.id, sessionID: r.session_id, time: { created: r.time_created } },
              parts:
                m.role === 'user'
                  ? parts.all(r.id).map((p) => JSON.parse(p.data))
                  : m.role === 'assistant'
                    ? tools.all(r.id)
                    : [],
            };
          } catch {
            ctx.issue('invalid');
          }
        }
      }
      opencode(items(), ctx);
    }
  } finally {
    db.close();
  }
}
module.exports = { database, opencodeJSON, gemini, copilot };
