// The original cartoon characters frame the same statistics and copy as Cosmos.
const { escapeHtml } = require('../core.cjs');
function artwork(d, selection) {
  if (d.theme === 'cosmos') return require('./pages.cjs').cosmos(d, selection);
  if (d.theme === 'proof') return require('./proof.cjs').proof(d, selection);
  const en = d.en;
  const { entries, titles: labels } = require('./deck.cjs');
  const pages = entries(d, selection),
    count = d.plan.length;
  const conf = d.theme === 'mint';
  const ink = '#111116',
    paper = '#fff7e6',
    red = conf ? '#ff8259' : '#ff502a',
    blue = conf ? '#006657' : '#2849ee',
    lilac = conf ? '#9deed3' : '#c4bafb',
    lemon = conf ? '#ffe392' : '#e4ff5a',
    white = '#fffdf4';
  const cn = 'PosterSC',
    sans = 'PosterDisplay, PosterSC';
  const R = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const G = (tr, art, attr = '') => `<g transform="${tr}" ${attr}>${art}</g>`;
  const at = (x, y, r, a, k = 1) => G(`translate(${x} ${y}) rotate(${r}) scale(${k})`, a);
  const path = (d, f = 'none', s = 'none', w = 1, attr = '') =>
    `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" ${attr}/>`;
  const ln = (d, s = ink, w = 4, attr = '') =>
    path(d, 'none', s, w, 'stroke-linecap="round" stroke-linejoin="round" ' + attr);
  const ell = (x, y, a, b, c, s = 'none', w = 1) =>
    `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
  const dot = (x, y, r, c, s, w) => ell(x, y, r, r, c, s, w);
  const box = (x, y, w, h, c, r = 0, s = 'none', sw = 1) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${s}" stroke-width="${sw}"/>`;
  const txt = (x, y, str, size, c = ink, f = cn, weight = 650, track = -1, a = 'start', stroke = 0) =>
    `<text x="${x}" y="${y}" font-size="${size}" letter-spacing="${track}" font-family="${f}" font-weight="${weight}" text-anchor="${a}" fill="${c}" stroke="${c}" stroke-width="${stroke}" stroke-linejoin="round" paint-order="stroke fill">${escapeHtml(str)}</text>`;
  const h = (x, y, str, size, c = ink, a = 'start', weight = 0.024) =>
    txt(x, y, str, size, c, cn, 650, -0.027 * size, a, size * weight);
  const num = (x, y, str, size, c = ink, a = 'start', spacing = 0.001) =>
    txt(x, y, str, size, c, sans, 800, size * spacing, a, size * 0.007);
  const small = (x, y, str, size = 34, c = ink, a = 'start') => txt(x, y, str, size, c, cn, 550, 0, a, 0.42);
  const star = (x, y, r, c, r0 = 0, k = 1) =>
    at(
      x,
      y,
      r0,
      G(
        `scale(${(r * k) / 100} ${r / 100})`,
        path('M0 -100Q9 -10 90 0Q9 10 0 100Q-9 10 -90 0Q-9 -10 0 -100Z', c),
      ),
    );
  function cloud(r, c, n = 12, depth = 0.7) {
    let p = (i, s = 1) =>
      [Math.cos((i * 2 * Math.PI) / n) * r * s, Math.sin((i * 2 * Math.PI) / n) * r * s].join(' ');
    return path(
      'M' +
        p(-0.5, depth) +
        R(n, (i) => ' C' + p(i - 0.48, 1.115) + ' ' + p(i + 0.48, 1.115) + ' ' + p(i + 0.5, depth)) +
        'Z',
      c,
    );
  }
  function eyes(x, y, k = 1, dx = 1, dy = 0, color = white, stroke = 'none') {
    return at(
      x,
      y,
      0,
      [-1, 1]
        .map(
          (sign) =>
            ell(sign * 37, 0, 36, 55, color, stroke, 4) +
            ell(sign * 37 + 14 * dx, 4 + 18 * dy, 17.8, 29, ink),
        )
        .join(''),
      k,
    );
  }
  const bot = (x, y, r, ang = 0, dx = -1, dy = 0, c = ink) =>
    at(
      x,
      y,
      ang,
      cloud(150, c, 11, 0.715) + eyes(12 * dx, dy * 17, 0.94, dx, dy, white, c === ink ? 'none' : ink),
      r / 150,
    );
  const pal = (x, y, r, ang = 0, dx = 1, dy = 0, c = red) =>
    at(x, y, ang, dot(0, 0, 120, c) + eyes(22 * dx, 16 * dy - 5, 0.99, dx, dy), r / 120);
  const rays = (x, y, ang, c, k = 1) =>
    at(x, y, ang, ln('M0 0L-55 -21M-5 -26L-48 -68M19 -43L8 -91', c, 11), k);

  const units = (str) => Array.from(str).reduce((n, c) => n + (/[ -~]/.test(c) ? 0.62 : 1), 0);
  const fit = (str, size, width) => Math.min(size, width / units(str));
  const centered = (y, str, size, c = ink, w = 948) => small(540, y, str, fit(str, size, w), c, 'middle');
  const { middle, imprint } = require('./pages.cjs');
  const tCopy = require('./presets.cjs').translator(d);
  let page = 0;
  const cards = [],
    titles = [];
  function card(bg, fg, theme, art, bottom = fg) {
    page++;
    titles.push(theme);
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1440" viewBox="0 0 1080 1440">` +
      box(0, 0, 1080, 1440, bg) +
      art +
      imprint(page, count, en, fg, bottom, false, d.theme === 'paper', d.presets) +
      '</svg>'
    );
  }
  // 01  Two characters cross paths.
  if (pages.some((x) => x.id === 'cover'))
    cards.push(
      card(
        paper,
        ink,
        en ? 'Opening' : '序章',
        (en
          ? num(52, 344, conf ? tCopy('cover.mintFirst') : 'My Agent', 122, ink, 'start', -0.052)
          : h(57, 344, conf ? tCopy('cover.mintFirst') : '我的 Agent', 119, ink, 'start', 0.024)) +
          at(
            864,
            278,
            -14,
            ell(0, 0, 158, 85, red) +
              num(-6, 32, d.year, 68, ink, 'middle', -0.009) +
              star(130, -52, 37, blue),
          ) +
          h(60, 614, conf ? tCopy('cover.mintLast') : en ? 'Year in Review' : '年度报告', en ? 126 : 241, ink, 'start', 0.011) +
          at(
            530,
            1000,
            -19,
            R(5, (i) => ell(0, 0, 775 - i * 34, 195 - i * 30, 'none', blue, 22)) +
              ell(0, 0, 654, 48, 'none', blue, 6),
          ) +
          star(148, 781, 65, red, 15) +
          star(241, 732, 24, ink) +
          star(938, 1165, 66, blue, -10) +
          star(850, 1229, 29, ink) +
          pal(337, 1047, 217, -13, 0.93, -0.6) +
          bot(744, 916, 253, 15, -1, 0.52) +
          at(
            530,
            1000,
            -19,
            R(3, (i) =>
              ln(
                `M-${775 - i * 34} 0a${775 - i * 34} ${195 - i * 30} 0 1 0 ${2 * (775 - i * 34)} 0`,
                blue,
                22,
              ),
            ),
          ) +
          star(603, 1190, 48, ink, 9) +
          star(988, 683, 34, red) +
          rays(532, 770, 32, ink, 0.68),
      ),
    );

  for (const item of pages) {
    const i = item.scene;
    if (i === 1 || i === 9) continue;
    page = item.number - 1;
    const bg = [
      null,
      null,
      paper,
      lilac,
      ink,
      paper,
      lemon,
      lilac,
      paper,
      null,
      lemon,
      lilac,
      ink,
      paper,
      lilac,
      paper,
      lemon,
    ][i];
    const dark = bg === ink;
    const fg = dark ? paper : ink;
    function illustration() {
      switch (item.id) {
        case 'work':
          return at(
            540,
            636,
            -12,
            R(16, (j) => at(0, 0, j * 22.5, box(-16, -190, 32, 50, ink, 6))) +
              dot(0, 0, 162, blue, ink, 7) +
              bot(0, 0, 128, 20, 1, 0),
          );
        case 'typing':
          return (
            at(
              540,
              610,
              -6,
              box(-338, -98, 676, 196, paper, 12, ink, 7) +
                R(3, (j) =>
                  R(12, (k) =>
                    box(-315 + k * 53, -76 + j * 53, 42, 42, j === 2 && k > 9 ? red : lemon, 6, ink, 4),
                  ),
                ),
            ) +
            star(925, 514, 57, red) +
            star(130, 674, 46, blue)
          );
        case 'thread':
          return star(792, 439, 51, lemon) + star(263, 866, 46, red);
        case 'direction':
          return (
            at(
              540,
              581,
              37,
              dot(0, 0, 155, paper, ink, 8) +
                R(36, (j) => at(0, 0, 10 * j, ln('M0 -141v13', ink, 4))) +
                path('M0 -187L40 0H-40Z', red, ink, 6) +
                path('M0 187L40 0H-40Z', blue, ink, 6) +
                dot(0, 0, 16, lemon, ink, 5),
            ) + star(297, 545, 36, lemon)
          );
        case 'courtesy':
          return (
            bot(682, 690, 174, 8, -1, 0, blue) +
            pal(369, 637, 149, -10, 1, 0) +
            rays(549, 485, 41, ink, 0.9) +
            star(884, 529, 38, red)
          );
        case 'impression':
          return (
            bot(830, 837, 208, 12, -1, -0.3, blue) +
            pal(801, 1066, 121, -9, 1, -0.5) +
            star(698, 561, 65, red)
          );
        case 'letter':
          return (
            path('M150 915L540 671L930 915V1090H150Z', red, ink, 7) +
            path('M150 915L540 1050L930 915', lemon, ink, 7) +
            bot(540, 914, 154, 7, 0.5, -0.1)
          );
        case 'phrases':
          return bot(657, 1132, 120, 9, -1, 0, blue) + pal(439, 1153, 95, 0, 1, 0);
        case 'usage':
          return (
            pal(399, 703, 159, -11, 1, 0) +
            bot(690, 715, 194, 8, -1, 0) +
            star(246, 573, 64, blue) +
            star(859, 820, 49, lemon)
          );
        default:
          return pal(922, 213, 89, 13, -1, 0.2) + star(807, 157, 39, dark ? lemon : blue, -6);
      }
    }
    cards.push(
      card(
        bg,
        fg,
        labels([item.id], en, d.theme)[0],
        illustration() +
          middle(
            d,
            i,
            {
              fg,
              muted: fg,
              accent: dark ? lemon : blue,
              track: dark ? '#40404f' : bg === lilac ? '#a69aca' : '#d4cebc',
              red,
              conf,
            },
            item,
          ),
      ),
    );
  }
  page = count - 1;
  if (pages.some((x) => x.id === 'closing'))
    cards.push(
      card(
        paper,
        ink,
        d.lastTitle,
        centered(245, d.lastIntro, 50) +
          h(524, 466, d.opening, fit(d.opening, 137, 965), ink, 'middle', 0.031) +
          dot(536, 1090, 458, lilac) +
          R(12, (i) => box(65, 920 + i * 30, 961, 2.4 + i * 1.55, paper)) +
          star(138, 670, 67, blue, 12) +
          star(253, 626, 21, ink) +
          star(959, 666, 44, red, -12) +
          ell(533, 1471, 1161, 489, blue) +
          at(
            560,
            996,
            -3,
            R(4, (i) => ell(0, i * 4, 586 + i * 29, 119 + i * 28, 'none', paper, 6)),
          ) +
          pal(349, 960, 157, -10, 0.8, -0.34, red) +
          bot(703, 919, 209, 11, -1, -0.27) +
          rays(830, 748, 56, ink, 0.72) +
          at(
            560,
            996,
            -3,
            R(4, (i) =>
              ln(
                `M-${586 + i * 29} ${i * 4}a${586 + i * 29} ${119 + i * 28} 0 1 0 ${2 * (586 + i * 29)} 0`,
                paper,
                6,
              ),
            ),
          ) +
          h(540, 1297, d.lastLine, 73, paper, 'middle'),
        paper,
      ),
    );
  return { cards, titles };
}
module.exports = { artwork };
