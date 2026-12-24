// Codex sometimes serializes client context as user messages. Peel only known
// envelopes. Do this before measuring length, extracting quotes or masking.
const context =
  /^\s*(?:# Context from my IDE setup:|# Files mentioned by the user:|#{1,2} Referenced chats with Codex:|# Response annotations:|# (?:Browser|Diff) comments:|<in-app-browser-context\b)/i;
const request = /^#{1,3} My request(?: for Codex)?:[ \t]*\r?$/im;
const machine =
  /^\s*<(external_codex_apps_open_page|external_codex_apps_selected_page_part_[\w-]+|external_browser_tabs|heartbeat|skill|image)>[\s\S]*?<\/\1>\s*$/i;
function messageBody(raw) {
  raw = raw.replace(
    /^\s*(?:<image\b[^>]*>[\s\S]*?<\/image>|<external_codex_apps_writing_block_edits>[\s\S]*?<\/external_codex_apps_writing_block_edits>)\s*/i,
    '',
  );
  if (
    machine.test(raw) ||
    /^\s*<recommended_plugins>[\s\S]*?<\/recommended_plugins>\s*<environment_context>[\s\S]*<\/environment_context>\s*$/i.test(
      raw,
    )
  )
    return '';
  const reply = raw.match(
    /^\s*<send_user_message_question_reply>([\s\S]*?)<\/send_user_message_question_reply>\s*$/i,
  );
  if (reply) {
    try {
      const rows = JSON.parse(reply[1]);
      return Array.isArray(rows)
        ? rows.flatMap((r) => (typeof r?.answer === 'string' ? [r.answer.trim()] : [])).join('\n')
        : '';
    } catch {
      return '';
    }
  }
  if (/^\s*<realtime_delegation>/.test(raw)) return raw.match(/<input>([\s\S]*?)<\/input>/)?.[1].trim() || '';
  if (!context.test(raw)) return raw;
  const marker = request.exec(raw);
  if (!marker) return raw;
  const preamble = raw.slice(0, marker.index);
  const body = raw.slice(marker.index + marker[0].length).trim();
  if (!/^\s*# (?:Browser|Diff) comments:/i.test(raw)) return body;
  const comments = [];
  for (const part of preamble.split(/^## [^\n]*$/gm).slice(1)) {
    const comment = part.match(/^Comment:[ \t]*\r?\n([\s\S]*?)(?=\r?\n[ \t]*\r?\n|(?![\s\S]))/im);
    if (comment?.[1].trim()) comments.push(comment[1].trim());
  }
  const typed = body
    .split(/\r?\n/)
    .filter(
      (line) => !/^The .{1,32} image is .{0,100}from the browser page for Comment \d+/i.test(line.trim()),
    )
    .join('\n')
    .trim();
  if (typed && !comments.includes(typed)) comments.push(typed);
  return comments.join('\n');
}
module.exports = { messageBody };
