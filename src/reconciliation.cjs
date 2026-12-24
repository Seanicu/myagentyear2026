const { wordsOf } = require('./vocabulary.cjs');
const { clients } = require('./core.cjs');

// Preserve file boundaries even for repeated files and previously merged packs.
// Attribute a shared event/session once, in local-first, then command-line order.
function reconcile(groups, data, inside) {
  const key = e => [e.source,e.kind,e.id].join('/');
  const accepted = new Map(data.events.map(e => [key(e),e]));
  const seen = new Set(), sessions = new Set(), rejected = new Set();
  const inputs = groups.map(({ input, segments }) => {
    const row = { input, sources: [...new Set(segments.flatMap(s => Object.keys(s.stats)))],
      sessions:0, users:0, tokens:0, usage:0, duplicates:0, excluded:0 };
    for (const segment of segments) for (const raw of segment.events) {
      const id = key(raw), event = accepted.get(id);
      if (!inside(event || raw)) continue;
      if (!event) {
        rejected.add(id);
        row.excluded++;
        continue;
      }
      if (seen.has(id)) {
        row.duplicates++;
        continue;
      }
      seen.add(id);
      if (event.kind === 'usage') {
        row.tokens += event.tokens;
        row.usage++;
      }
      if (event.kind !== 'user') continue;
      row.users++;
      if (!sessions.has(event.session)) row.sessions++;
      sessions.add(event.session);
    }
    return row;
  });
  const users = data.events.filter(e => e.kind === 'user' && inside(e));
  return { inputs, duplicates:inputs.reduce((n,r)=>n+r.duplicates,0), conflicts:rejected.size,
    users:users.length, labeled:users.filter(e=>e.analyzed).length,
    segmented:users.filter(e=>wordsOf(e)).length };
}

function panel(a, en = false) {
  if (!a) return '';
  const lines = a.inputs.map(r => {
    const name = r.input ? (en ? 'Pack ' : '包 ') + r.input : (en ? 'Local' : '本机');
    const sources = r.sources.map(k => en ? require('./en.cjs').client(k) : clients[k]).join(' / ');
    const tokens = r.usage ? r.tokens : '—';
    return en
      ? `<p><b>${name} · ${sources}</b><br>${r.sessions} new threads · ${r.users} messages · ${tokens} tokens · ${r.duplicates} repeats · ${r.excluded} conflicting entries</p>`
      : `<p><b>${name} · ${sources}</b><br>新增 ${r.sessions} 段对话 · ${r.users} 条发言 · ${tokens} Token · 重复 ${r.duplicates} 条 · 冲突排除 ${r.excluded} 条</p>`;
  });
  const note = en
    ? `Local first, then import order. Shared events count once. Excluded ${a.conflicts} conflicting groups. Labels cover ${a.labeled}/${a.users} messages and term statistics cover ${a.segmented}/${a.users}. A dash means no contributed usage records.`
    : `本机优先，再按导入顺序计入新增记录。共排除 ${a.conflicts} 组冲突。语言标签覆盖 ${a.labeled}/${a.users} 条发言，分词覆盖 ${a.segmented}/${a.users} 条。— 表示没有新增用量记录。`;
  return '<h3>' + (en ? 'Merge check' : '合并核对') + '</h3>' + lines.join('') + '<small>' + note + '</small>';
}
module.exports = { reconcile, panel };
