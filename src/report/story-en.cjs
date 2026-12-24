const { md } = require('../en.cjs');
const fmt = (n) => n.toLocaleString('en-US');
function scenes(s) {
  if (!s.users) return [];
  const r = s.rhythm,
    rows = [];
  function add(title, caption, score = 0) {
    rows.push({ title, caption, score, topic: 'Your rhythm' });
  }
  if (r.midnight)
    add(
      'Past midnight',
      `You crossed midnight in the same thread ${r.midnight} times.`,
      (r.midnight / s.days) * 5,
    );
  if (r.mostDays >= 3)
    add(
      'To be continued',
      `One thread kept you coming back on ${r.mostDays} different days.`,
      r.mostDays / s.days,
    );
  if (r.widest.sessions >= 2)
    add(
      'Many tabs',
      `${fmt(r.widest.count)} messages across ${r.widest.sessions} threads on ${md(r.widest.day)}.`,
      r.widest.sessions / 12,
    );
  const lengths = s.yearbook.typing?.n || 0;
  if (r.short >= 3 && r.short * 3 >= lengths)
    add('In a word', `${fmt(r.short)} messages had five characters or fewer.`, r.short / lengths);
  if (r.late * 4 >= s.users)
    add('Night owl', `${fmt(r.late)} messages between 11 pm and 5 am.`, r.late / s.users);
  if (r.oneShot >= 3 && r.oneShot * 2 >= s.sessions)
    add('One and done', `You sent just one message in ${fmt(r.oneShot)} threads.`, r.oneShot / s.sessions);
  add('Peak day', `You sent ${fmt(r.busiest.count)} messages on ${md(r.busiest.day)}.`);
  return rows.sort((a, b) => b.score - a.score);
}
module.exports = { scenes };
