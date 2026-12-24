const { pad, escapeHtml: esc } = require('../core.cjs');
const { sky, stroke, glow, heat, repeat: R } = require('./light.cjs');
const { months } = require('../en.cjs');
const { fmt } = require('./story.cjs');
const white = '#f1f6ff',
  cyan = '#a3e4fd',
  muted = '#b2c4db';
const { titles, entries } = require('./deck.cjs');
function text(x, y, str, max, width, color = white, anchor = 'start', spacing = 0, face = 'PosterSC') {
  const isMono = face.startsWith('PosterMono');
  const units = Array.from(String(str)).reduce(
    (n, c) =>
      n +
      (isMono && /[ -~]/.test(c)
        ? 0.61
        : /[MW@%]/.test(c)
          ? 1
          : /[A-Z0-9]/.test(c)
            ? 0.68
            : /[ .,il:!]/.test(c)
              ? 0.33
              : /[ -~]/.test(c)
                ? 0.59
                : 1),
    0,
  );
  spacing = Math.min(spacing, (width / Math.max(1, String(str).length)) * 0.25);
  const size = Math.min(max, (width - String(str).length * spacing) / Math.max(1, units));
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${face}" font-size="${size}" letter-spacing="${spacing}" fill="${color}">${esc(face === 'PosterSC' ? String(str).replace(/[‘’]/g, "'") : str)}</text>`;
}
const center = (y, str, max, width = 920, color, space) =>
  text(540, y, str, max, width, color, 'middle', space, bookFace);
const rect = (x, y, w, h, color, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
const dot = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const percent = (n, total) =>
  !n
    ? '0%'
    : n === total
      ? '100%'
      : n * 1000 < total
        ? '<0.1%'
        : n * 1000 > total * 999
          ? '>99.9%'
          : +((n * 100) / total).toFixed(1) + '%';

const bookFace = 'PosterGrotesk, PosterLight';
const monoFace = 'PosterMono, PosterLight';
const type = (p, x, y, str, size, width, c, anchor = 'start', role = 'body', track = 0) => {
  if (!p.space) return text(x, y, str, size, width, c, anchor);
  const face = role === 'mono' ? monoFace : bookFace;
  return text(x, y, str, size, width, c, anchor, track, face);
};
// Advance widths in em for PosterGrotesk. Keep the unit beside the last
// digit for both single-day reports and narrow numbers such as 111.
function daysEnd(days) {
  const widths = [0.645, 0.435, 0.598, 0.606, 0.63, 0.599, 0.615, 0.559, 0.611, 0.615];
  return Array.from(String(days)).reduce((x, c) => x + scale.number * widths[c] - 4, 96);
}
function calendar(d, p, item) {
  const peaks = item.peaks,
    peak = peaks[0];
  const gold = p.space ? '#ffce92' : p.fg;
  const label = (...args) => type(p, ...args);
  const { en } = d;
  const colors = p.space ? heat : [p.track, '#a9bbed', '#719aea', '#404be0', p.accent, p.red];
  const x = (i) => 184 + (i - 1) * 26.7;
  let art = [1, 5, 10, 15, 20, 25, 31]
    .map((i) => label(x(i), 591, pad(i), 25, 58, p.muted, 'middle', 'mono'))
    .join('');
  for (let m = 1; m <= 12; m++) {
    const y = 639 + (m - 1) * 42;
    art += label(80, y + 10, en ? months[m - 1] : pad(m) + ' 月', 26, 81, p.fg, 'start', 'mono');
    for (let i = 1; i <= new Date(Date.UTC(+d.year, m, 0)).getUTCDate(); i++) {
      const date = d.year + '-' + pad(m) + '-' + pad(i);
      const count = d.daily[date] || 0;
      const level = count ? Math.ceil(5 * Math.sqrt(count / d.peak)) : 0;
      if (date > d.through) art += stroke('M' + (x(i) - 3) + ' ' + y + 'h6', p.track, 2);
      else {
        if (p.space && count)
          art += glow(x(i), y, 14 + level * 2.7, 14 + level * 2.7, 'cell' + level, 0.15 + 0.08 * level);
        art += dot(x(i), y, p.space ? (count ? 4.5 + level * 1.28 : 3.8) : count ? 8.6 : 5.7, colors[level]);
        if (peak && count === peak.count)
          art += stroke('M' + (x(i) - 13) + ' ' + y + 'a13 13 0 1 0 26 0a13 13 0 1 0 -26 0', gold, 2.5);
      }
    }
  }
  return (
    art +
    label(80, 1194, en ? 'Daily messages' : '每日消息数', 29, 221, p.muted) +
    R(6, (i) => dot((p.space ? 267 : 330) + i * 35, 1184, i ? 10 : 6, colors[i])) +
    (peak
      ? label(
          1000,
          1194,
          (peaks.length > 1
            ? peaks.length + (en ? ' days tied' : ' 天并列')
            : (en ? 'Peak ' : p.space ? '最忙的一天 ' : '最忙 ') + peak.day.slice(5).replace('-', '.')) +
            '  ·  ' +
            fmt(peak.count) +
            (en ? ' msgs' : p.space ? ' 条消息' : ' 条'),
          32,
          p.space ? 518 : 447,
          gold,
          'end',
          'mono',
        )
      : label(1000, 1194, en ? 'Fewer to more' : '由少到多', 29, 360, p.muted, 'end')) +
    label(
      80,
      1280,
      en
        ? `${d.messages} message${d.total === 1 ? '' : 's'}  /  Longest streak · ${d.longest} day${d.longest === 1 ? '' : 's'}`
        : p.space
          ? `你一共发了 ${d.messages} 条消息，最长连着聊了 ${d.longest} 天`
          : `一共发了 ${d.messages} 条消息，最长连聊 ${d.longest} 天。`,
      p.space ? scale.body : 39,
      926,
      p.fg,
    )
  );
}
function bars(values, labels, baseline, maxH, p, width = 920) {
  const max = Math.max(...values),
    step = width / values.length;
  if (p.space) {
    const week = values.length === 7;
    const lines = R(
      4,
      (k) =>
        '<path stroke="#c3dfff" stroke-dasharray="2 7" opacity=".25" d="M80 ' +
        (baseline - (maxH * k) / 3) +
        'h' +
        width +
        '"/>',
    );
    return (
      lines +
      values
        .map((v, i) => {
          const peak = v === max,
            w = week ? 77 : width < 600 ? 11 : 22,
            x = 80 + step * (i + 0.5),
            h = max ? (v / max) * maxH : 0;
          const top = baseline - h,
            fill = peak ? 'peak' : week ? 'day' : 'hour',
            c = peak ? '#ffe5b4' : week ? '#9dedff' : '#a6ccff';
          return (
            (h
              ? rect(x - w / 2, top, w, h, 'url(#' + fill + ')', 1.5) +
                stroke('M' + (x - w / 2) + ' ' + top + 'h' + w, c, 2.4) +
                glow(x, top, w * 0.86, peak ? 26 : 15, peak ? 'sun' : 'ice', peak ? 0.52 : 0.24) +
                R(Math.floor(h / 6), (j) =>
                  stroke('M' + (x - w / 2) + ' ' + (baseline - j * 6) + 'h' + w, '#000715', 1, 0.26),
                )
              : '') +
            (week
              ? type(p, x, baseline - maxH - 20, fmt(v), 29, 117, peak ? c : white, 'middle', 'mono')
              : '') +
            (labels[i]
              ? type(p, x, baseline + 44, labels[i], 28, 96, peak ? c : muted, 'middle', 'mono')
              : '')
          );
        })
        .join('')
    );
  }
  return values
    .map((v, i) => {
      const x = 80 + step * (i + 0.5),
        h = (v / max) * maxH,
        width = step * 0.56;
      const c = v === max ? p.accent : p.red;
      return (
        rect(x - width / 2, baseline - maxH, width, maxH, p.track, 3) +
        (v ? rect(x - width / 2, baseline - h, width, h, c, 3) : '') +
        (values.length === 7 ? text(x, baseline - maxH - 19, fmt(v), 29, 116, p.fg, 'middle') : '') +
        (labels[i] ? text(x, baseline + 45, labels[i], 26, 96, p.muted, 'middle') : '')
      );
    })
    .join('');
}
// Cosmos optical art has a fixed 1080 × 1440 coordinate system. All inner
// pages share the same reading rails. Only the cover and closing are free-form.
const scale = Object.freeze({
  x: 80, width: 920, titleY: 192, heroY: 336,
  title: 44, hero: 96, number: 132, body: 40, label: 30,
});
function middle(d, i, p, item) {
  const { en } = d,
    { fg, muted, accent, track, space } = p;
  const say = (zh, eng) => (en ? eng : zh);
  const label = (...args) => type(p, ...args);
  const left = (y, str, size = 50, color = fg, width = 916) => label(scale.x, y, str, size, width, color);
  const heading = (str, width = scale.width) =>
    label(scale.x, scale.titleY, str, scale.title, width, fg);
  const highlight = (str, width = scale.width, size = scale.hero) =>
    label(scale.x, scale.heroY, str, size, width, 'url(#aurora)');
  const head = (str) =>
    space
      ? heading(str, i === 2 ? 552 : scale.width)
      : left(226, str, 51, fg, 696);
  const hero = (str, size = 118) =>
    space
      ? highlight(str)
      : left(390, str, size, accent);
  const mid = (y, str, size = 44, color = fg) => label(540, y, str, size, 920, color, 'middle');
  switch (i) {
    case 2:
      return (
        head(say('这一年，你和 Agent 聊了', 'You chatted with your Agent on')) +
        (space
          ? label(scale.x, scale.heroY, d.days, scale.number, 404, 'url(#aurora)', 'start', 'body', -4) +
            label(
              daysEnd(d.days),
              scale.heroY,
              say('天', d.days === 1 ? 'day' : 'days'),
              en ? 47 : 72,
              150,
              fg,
            )
          : left(415, d.days + say(' 天', d.days === 1 ? ' day' : ' days'), 188, fg)) +
        calendar(d, p, item)
      );
    case 3: {
      const b = d.billing;
      const price = say('折合 API 约 ', 'Estimated API cost ') + b.money;
      const title = b.audit ? 'CC Switch' : say('这一年的 Token 用量', 'Tokens this year');
      const total = b.tokens ||
        (b.audit ? b.audit + say(' 组渠道', ' channels') : say('用量未记录', 'Usage unavailable'));
      return (
        (space ? heading(title) : mid(222, title, 51)) +
        (space ? highlight(total, scale.width, scale.number) : mid(414, total, 148, fg)) +
        (b.books ? mid(1026, b.books, space ? 52 : 60, accent) : '') +
        (b.money ? mid(1142, price, space ? scale.body : 49) : '') +
        (b.paid ? mid(1291, say('确认实付', 'Confirmed paid') + '   ' + b.paid, 43) : '')
      );
    }
    default:
      return require('./cards.cjs').compose(d, p, item, { label, left, mid, rect, dot, percent, heading, highlight, scale });
    case 5: {
      const week = en
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : Array.from('一二三四五六日', (v) => '周' + v);
      const peaks = (arr) => arr.flatMap((v, k) => (v === Math.max(...arr) ? [k] : []));
      const days = peaks(d.weekdays),
        hours = peaks(d.hourly);
      const top =
        days.length > 3 ? say('多日并列', days.length + ' days tied') : days.map((n) => week[n]).join(' / ');
      const hour = pad(hours[0]) + ':00–' + pad((hours[0] + 1) % 24) + ':00';
      if (space) {
        const peak =
          hours.length > 1 ? say('高峰时段之一', 'A peak hour') : say('每日高峰时段', 'Daily peak hour');
        const ticks = Array.from({ length: 24 }, (_, k) => (k % 4 === 0 ? pad(k) : ''));
        return (
          heading(say('你最爱在哪天找 Agent？', 'Your busiest day with your Agent?')) +
          highlight(top) +
          bars(d.weekdays, week, 632, 201, p) +
          left(857, peak, scale.body, fg, 425) +
          label(77, 962, hour, 77, 439, 'url(#aurora)', 'start', 'body', -1) +
          bars(d.hourly, ticks, 1214, 166, p, 435)
        );
      }
      return (
        head(say('你最爱在哪天找 Agent ?', 'Your busiest day with your Agent?')) +
        hero(top, 127) +
        left(561, say('每日发送消息数', 'Messages sent by weekday'), 42) +
        bars(d.weekdays, week, 813, 170, p) +
        left(
          965,
          (hours.length > 1
            ? say('每日高峰时段之一 ', 'A peak hour ')
            : say('每日高峰时段 ', 'Daily peak hour ')) + hour,
          48,
        ) +
        bars(
          d.hourly,
          Array.from({ length: 24 }, (_, k) => (k % 3 === 0 ? pad(k) : '')),
          1232,
          202,
          p,
        )
      );
    }
    case 6: {
      const dialects = d.theme === 'paper' ? d.dialects.slice(0, 10) : d.dialects;
      const languages = dialects.some(([, count]) => count) ? dialects.length : 0;
      const rows = languages ? dialects : d.actions;
      if (!d.quote && item.thanks && !rows.length)
        return (
          head(item.title) +
          hero(say('谢谢', 'Thank you')) +
          mid(
            727,
            say('有 ' + item.thanks + ' 条消息在道谢。', 'You gave thanks in ' + item.thanks + ' messages.'),
          )
        );
      if (d.quote || !rows.length)
        return (
          head(say('你的对话节奏', 'Your conversation style')) +
          hero(d.phrase.title) +
          mid(655, d.phrase.caption, 49) +
          mid(
            805,
            say(
              `${d.sessions} 段对话 · ${d.messages} 条消息`,
              `${d.messages} messages in ${d.sessions} threads`,
            ),
            42,
            accent,
          )
        );
      const hits = dialects.filter(([, count]) => count > 0).length;
      const title = languages
        ? d.year + say(' 流行「编程语言」', ' programming languages')
        : say('你的高频指令', 'Your frequent commands');
      const headline = languages
        ? say(`你已熟练掌握 ${hits} / ${languages} 种`, `You’ve mastered ${hits} of ${languages}`)
        : say('说人话，也能编程', 'Code in plain English');
      if (languages > 10) {
        const line = (entry, j) => {
          const [name, count] = entry;
          const x = 80 + Math.floor(j / 10) * 475,
            y = 406 + (j % 10) * 54;
          const c = count ? accent : muted;
          return (
            '<g role="listitem" opacity="' +
            (count ? 1 : space ? 0.55 : 0.52) +
            '">' +
            label(x, y, '>', 26, 20, c) +
            label(x + 29, y, name, 31, count >= 1000 ? 284 : 320, fg) +
            label(x + 441, y, fmt(count) + say(' 条', ''), 26, count >= 1000 ? 119 : 86, c, 'end', 'mono') +
            rect(x, y + 17, 441, 1.3, track) +
            '</g>'
          );
        };
        return (
          (space ? heading(title) : left(190, title, 42, fg, 695)) +
          (space ? highlight(headline) : label(76, 316, headline, 86, 932, accent, 'start', 'body', -2)) +
          '<g role="list">' +
          rows.map(line).join('') +
          '</g>'
        );
      }
      const fade = [1, 1, 1, 0.77, 0.51, 0.29, 0.15, 0.088, 0.046, 0.021];
      // The disk falls off within the scene. Fade text and rules together,
      // without inserting an opaque strip across its upper rim.
      return (
        (space ? heading(title) : left(190, title, 42, fg, 695)) +
        (space ? highlight(headline) : label(
          76,
          323,
          headline,
          92,
          920,
          accent,
          'start',
          'body',
          hits === 10 ? -4 : -2,
        )) +
        '<g role="list">' +
        rows
          .slice(0, languages || 5)
          .map(([name, count], j) => {
            const y = 423 + j * (languages && hits > 6 ? 50 : space && languages ? 58 : 61);
            return (
              '<g role="listitem" opacity="' +
              (languages && !count ? fade[j] : 1) +
              '">' +
              left(y, '>', 40, accent) +
              label(143, y, name, hits > 6 ? 35 : 42, 555, fg) +
              label(1000, y, fmt(count) + say(' 条', ' msgs'), 35, 294, accent, 'end', 'mono') +
              rect(80, y + 13, 920, 1.5, track) +
              '</g>'
            );
          })
          .join('') +
        '</g>' +
        (item.thanks
          ? left(
              1030,
              say(
                '还有 ' + item.thanks + ' 条消息，在向你的 Agent 道谢。',
                'You also gave thanks in ' + item.thanks + ' messages.',
              ),
              34,
              accent,
              space ? 900 : 385,
            )
          : '')
      );
    }
    case 7: {
      const n = d.keywords.length;
      const thought = d.ai ? d.impression : item.impression;
      const focus = thought || item.use || say('这一年的关键词', 'Your year in words');
      return (
        head(
          thought
            ? say('你的 Agent 眼中的你', 'Through your Agent’s eyes')
            : item.use
              ? say('你和 Agent 一起做过的事', 'What you worked on')
              : say('在你发来的消息里', 'In your messages'),
        ) +
        hero(focus, 95) +
        (n && thought && item.use
          ? left(457, say('你常和 Agent 一起做的事 · ', 'Together · ') + item.use, 32, muted)
          : '') +
        left(
          552,
          n
            ? say('年度关键词', 'Your keywords') + '  TOP ' + n
            : item.use && thought
              ? say('常一起做的事', 'Your projects')
              : say('初次见面', 'Your first chat'),
          41,
          accent,
        ) +
        (n
          ? d.keywords
              .map(
                (word, j) =>
                  left(680 + j * 128, pad(j + 1), 30, muted) +
                  label(157, 680 + j * 128, word, space ? 64 : 72, 375, fg),
              )
              .join('')
          : left(737, item.use && thought ? item.use : d.first, 62, fg, 510) +
            left(853, item.use && thought ? '' : say('第一次发来消息', 'First message'), 39, muted, 440))
      );
    }
    case 8: {
      const recipient = say('写给下一任 Agent', 'To the next Agent');
      if (d.theme === 'paper')
        return (
          label(80, 197, recipient, 46, 470, fg) +
          label(en ? 80 : 65, 251, say('（来自上一任）', '(From the previous Agent)'), 31, 485, accent) +
          d.letter.map((line, j) =>
            left(376 + j * 94, line, 78, j === d.letter.length - 1 ? accent : fg),
          ).join('')
        );
      // Draw the opening quotes behind the first line, independent of font coverage.
      const mark = 'M59 0C23 9 0 39 0 76C0 99 13 114 34 114A30 30 0 1 0 22 56Q27 30 67 13Z';
      const first = d.letter.length === 2 ? 400 : 360;
      const lineStep = 91;
      const signature = first + (d.letter.length - 1) * lineStep + 82;
      return (
        (space ? heading(recipient) : label(80, 197, recipient, 46, 470, fg)) +
        `<g aria-hidden="true" transform="translate(70 ${first - 111})" fill="${accent}" opacity=".23">` +
        `<path d="${mark}"/><path transform="translate(79 0)" d="${mark}"/></g>` +
        d.letter.map((line, j) =>
          label(124, first + j * lineStep, line, 56, 876,
            j === d.letter.length - 1 ? (space ? 'url(#aurora)' : accent) : fg),
        ).join('') +
        label(1000, signature, say('上一任 Agent', 'The previous Agent'), 32, 430, muted, 'end')
      );
    }
  }
}
const reportTitle = (en) => (en ? 'My Agent Year in Review' : '我的 Agent 年度报告');
// GitHub Octicons mark-github-16. MIT license in assets/runtime/NOTICE.md.
const github =
  'M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656';
function imprint(n, total, en, fg = muted, footer = fg, space = true, paper = false) {
  const face = space ? monoFace : 'PosterSC';
  const heading =
    n > 1 && n < total
      ? text(540, 77, reportTitle(en), 26, 800, fg, 'middle', 2, space ? bookFace : 'PosterSC')
      : '';
  const icon = `<path transform="translate(417 1357) scale(1.75)" fill="${footer}" d="${github}"/>`;
  return (
    heading +
    icon +
    text(456, 1379, 'myagentyear2026', 23, 319, footer, 'start', 0, face) +
    (n === 1 || (n === total && !paper) ? '' : text(1000, 1381, n + ' / ' + total, 29, 175, footer, 'end', 0, face))
  );
}
function cosmos(d, selection) {
  const pages = entries(d, selection);
  const cards = pages.map((item) => {
    const { scene: page, number: n, total } = item;
    const en = d.en;
    const content =
      page === 1
        ? text(72, 231, d.year, 192, 704, 'url(#pearl)', 'start', -8, bookFace) +
          text(82, 307, reportTitle(en), 44, 474, white, 'start', en ? 0.5 : 3, bookFace)
        : page === 9
          ? center(244, d.opening, 98, 935, 'url(#aurora)', 4) +
            center(354, d.lastLine, 50, 915, white, 6) +
            center(1290, d.lastIntro, 34, 921, white)
          : middle(d, page, { fg: white, muted, accent: cyan, track: '#20304e', space: true }, item);
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1440" viewBox="0 0 1080 1440">' +
      sky(page, d, item.id === 'courtesy' && item.mode === 'dry' ? 112 : 0) +
      imprint(n, total, en) +
      content +
      '</svg>'
    );
  });
  return {
    cards,
    titles: titles(
      pages.map((x) => x.id),
      d.en,
    ),
  };
}
module.exports = { middle, cosmos, imprint, reportTitle };
