// Only insert a one-time, plain-text reading into the consenting private page.
const fs = require('node:fs');
const path = require('node:path');
const { check, escapeHtml } = require('./core.cjs');
function attach(report, ticket, note) {
  check(path.basename(report) === 'index.html' && path.basename(path.dirname(report)) === 'private' &&
    /^[a-f0-9]{32}$/.test(ticket) && fs.lstatSync(report).isFile(), '无效的目标或凭证。');
  const marker = '<!--annual-reading-' + ticket + '-->';
  const html = fs.readFileSync(report, 'utf8');
  check(html.includes(marker), '本页未授权、凭证不匹配或已完成。');
  const en = html.includes('<html lang="en">');
  function field(key, max) {
    if(en) max *= 3;
    const value = note?.[key];
    check(typeof value === 'string' && value.trim() && value.length <= max &&
      !/[<>\x00-\x1f]|https?:\/\/|@|\d{7,}/i.test(value), '请使用简短的纯文本。');
    return escapeHtml(value.trim());
  }
  const card = en ? `<section class="reading"><small>AI reflection · Private</small>
    <h2>${field('title',24)}</h2><p>${field('reading',260)}</p>
    ${note.trajectory ? '<b>How your focus shifted</b><p>'+field('trajectory',260)+'</p>' : ''}
    ${note.signature ? '<b>Your way of working</b><p>'+field('signature',220)+'</p>' : ''}
    <b>Try this next</b><p>${field('suggestion',120)}</p>
    <small>Based on the material you approved. Interpretations may be wrong.</small></section>` : `<section class="reading"><small>${note.trajectory || note.signature ? 'AI 年度深度解读' : 'AI 年度短评'} · 仅你可见</small>
    <h2>${field('title', 24)}</h2><p>${field('reading', 260)}</p>
    ${note.trajectory ? '<b>这一年，关注点怎么变了</b><p>'+field('trajectory',260)+'</p>' : ''}
    ${note.signature ? '<b>你和 Agent 的默契</b><p>'+field('signature',220)+'</p>' : ''}
    <b>下次试试</b><p>${field('suggestion', 120)}</p>
    <small>根据你授权的脱敏统计创作，可能有误读。</small></section>`;
  const staging = report + '.' + ticket + '.tmp';
  fs.writeFileSync(staging, html.replace(marker, () => card), { mode: 0o600, flag: 'wx' });
  fs.renameSync(staging, report);
  return { status: 'attached' };
}
if (require.main === module) {
  try {
    const note = JSON.parse(fs.readFileSync(0, 'utf8'));
    console.log(JSON.stringify(attach(process.argv[2], process.argv[3], note)));
  } catch {
    console.log(JSON.stringify({ status:'error', message:'Check the report, ticket and note format. 请检查私版目标、一次性凭证与短评格式。' }));
    process.exitCode = 1;
  }
}
module.exports = { attach };
