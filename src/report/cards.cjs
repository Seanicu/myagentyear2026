const { pad, clients } = require('../core.cjs');
const { fmt } = require('./story.cjs');
const { stroke, glow, repeat: R } = require('./light.cjs');
const { client } = require('../en.cjs');

const icons = {
  version:
    'M-18 -18v29a7 7 0 1 0 0 14a7 7 0 1 0 0 -14 M-18 8Q-18 -2 0 -2T18 -16 M11 -23a7 7 0 1 0 14 0a7 7 0 1 0 -14 0',
  advice: 'M-26 -19H9V5H-9L-19 14V5H-26Z M20 -6H27V18H20V26L8 18H-5',
  troubleshoot: 'M0 -25L27 22H-27Z M0 -7V5M0 13v1',
  code: 'M-14 -14L-28 0L-14 14 M14 -14L28 0L14 14 M6 -23L-6 23',
  design: 'M-24 -23H24V22H-24Z M-24 -9H24M-8 -9V22',
  writing: 'M-24 23L-20 8L12 -24L24 -12L-8 20Z M5 -17L17 -5M4 23H24',
  translate: 'M-26 -14H3M-12 -23V-14M-4 -14Q-7 5 -25 12M-19 -6L-5 9 M0 23L13 -7L26 23 M5 13H21',
  research: 'M12 -6a18 18 0 1 1 -36 0a18 18 0 1 1 36 0 M7 7L25 25',
  data: 'M-24 -23V23H25M-12 10V-3M2 10V-21M16 10V-12',
  ops: 'M-25 -22H25V-4H-25Z M-25 4H25V22H-25Z M-17 -13h6 M-17 13h6',
  learn: 'M0 -13Q-8 -21 -26 -20V16Q-11 15 0 23Q11 15 26 16V-20Q8 -21 0 -13V23',
  media: 'M-25 -21H25V21H-25Z M-24 14L-10 -3L3 9L12 0L24 14 M10 -11h2',
  organize: 'M-24 -16H24V23H-24Z M-12 -24V-9M12 -24V-9M-23 -2H23M-10 9h6M7 9h6',
};
function compose(d, p, item, draw) {
  const { fg, accent, muted, track, space } = p,
    { en } = d;
  const { label, left, mid, rect, dot, percent } = draw;
  const say = (a, b) => (en ? b : a);
  const source = (id) => (en ? client(id) : clients[id]);
  const color = space ? 'url(#aurora)' : accent,
    gold = space ? '#ffd59d' : p.red;
  const head = (title, narrow = false) =>
    left(space ? 197 : 224, title, 46, fg, narrow || !space ? 565 : 920);
  const hero = (title, size = 106, w = 920) => left(353, title, size, color, w);
  const right = (y, str, size, w = 340, c = fg) => label(1000, y, str, size, w, c, 'end', 'mono');
  const center = (x, y, str, size, w, c = fg) => label(x, y, str, size, w, c, 'middle');
  const date = (t) => t.slice(5).replace('-', '.');
  const threadCount = (n) => fmt(n) + say(' 段对话', ' threads');
  const beam = (x, y, w, f, j) =>
    rect(x, y, w, 14, track, 6) +
    (f
      ? rect(x, y, w * f, 14, space ? 'url(#band' + j + ')' : accent, 5) +
        (space ? glow(x + w * f, y + 7, 45, 24, 'ice', 0.56) : '')
      : '');
  const list = (rows, kind) =>
    rows
      .map(([name, n], i) => {
        const y = space ? 932 + i * 139 + (3 - rows.length) * 60 : 904 + i * 124 + (3 - rows.length) * 51;
        return (
          left(y, name, 46, fg, 532) +
          right(y, kind(n), 40, 365, accent) +
          beam(80, y + 28, 920, n / rows[0][1], i)
        );
      })
      .join('');
  switch (item.id) {
    case 'models': {
      const { annual, legend, months, changes } = d.models;
      const active = months.filter((m) => m.total);
      const single = active.length === 1;
      const colors = space
        ? ['#54eaff', '#a983ff', '#ff9d5e', '#f85db3', '#8c9bb2']
        : [accent, '#82adff', p.red, '#db8ef7', '#787784'];
      const keys = legend.map((name, i) => [name, i]);
      if (annual.other) keys.push([say('其他', 'Other'), 3]);
      if (annual.unknown) keys.push([say('未知', 'Unknown'), 4]);
      const block = (x, y, w, h, i) =>
        rect(x, y, w, h, colors[i]) +
        (i === 4
          ? R(Math.floor(h / 10), (k) =>
              stroke('M' + x + ' ' + (y + k * 10 + 9) + 'l' + w + ' -9', fg, 2, 0.65),
            )
          : '');
      const unit = item.unit === 'messages' ? say('本人消息', 'your messages') : say('Token 用量', 'tokens');
      const title =
        item.lead ||
        (annual.status === 'tie'
          ? say('并列第一', 'A tie')
          : single
            ? say('模型构成', 'Model mix')
            : say('逐月看', 'Month by month'));
      let art = head(item.title) + left(space ? 319 : 376, title, 104, color);
      if (single) {
        const m = active[0];
        art += left(626, pad(m.month) + say(' 月 · ', ' / ' + d.year + ' · ') + unit, 34, muted);
        const values = [...m.values];
        values[3] = m.other;
        values[4] = m.unknown;
        return (
          art +
          keys
            .map(([name, i], k) => {
              const y = 727 + k * 120;
              return (
                left(y, name, 43, fg, 720) +
                right(y, percent(values[i], m.total), 35, 170, colors[i]) +
                rect(80, y + 28, 920, 14, track) +
                block(80, y + 28, (920 * values[i]) / m.total, 14, i)
              );
            })
            .join('')
        );
      }
      if (space) art += require('./spectrum.cjs').spectrum(d.models, keys, colors, label, dot);
      else {
        art +=
          left(605, say('每柱为当月' + unit + '的 100%', 'Monthly share of ' + unit), 30, muted, 535) +
          (active.some((m) => m.leader)
            ? right(605, say('圆点标出当月主力', 'Dots mark leaders'), 27, 345, muted)
            : '');
        art += months
          .map((m, i) => {
            const x = 118 + i * 76.7;
            let y = 999;
            let bars = center(x, 1050, pad(i + 1), 31, 66, m.total ? fg : muted);
            if (!m.total)
              return '<g opacity=".43">' + bars + stroke('M' + (x - 18) + ' 999h36', muted, 2) + '</g>';
            const values = [...m.values];
            values[3] = m.other;
            values[4] = m.unknown;
            values.forEach((v, j) => {
              if (v) {
                const h = (307 * v) / m.total;
                y -= h;
                bars += block(x - 26, y, 52, h, j);
              }
            });
            if (m.leader) {
              const index = legend.indexOf(m.leader),
                c = colors[index < 0 ? 3 : index];
              const changed = changes.some((change) => change.month === m.month);
              if (changed || index < 0)
                bars += stroke('M' + (x - 15) + ' 667a15 15 0 1 1 30 0a15 15 0 1 1 -30 0', c, 2);
              bars += dot(x, 667, 8, c) + (space ? glow(x, 667, 22, 21, 'ice', 0.42) : '');
            }
            return bars;
          })
          .join('');
      }
      const last = changes.at(-1);
      const run = d.models.runs.at(-1);
      const off = months.find((m) => m.leader && !legend.includes(m.leader));
      const note =
        last || run?.end > run?.start
          ? item.caption
          : off
            ? pad(off.month) + say(' 月主力 · ', ' / ') + off.leader
            : say(
                '有记录的 ' +
                  active.length +
                  ' 个月里，共有 ' +
                  fmt(annual.total) +
                  (item.unit === 'messages' ? ' 条消息。' : ' 个 Token。'),
                fmt(annual.total) +
                  (item.unit === 'messages' ? ' messages' : ' tokens') +
                  ' across ' +
                  active.length +
                  ' months.',
              );
      if (!space)
        art += keys
          .map(([name, i], k) => {
            const x = 80 + (k % 3) * 314,
              y = 1131 + Math.floor(k / 3) * 55;
            return block(x, y - 25, 26, 26, i) + label(x + 43, y, name, 33, 255, fg);
          })
          .join('');
      return art + left(1280, note, 38, accent);
    }
    case 'work': {
      if (item.unit === 'calls')
        return (
          head(item.title) +
          hero(fmt(item.n) + say(' 次工具调用', item.n === 1 ? ' tool call' : ' tool calls')) +
          list(item.rows, (n) => fmt(n) + say(' 次', n === 1 ? ' call' : ' calls')) +
          (space
            ? ''
            : left(
                1292,
                item.sources.map(([id]) => source(id)).join(' / ') + '  ·  ' + item.caption,
                28,
                muted,
              ))
        );
      return (
        head(item.title) +
        hero(fmt(item.tokens) + ' Tokens') +
        left(977, say('已标明角色的 Token', 'Tokens with a recorded role'), 40, muted, 490) +
        right(977, fmt(item.known), 42, 394) +
        beam(80, 1041, 920, item.tokens / item.known, 0) +
        left(1208, say('其中，子 Agent 用了', 'Subagents used'), 48, fg, 482) +
        right(1208, percent(item.tokens, item.known), 88, 404, accent)
      );
    }
    case 'typing': {
      const bins = ['1–10', '11–50', '51–200', '201+'];
      return (
        head(item.title) +
        hero(fmt(item.characters) + say(' 个字符', ' characters'), 119) +
        left(
          884,
          say(
            '至少一半的消息不超过 ' + fmt(Math.ceil(item.median)) + ' 个字符。',
            'At least half your messages fit in ' + fmt(Math.ceil(item.median)) + ' characters or less.',
          ),
          49,
        ) +
        left(
          964,
          say(
            '最长一条有 ' + fmt(item.max) + ' 个字符。',
            'The longest had ' + fmt(item.max) + ' characters.',
          ),
          39,
          accent,
        ) +
        item.bins
          .map((n, j) => {
            const x = 81 + j * 235;
            return (
              label(x, 1089, fmt(n) + say(' 条', n === 1 ? ' msg' : ' msgs'), 39, 208, fg) +
              beam(x, 1121, 207, n / item.n, j) +
              label(x, 1191, bins[j], 31, 190, muted, 'start', 'mono')
            );
          })
          .join('') +
        (space
          ? ''
          : left(
              1292,
              say(
                '按每条消息的字符数分组 · 共 ' + fmt(item.n) + ' 条，含粘贴内容',
                'By length in characters · ' + fmt(item.n) + ' messages including pasted text',
              ),
              28,
              muted,
            ))
      );
    }
    case 'thread': {
      const t = d.thread,
        days = t.span > 1;
      const first = days ? date(t.first) : t.start,
        last = days ? date(t.last) : t.end;
      const polar = (f) => {
        const a = Math.PI * (0.72 + 1.56 * f);
        return [540 + 339 * Math.cos(a), 694 + 339 * Math.sin(a)];
      };
      const point = (f, r, c) => {
        const [x, y] = polar(f);
        return (space ? glow(x, y, 22, 22, 'ice', 0.5) : '') + dot(x, y, r, c);
      };
      const active = t.days.map((day) => (Date.parse(day) - Date.parse(t.first)) / 86400000);
      return (
        head(
          days
            ? say('时间跨度最长的一场对话', 'Your longest thread by time span')
            : say('你发消息最多的一场对话', 'Your thread with the most messages'),
        ) +
        (!space ? stroke('M231 694a309 309 0 1 0 618 0a309 309 0 1 0 -618 0', accent, 5) : '') +
        (days
          ? R(t.span, (i) => dot(...polar(i / (t.span - 1)), 2.1, muted)) +
            active.map((i) => point(i / (t.span - 1), t.span > 200 ? 5 : 8, accent)).join('')
          : stroke('M' + polar(0).join(' ') + 'A339 339 0 1 1 ' + polar(1).join(' '), accent, 3)) +
        point(0, 13, gold) +
        point(1, 13, gold) +
        mid(568, days ? say('前后跨了', 'Over the course of') : date(t.first), 39, muted) +
        center(540, 746, fmt(days ? t.span : t.messages), 170, 472, color) +
        mid(838, days ? say('天', 'days') : say('条消息', 'messages'), 52) +
        center(300, 1047, first, 43, 250, fg) +
        center(780, 1047, last, 43, 250, fg) +
        mid(
          1215,
          days
            ? say(
                '其中 ' + t.days.length + ' 天，你发来了 ' + fmt(t.messages) + ' 条消息。',
                fmt(t.messages) + ' messages on ' + t.days.length + ' different days.',
              )
            : say('从第一条到最后一条，都在这一天。', 'From the first message to the last, all in one day.'),
          45,
        )
      );
    }
    case 'uses': {
      const n = item.rows.length,
        cols = n < 4 ? 1 : 2,
        lines = Math.ceil(n / cols),
        dy = Math.min(242, 770 / lines);
      return (
        head(say('这一年，你和 Agent 一起', 'This year, you found'), true) +
        hero(say('做过 ' + n + ' 种事', n + ' uses for AI'), 104, 547) +
        item.rows
          .map(({ id, label: name, sessions }, i) => {
            const x = 80 + (i % cols) * 472,
              y = 835 + (Math.floor(i / cols) - (lines - 1) / 2) * dy,
              hue = i % 2 ? gold : accent;
            return (
              '<g transform="translate(' +
              (x + 39) +
              ' ' +
              y +
              ')" stroke-linejoin="round">' +
              (space ? glow(0, 0, 61, 61, i % 2 ? 'sun' : 'ice', 0.29) : '') +
              stroke(icons[id], hue, space ? 3.5 : 5) +
              '</g>' +
              (cols === 1
                ? label(x + 103, y + 16, name, 52, 482, fg) +
                  right(y + 15, threadCount(sessions), 38, 280, muted)
                : label(x + 103, y - 2, name, 41, 343, fg) +
                  label(x + 103, y + 44, threadCount(sessions), 30, 331, muted))
            );
          })
          .join('') +
        (space
          ? ''
          : left(
              1290,
              say('同一段对话，可以有好几种用法。', 'One thread can count in several categories.'),
              29,
              muted,
            ))
      );
    }
    case 'direction': {
      const tie = item.rows[0].sessions === item.rows[1]?.sessions;
      return (
        head(item.title) +
        hero(tie ? say('这几件事', 'A few things') : item.reminder, 84) +
        list(
          item.rows.map((x) => [x.label, x.sessions]),
          threadCount,
        ) +
        (space
          ? ''
          : left(
              1288,
              say(
                '在 ' + fmt(item.sessions) + ' 段对话里，这些话你的 Agent 听得最多。',
                'Your recurring requests across ' + fmt(item.sessions) + ' threads.',
              ),
              35,
              accent,
            ))
      );
    }
    case 'courtesy': {
      const a = item.annual;
      const art = head(say('年度礼貌指数', 'A year of pleasantries')) + hero(item.title, 76);
      if (item.windows) {
        const onlyThanks = item.windows.every((x) => x.hits === x.thanks);
        return (
          art +
          item.windows
            .map((w, i) => {
              const x = 288 + i * 504;
              return (
                center(x, 1001, percent(w.hits, w.n), 82, 388, color) +
                center(x, 1080, date(w.start) + ' – ' + date(w.end), 34, 406) +
                center(x, 1142, fmt(w.hits) + ' / ' + fmt(w.n) + say(' 条', ' messages'), 31, 400, muted)
              );
            })
            .join('') +
          stroke('M486 975h108m-20 -20l20 20l-20 20', accent, 4) +
          mid(
            1272,
            source(item.source) +
              say(
                onlyThanks ? ' · 道谢消息占比' : ' · 含礼貌用语的消息占比',
                onlyThanks ? ' · Messages with thanks' : ' · Messages with polite expressions',
              ),
            32,
            muted,
          )
        );
      }
      if (item.mode === 'dry') {
        const parts = item.lines;
        return (
          art +
          parts.map((s, i) => mid(1051 + (i - parts.length + 1) * 64, s, 41)).join('') +
          mid(1233, item.punchline, 122, color)
        );
      }
      return (
        art +
        mid(1042, percent(a.hits, a.n), 111, color) +
        mid(
          1117,
          say('的消息里，带着礼貌用语。', 'of your messages included a polite expression.'),
          38,
          muted,
        ) +
        mid(1251, item.caption, 40)
      );
    }
    case 'style': {
      const best = item.rows.reduce((a, b) =>
        Math.abs(a.hits / a.n - 0.5) >= Math.abs(b.hits / b.n - 0.5) ? a : b,
      );
      const title =
        Math.abs(best.hits / best.n - 0.5) < 0.05
          ? say('不偏不倚', 'A close split')
          : best.labels[+(2 * best.hits > best.n)];
      const has = (id) => item.rows.some((x) => x.id === id);
      const note = [
        say('数字为右侧占比', 'Percentages show the right side'),
        has('return') ? say('旧聊指跨日对话', 'Returning means across days') : '',
        has('loyal') ? say('主力按已知模型统计', 'Top model among known messages') : '',
      ]
        .filter(Boolean)
        .join(' · ');
      return (
        head(item.title, true) +
        hero(title, 97, 548) +
        item.rows
          .map(({ hits, n, labels }, i) => {
            const f = hits / n,
              y = 501 + Math.round((space ? 878 : 756) / item.rows.length) * i,
              x = 101 + 878 * f;
            return (
              left(y, labels[0], 40, f < 0.5 ? accent : fg, 356) +
              right(
                y,
                space ? labels[1] + '   ' + percent(hits, n) : labels[1],
                40,
                space ? 504 : 361,
                f > 0.5 ? gold : fg,
              ) +
              rect(101, y + 60, 878, 4, space ? 'url(#aurora)' : fg) +
              R(41, (j) =>
                stroke('M' + (101 + j * 21.95) + ' ' + (y + 62) + 'v' + (j % 5 ? 8 : 17), muted, 2, 0.62),
              ) +
              (space ? glow(x, y + 62, 55, 47, f < 0.5 ? 'ice' : 'sun', 0.83) : '') +
              dot(x, y + 62, 20, fg) +
              dot(x, y + 62, 13, space ? '#1e3155' : p.red) +
              (space ? '' : center(540, y, percent(hits, n), 40, 195, fg))
            );
          })
          .join('') +
        (space
          ? ''
          : mid(1237, note, 28, muted) +
            mid(
              1291,
              has('short') ? item.caption : say('夜间为 20 点至次日 6 点。', 'Night runs from 8 pm to 6 am.'),
              29,
              muted,
            ))
      );
    }
  }
}
module.exports = { compose };
