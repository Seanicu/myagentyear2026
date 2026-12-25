const { translator } = require('./presets.cjs');
const { pad, escapeHtml: esc } = require('../core.cjs');
const { sky, lightColumn, stroke, glow, heat, repeat: R } = require('./light.cjs');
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
  const copy = translator(d);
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
    if (p.space) art += `<g data-part="month-${pad(m)}">`;
    const y = 639 + (m - 1) * (p.space ? 46 : 42);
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
    if (p.space) art += '</g>';
  }
  return (
    (p.space ? '<g data-part="calendar">' + art + '</g>' : art) +
    label(80, p.space ? 1242 : 1194, copy('days.dailyMessages'), 29, 221, p.muted) +
    R(6, (i) => dot((p.space ? 267 : 330) + i * 35, p.space ? 1232 : 1184, i ? 10 : 6, colors[i])) +
    (peak
      ? label(
          1000,
          p.space ? 1242 : 1194,
          (peaks.length > 1
            ? peaks.length + copy('days.daysTied')
            : (copy(p.space ? 'days.peak' : 'days.mintPeak')) + peak.day.slice(5).replace('-', '.')) +
            '  ·  ' +
            fmt(peak.count) +
            (copy(p.space ? 'days.msgs' : 'days.mintMsgs')),
          32,
          p.space ? 518 : 447,
          gold,
          'end',
          'mono',
        )
      : label(1000, p.space ? 1242 : 1194, copy('days.fewerToMore'), 29, 360, p.muted, 'end')) +
    label(
      80,
      p.space ? 1360 : 1280,
      copy(p.space ? 'days.cosmosTotal' : 'days.mintSummary', {
        messages: d.messages, longest: d.longest,
        plural: d.total === 1 ? '' : 's', days: d.longest === 1 ? '' : 's',
      }),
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
            x = 80 + step * (i + 0.5),
            h = max ? (v / max) * maxH : 0;
          return (
            lightColumn(x, baseline, 77, h, i, peak) +
            type(p, x, baseline - maxH - 20, fmt(v), 29, 117, peak ? '#ffe5b4' : white, 'middle', 'mono') +
            (labels[i]
              ? type(p, x, baseline + 44, labels[i], 28, 96, peak ? '#ffe5b4' : muted, 'middle', 'mono')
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
// Keep inner artwork and its animation pivots in local 1080 × 1440 coordinates.
// Center that stage in 1680px. The imprint and cover use full page coordinates.
const scale = Object.freeze({
  x: 80, width: 920, titleY: 108, heroY: 276,
  title: 44, hero: 96, number: 132, body: 40, label: 30,
});
const part = (id, svg) => svg.replace('>', ' data-part="' + id + '">');
function middle(d, i, p, item) {
  const { en } = d,
    { fg, muted, accent, track, space } = p;
  const tCopy = translator(d);
  const label = (...args) => type(p, ...args);
  const left = (y, str, size = 50, color = fg, width = 916) => label(scale.x, y, str, size, width, color);
  const heading = (str, width = scale.width) =>
    part('headline', label(scale.x, scale.titleY, str, scale.title, width, fg));
  const highlight = (str, width = scale.width, size = scale.hero) =>
    part('hero', label(scale.x, scale.heroY, str, size, width, 'url(#aurora)'));
  const head = (str) =>
    space
      ? heading(str, i === 2 ? 552 : scale.width)
      : left(226, str, 51, fg, 696);
  const hero = (str, size = 118) =>
    space
      ? highlight(str)
      : left(390, str, size, accent);
  const mid = (y, str, size = 44, color = fg) => label(540, y, str, size, 920, color, 'middle');
  const remark = (str, first = false) => part(first ? 'remark-lead' : 'remark', mid(first ? 1318 : 1388, str, 38, fg));
  switch (i) {
    case 2:
      return (
        head(tCopy('days.youChattedWithYourAgent')) +
        (space
          ? part('hero-number', label(scale.x, scale.heroY, d.days, scale.number, 404, 'url(#aurora)', 'start', 'body', -4)) +
            part('hero-unit', label(
              daysEnd(d.days),
              scale.heroY,
              tCopy('days.unit', { plural: d.days === 1 ? '' : 's' }),
              en ? 47 : 72,
              150,
              fg,
            ))
          : left(415, d.days + ' ' + tCopy('days.unit', { plural: d.days === 1 ? '' : 's' }), 188, fg)) +
        calendar(d, p, item)
      );
    case 3: {
      const b = d.billing;
      const price = tCopy(space ? 'usage.cosmosAPICost' : 'usage.estimatedAPICost') + b.money;
      const title = b.audit ? 'CC Switch' : tCopy('usage.tokensThisYear');
      const total = b.tokens ||
        (b.audit ? b.audit + tCopy('usage.channels') : tCopy('usage.usageUnavailable'));
      return (
        (space ? heading(title) : mid(222, title, 51)) +
        (space ? highlight(total, scale.width, scale.number) : mid(414, total, 148, fg)) +
        (space && b.money ? left(358, price, scale.body, muted) : '') +
        (b.books ? mid(space ? 1076 : 1026, b.books, space ? 52 : 60, accent) : '') +
        (space && b.books ? remark(tCopy('usage.cosmosGenius')) : '') +
        (!space && b.money ? mid(1142, price, 49) : '') +
        (b.paid ? mid(space ? 1142 : 1291, tCopy('usage.confirmedPaid') + '   ' + b.paid, 43) : '')
      );
    }
    default:
      return require('./cards.cjs').compose(d, p, item, { label, left, mid, remark, rect, dot, percent, heading, highlight, scale });
    case 5: {
      const week = en
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : Array.from('一二三四五六日', (v) => '周' + v);
      const peaks = (arr) => arr.flatMap((v, k) => (v === Math.max(...arr) ? [k] : []));
      const days = peaks(d.weekdays),
        hours = peaks(d.hourly);
      const top =
        days.length > 3 ? tCopy('rhythm.daysTied', { length: days.length }) : days.map((n) => week[n]).join(' / ');
      const hour = pad(hours[0]) + ':00–' + pad((hours[0] + 1) % 24) + ':00';
      if (space) {
        const minimum = Math.min(...d.weekdays);
        const quiet = week.filter((_, i) => d.weekdays[i] === minimum);
        const day = quiet.length === 7 ? (en ? 'Every day' : '每天') : quiet.join(en ? ', ' : '、');
        const peak = tCopy(hours.length > 1 ? 'rhythm.tiedBusiest' : 'rhythm.busiest');
        return (
          part('hour-title', left(scale.titleY, tCopy('rhythm.hourlyStats'), 42, fg, 375)) +
          part('peak-hour', label(540, 489, hour, 76, 475, 'url(#aurora)', 'middle', 'body', -2)) +
          part('peak-label', mid(557, peak, 42)) +
          part('headline', left(954, tCopy('rhythm.yourBusiestDayWithYour'), 42)) +
          '<g data-part="week-chart" transform="translate(0 36)">' + bars(d.weekdays, week, 1164, 174, p) + '</g>' +
          remark(tCopy('rhythm.cosmosReset', { day }))
        );
      }
      return (
        head(tCopy('rhythm.yourBusiestDayWithYourAlt')) +
        hero(top, 127) +
        left(561, tCopy('rhythm.messagesSentByWeekday'), 42) +
        bars(d.weekdays, week, 813, 170, p) +
        left(
          965,
          (hours.length > 1
            ? tCopy('rhythm.aPeakHourAlt')
            : tCopy('rhythm.dailyPeakHourAlt')) + hour,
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
          hero(tCopy('phrases.thankYou')) +
          mid(
            727,
            tCopy('phrases.youGaveThanksInMessages', { thanks: item.thanks }),
          )
        );
      if (d.quote || !rows.length)
        return (
          head(tCopy('phrases.yourConversationStyle')) +
          hero(d.phrase.title) +
          mid(655, d.phrase.caption, 49) +
          mid(
            805,
            tCopy('phrases.messagesInThreads', { sessions: d.sessions, messages: d.messages }),
            42,
            accent,
          )
        );
      const hits = dialects.filter(([, count]) => count > 0).length;
      const title = languages
        ? d.year + tCopy('phrases.programmingLanguages')
        : tCopy('phrases.yourFrequentCommands');
      const headline = languages
        ? tCopy('phrases.youVeMasteredOf', { hits, languages })
        : tCopy('phrases.codeInPlainEnglish');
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
            label(x + 441, y, fmt(count) + tCopy('phrases.unit'), 26, count >= 1000 ? 119 : 86, c, 'end', 'mono') +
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
              label(1000, y, fmt(count) + tCopy('phrases.msgs'), 35, 294, accent, 'end', 'mono') +
              rect(80, y + 13, 920, 1.5, track) +
              '</g>'
            );
          })
          .join('') +
        '</g>' +
        (item.thanks
          ? left(
              1030,
              tCopy('phrases.youAlsoGaveThanksIn', { thanks: item.thanks }),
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
      const focus = thought || item.use || tCopy('impression.yourYearInWords');
      return (
        head(
          thought
            ? tCopy('impression.throughYourAgentSEyes')
            : item.use
              ? tCopy('impression.whatYouWorkedOn')
              : tCopy('impression.inYourMessages'),
        ) +
        hero(focus, 95) +
        (n && thought && item.use
          ? left(457, tCopy('impression.together') + item.use, 32, muted)
          : '') +
        left(
          552,
          n
            ? tCopy('impression.yourKeywords', { n })
            : item.use && thought
              ? tCopy('impression.yourProjects')
              : tCopy('impression.yourFirstChat'),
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
            left(853, item.use && thought ? '' : tCopy('impression.firstMessage'), 39, muted, 440))
      );
    }
    case 8: {
      const recipient = tCopy('letter.toTheNextAgent');
      if (d.theme === 'paper')
        return (
          label(80, 197, recipient, 46, 470, fg) +
          label(en ? 80 : 65, 251, tCopy('letter.fromThePreviousAgent'), 31, 485, accent) +
          d.letter.map((line, j) =>
            left(376 + j * 94, line, 78, j === d.letter.length - 1 ? accent : fg),
          ).join('')
        );
      // Draw the opening quotes behind the first line, independent of font coverage.
      const mark = 'M59 0C23 9 0 39 0 76C0 99 13 114 34 114A30 30 0 1 0 22 56Q27 30 67 13Z';
      const first = (d.letter.length === 2 ? 400 : 360) - (space ? 56 : 0);
      const lineStep = space ? 106 : 91;
      const signature = first + (d.letter.length - 1) * lineStep + 82;
      return (
        (space ? heading(recipient) : label(80, 197, recipient, 46, 470, fg)) +
        `<g aria-hidden="true" transform="translate(70 ${first - 111})" fill="${accent}" opacity=".23">` +
        `<path d="${mark}"/><path transform="translate(79 0)" d="${mark}"/></g>` +
        d.letter.map((line, j) =>
          label(124, first + j * lineStep, line, 56, 876,
            j === d.letter.length - 1 ? (space ? 'url(#aurora)' : accent) : fg),
        ).join('') +
        label(1000, signature, tCopy('letter.thePreviousAgent'), 32, 430, muted, 'end')
      );
    }
  }
}
const reportTitle = (en, theme, presets) => translator({ en, theme, presets })('cover.title');
// GitHub Octicons mark-github-16. MIT license in assets/runtime/NOTICE.md.
const github =
  'M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656';
function imprint(n, total, en, fg = muted, footer = fg, space = true, paper = false, presets) {
  const face = space ? monoFace : 'PosterSC';
  const heading =
    n > 1 && n < total
      ? text(540, space ? 94 : 77, reportTitle(en, paper ? 'paper' : undefined, presets), 26, 800, fg, 'middle', 2, space ? bookFace : 'PosterSC')
      : '';
  const icon = `<path transform="translate(417 ${space ? 1583 : 1357}) scale(1.75)" fill="${footer}" d="${github}"/>`;
  return (
    heading +
    icon +
    text(456, space ? 1605 : 1379, 'myagentyear2026', 23, 319, footer, 'start', 0, face) +
    (n === 1 || (n === total && !paper) ? '' : text(1000, space ? 1607 : 1381, n + ' / ' + total, 29, 175, footer, 'end', 0, face))
  );
}
function gardenCover(d) {
  const title = reportTitle(d.en, d.theme, d.presets);
  const line = (role, value, y, size, spacing, italic = false) =>
    `<text data-part="${role}" x="540" y="${y}" text-anchor="middle" font-size="${size}" letter-spacing="${spacing}" ` +
    `fill="#f1f6ff" font-family="Didot, Songti SC, ${role === 'author' ? 'PosterMono' : 'PosterGrotesk'}, PosterLight, serif"${italic ? ' font-style="italic"' : ''}>${esc(value)}</text>`;
  const subtitle = title.replace('Agent', '').replace(/\s+/g, ' ').trim().replace('我的 年度', '我的年度');
  return `<title>${esc(title)}</title>` +
    (title.includes('Agent')
      ? line('headline', 'Agent', 318, 198, -5, true) + line('subtitle', subtitle, 431, 66, 12)
      : line('headline', title, 365, 91, 2)) +
    line('year', String(d.year), 495, 29, 9) +
    line('author', 'myagentyear2026', 1607, 22, 2);
}
function cosmos(d, selection) {
  const pages = entries(d, selection);
  const cards = pages.map((item) => {
    const { scene: page, number: n, total } = item;
    const en = d.en;
    const open = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1680" viewBox="0 0 1080 1680">';
    if (page === 1 && !d.editorBase) return open + sky(page, d) + gardenCover(d) + '</svg>';
    const content =
      page === 1
        ? part('year', text(72, 231, d.year, 192, 704, 'url(#pearl)', 'start', -8, bookFace)) +
          part('headline', text(82, 307, reportTitle(en, d.theme, d.presets), 44, 474, white, 'start', en ? 0.5 : 3, bookFace))
        : page === 9
          ? part('headline', center(181, d.opening, 98, 935, 'url(#aurora)', 4)) +
            part('closing-line', center(291, d.lastLine, 50, 915, white, 6)) +
            part('closing-intro', center(1378, d.lastIntro, 34, 921, white))
          : middle(d, page, { fg: white, muted, accent: cyan, track: '#20304e', space: true }, item);
    const svg = open +
      '<rect data-matte="" width="1080" height="1680" fill="#02040a"/>' +
      '<g transform="translate(0 120)">' +
      sky(page, d, item.id === 'courtesy' ? 112 : 0) + '</g>' +
      imprint(n, total, en, muted, muted, true, false, d.presets)
        .replace('<text x="540"', '<text data-part="running-title" x="540"')
        .replace('<text x="456"', '<text data-part="author" x="456"')
        .replace('<text x="1000"', '<text data-part="page-number" x="1000"') +
      '<g data-stage="" transform="translate(0 120)">' + content + '</g></svg>';
    return page === 5 && !d.editorBase ? svg.replace(/<path data-particles=""[^>]*>/g, '') : svg;
  });
  return {
    cards,
    titles: titles(
      pages.map((x) => x.id),
      d.en,
      d.theme,
    ),
  };
}
module.exports = { middle, cosmos, imprint, reportTitle };
