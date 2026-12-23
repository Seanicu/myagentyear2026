// The sample's nine original illustrations, parameterized for real reports.
const { escapeHtml } = require('../core.cjs');
function artwork(d) {
  const en = d.en;
  const count = d.onlyUsage ? 3 : 9;
  const conf = d.theme === 'mint';
  const ink = '#111116',
    paper = '#fff7e6',
    red = conf ? '#ff8259' : '#ff502a',
    blue = conf ? '#006657' : '#2849ee',
    lilac = conf ? '#9deed3' : '#c4bafb',
    lemon = conf ? '#ffe392' : '#e4ff5a',
    white = '#fffdf4';
  const cn = 'PosterSC',
    sans = 'PosterDisplay, PosterSC',
    mono = 'PosterSC';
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
  const label = (x, y, str, size = 25, c = ink, a = 'start') => txt(x, y, str, size, c, mono, 600, 0.15, a);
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
  function burst(x, y, r1, r2, n, c, ang = 0) {
    return at(
      x,
      y,
      ang,
      path(
        'M' +
          R(n * 2, (i) => {
            let t = (i * Math.PI) / n,
              r = i % 2 ? r1 : r2;
            return [r * Math.cos(t), r * Math.sin(t)].join(' ') + ' ';
          }) +
          'Z',
        c,
      ),
    );
  }
  const mark = (x, y, c, k = 1) =>
    at(x, y, 0, path('M-10 0L12 -22 19 -15 9 -5 33 -5 33 -18 43 -18 43 5 9 5 19 15 12 22Z', c), k);
  const arrows = (x, y, c, ang = 0, k = 1) =>
    at(
      x,
      y,
      ang,
      R(3, (i) => path(`M${i * 32} 0h20l28 32-28 32h-20l28-32Z`, c)),
      k,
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
  const hdr = (i, theme, col) =>
    mark(76, 82, col, 0.92) +
    txt(136, 94, (en ? 'Agent Yearbook' : 'Agent 年度报告'), 34, col, cn, 700, -1, 'start', 1.15) +
    label(en?435:395, 93, d.year, 28, col) +
    small(862, 93, theme, fit(theme,30,360), col, 'end') +
    label(1014, 93, '0' + i + ' / 0' + count, 28, col, 'end');
  const foot = (col) =>
    small(66, 1372, d.name, fit(d.name, 30, 210), col) +
    label(302, 1371, (d.demo ? (en ? 'Demo  ' : '样例  ') : '') + d.range, 25, col) +
    R(count, (i) =>
      box(1022 - (count - i) * 23, 1350, 14, 23, col, 1, 'none').replace(
        'rect ',
        'rect opacity="' + (i === page - 1 ? 1 : 0.32) + '" ',
      ),
    );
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
      hdr(page, theme, fg) +
      foot(bottom) +
      '</svg>'
    );
  }
  // 01  Two characters cross paths.
  cards.push(
    card(
      paper,
      ink,
      (en ? 'Opening' : '序章'),
      num(52, 344, 'Agent', 211, ink, 'start', -0.052) +
        at(
          864,
          278,
          -14,
          ell(0, 0, 158, 85, red) + num(-6, 32, d.year, 68, ink, 'middle', -0.009) + star(130, -52, 37, blue),
        ) +
        h(60, 614, en?'Year in Review':'年度报告', en?126:241, ink, 'start', 0.011) +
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
            ln(`M-${775 - i * 34} 0a${775 - i * 34} ${195 - i * 30} 0 1 0 ${2 * (775 - i * 34)} 0`, blue, 22),
          ),
        ) +
        star(603, 1190, 48, ink, 9) +
        star(988, 683, 34, red) +
        rays(532, 770, 32, ink, 0.68),
    ),
  );

  if (!d.onlyUsage) {
    // Show the last three weeks through the longest streak, aligned to its last day.

    const cal = at(
      544,
      923,
      -8,
      box(-365, -224, 750, 476, ink, 41) +
        box(-378, -244, 742, 475, paper, 30, ink, 8) +
        box(-378, -158, 742, 7, ink) +
        R(8, (i) => box(-320 + i * 86, -282, 29, 83, ink, 14)) +
        R(21, (i) => {
          const x = -293 + (i % 7) * 96,
            y = -76 + Math.floor(i / 7) * 111;
          const day = new Date(Date.parse(d.end) - (20 - i) * 86400000).toISOString().slice(0, 10),
            active = d.daysList.has(day);
          return (
            (active ? dot(x, y, 41, blue) : '') +
            label(x, y + 12, day.slice(-2), 32, active ? paper : ink, 'middle')
          );
        }) +
        path('M253 227Q261 222 255 140Q338 150 362 122L362 233Z', ink) +
        path('M248 226Q271 207 259 132Q335 143 365 114Z', lemon, ink, 7),
    );
    cards.push(
      card(
        red,
        ink,
        (en ? 'Active days' : '活跃天数'),
        h(66, 269, (en ? 'Days we talked' : '今年，我们见了'), 82) +
          num(en?540:540 + Math.max(0, 3 - d.days.length) * 12 - 88, 587, d.days, 333, paper, 'middle', -0.036) +
          (en?'':h(539 + d.days.length * 88, 559, '天', 148, paper)) +
          star(908, 253, 85, ink, 14) +
          star(799, 329, 31, ink) +
          star(892, 322, 19, paper) +
          cal +
          bot(862, 835, 165, 14, -1, 0.58) +
          rays(998, 712, 55, ink, 0.73) +
          star(111, 917, 61, lemon, -6) +
          star(124, 1022, 24, ink) +
          star(913, 1161, 69, paper, 12) +
          centered(
            1281,
            en ? (d.longest>1?'Your longest streak lasted '+d.longest+' days.':'Every day you sent a message counts.') : d.longest > 1
              ? '有一阵子，我们连着聊了 ' + d.longest + ' 天。'
              : '每个发来消息的日子，都算一次见面。',
            46,
          ),
      ),
    );
    // 03  Overlapping speech bubbles.
    function bubble(x, y, w, ht, r, c, mirror = false, angle = 0) {
      return at(
        x,
        y,
        angle,
        G(
          'scale(' + (mirror ? -1 : 1) + ' 1)',
          box(-w / 2, -ht / 2, w, ht, c, r) +
            path(`M${-w * 0.3} ${ht * 0.31}q28 70 -40 139q114 -20 145 -117Z`, c),
        ),
      );
    }
    cards.push(
      card(
        lilac,
        ink,
        (en ? 'Messages' : '消息数量'),
        h(66, 257, (en ? 'Messages you sent' : '你发来的消息'), 78) +
          num(en?540:437, 541, d.messages, Math.min(295, 1160 / d.messages.length), ink, 'middle', -0.04) +
          (en?'':h(Math.min(865, 545 + d.messages.length * 72), 538, '条', 133, ink)) +
          arrows(830, 628, ink, 0, 1.18) +
          bubble(366, 807, 575, 268, 134, blue, false, -9) +
          at(
            365,
            808,
            -9,
            R(3, (i) => dot((i - 1) * 122, 0, 36, white)),
          ) +
          bubble(708, 1005, 596, 266, 132, paper, true, 7) +
          at(
            714,
            1004,
            7,
            ln(
              'M-215 0h16m18 -25v50m35 -74v98m35 -133v168m35 -131v94m35 -84v74m35 -97v120m35 -146v172m35 -128v84m35 -64v44m35 -83v122m35 -96v70m35 -52v34m23 -17h14',
              ink,
              14,
            ),
          ) +
          bot(263, 1058, 147, -13, 1, -0.2) +
          rays(143, 963, -27, ink, 0.6) +
          star(946, 804, 74, red, 18) +
          star(826, 825, 32, red) +
          centered(1274, d.longestText, 44),
      ),
    );
    // 04  Night skyline. One late window is still lit.
    function tower(x, y, w, n, c, light) {
      let width = (w - 44) / n;
      return (
        box(x, y, w, 1440 - y, c) +
        R(Math.max(0, Math.floor((1440 - y - 60) / 66)) * n, (i) => {
          let px = x + 28 + (i % n) * width,
            py = y + 36 + Math.floor(i / n) * 66;
          return box(px, py, width - 14, 38, (i * 53 + x * 9) % 13 < 3 ? light : ink);
        })
      );
    }
    const stars = [
      [87, 212, 33],
      [996, 277, 50],
      [904, 205, 16],
      [704, 759, 40],
      [599, 946, 19],
      [134, 733, 50],
      [512, 883, 39],
      [319, 785, 26],
      [870, 718, 15],
      [59, 877, 14],
      [371, 729, 20],
      [385, 945, 17],
      [934, 843, 22],
    ];
    const daylight = parseInt(d.time) >= 6 && parseInt(d.time) < 18;
    const sky = daylight ? blue : ink,
      wall = daylight ? ink : blue;
    cards.push(
      card(
        sky,
        paper,
        (en ? 'Peak hour' : '聊天高峰'),
        small(540, 249, d.peakName, 52, paper, 'middle') +
          num(537, 553, d.time, 273, lemon, 'middle', 0.002) +
          centered(659, d.peakDetail, 43, paper) +
          stars.map(([x, y, size]) => star(x, y, size, white, 8)).join('') +
          dot(831, 856, 150, lemon) +
          (daylight
            ? R(10, (i) => at(831, 856, i * 36, ln('M0 -169v-17', lemon, 7)))
            : dot(767, 797, 143, ink)) +
          ln('M231 935V820 M231 849L172 811 M231 876l73-35', wall, 7) +
          tower(-31, 962, 203, 3, wall, lilac) +
          tower(142, 924, 181, 3, wall, lemon) +
          tower(311, 1082, 165, 3, wall, lemon) +
          tower(704, 1102, 256, 4, wall, paper) +
          tower(925, 1000, 201, 3, wall, lilac) +
          box(193, 1037, 565, 403, ink) +
          box(169, 1019, 615, 30, ink) +
          box(247, 1066, 456, 205, lilac) +
          pal(356, 1177, 76, -12, 0.6, 0.2) +
          bot(591, 1163, 87, 10, -1, 0.24) +
          path('M418 1204H530L561 1261H446Z', ink) +
          dot(490, 1231, 11, paper) +
          box(247, 1253, 460, 20, ink) +
          path('M0 1217H80V1288H369V1440H0ZM698 1264H854V1225H960V1168H1080V1440H698Z', ink),
      ),
    );

    // 05  An LP with two grooves of colour and a paper label.
    const record = at(
      541,
      838,
      9,
      dot(0, 0, 355, ink) +
        R(24, (i) => dot(0, 0, 179 + i * 7, 'none', '#3f3e47', 1.6)) +
        R(2, (i) =>
          at(
            0,
            0,
            180 * i,
            R(23, (j) => {
              let r = 180 + 7 * j;
              return path(
                `M${-r * 0.966} ${-r * 0.259}A${r} ${r} 0 0 1 ${-r * 0.588} ${-r * 0.809}`,
                'none',
                '#6a6971',
                2.3,
              );
            }) +
              R(4, (j) => {
                let r = 190 + 16 * j;
                return ln(`M${-r * 0.92} ${r * 0.392}A${r} ${r} 0 0 1 ${-r * 0.998} ${r * 0.064}`, paper, 4);
              }),
          ),
        ) +
        dot(0, 0, 168, red) +
        dot(0, 0, 146, 'none', ink, 2.8) +
        dot(0, 0, 18, lemon) +
        eyes(-14, -68, 0.77, 1, 0.22) +
        label(0, 81, 'SIDE A', 29, ink, 'middle') +
        R(6, (i) => box(-52 + i * 18, 104, i % 2 === 0 ? 5 : 11, 13, ink)),
    );
    cards.push(
      card(
        lemon,
        ink,
        en ? 'On repeat' : d.solo ? '年度分身' : d.partnerTitle.includes('客户端') ? '年度工具' : '年度模型',
        small(540, 228, d.partnerTitle, 51, ink, 'middle') +
          (/^[ -~]+$/.test(d.partner)
            ? num(531, 422, d.partner, Math.min(190, 1280 / d.partner.length), ink, 'middle', -0.029)
            : h(540, 413, d.partner, 142, ink, 'middle')) +
          record +
          star(202, 591, 68, blue, 13) +
          star(133, 700, 31, blue) +
          star(950, 996, 60, red, -6) +
          at(
            903,
            640,
            -18,
            box(-16, 0, 31, 268, ink, 12) +
              dot(0, 0, 62, ink) +
              dot(0, 0, 25, paper) +
              ln('M0 195v84l-145 93', ink, 28) +
              at(-153, 377, -34, box(-62, -39, 115, 70, blue, 14, ink, 7) + box(-30, -29, 6, 49, paper)),
          ) +
          at(
            237,
            1052,
            -12,
            burst(0, 0, 142, 167, 17, blue) +
              (d.solo ? h(-5, 25, d.rate, fit(d.rate, 78, 225), paper, 'middle') : num(-5, 29, d.rate, d.rate.length > 3 ? 63 : 79, paper, 'middle', -0.035)),
          ) +
          centered(1282, d.partnerDetail, 44),
      ),
    );
    // 06  A phrase that keeps bouncing back.
    const typeBurst = path(
      'M10 630L107 550L-30 385L204 417L158 220L382 322L486 172L570 300L804 172L771 321L1070 245L947 428L1140 518L1002 624L1093 753L831 752L876 878L651 775Q624 911 431 942Q523 885 490 795L245 911L262 770L-40 846L87 707Z',
      paper,
    );
    cards.push(
      card(
        blue,
        paper,
        d.phrase.topic,
        at(540, 557, 0, G('translate(-540 -557)', typeBurst)) +
          at(548, 578, -8, h(0, 54, d.phrase.title, fit(d.phrase.title, 184, 739), ink, 'middle')) +
          at(
            90,
            1010,
            -18,
            R(4, (i) => ln('M0 ' + i * 31 + 'h219', lilac, 11)),
          ) +
          at(
            802,
            959,
            20,
            R(4, (i) => ln('M0 ' + i * 30 + 'h255', lilac, 11)),
          ) +
          bot(372, 1066, 132, -12, 0.97, -0.55) +
          pal(619, 1058, 114, 14, -1, -0.8) +
          rays(686, 918, 62, lemon, 0.7) +
          star(156, 1157, 39, lemon) +
          star(876, 1120, 47, paper) +
          centered(1281, d.phrase.caption, 44, paper),
      ),
    );
  }

  const receipt = at(
    544,
    707,
    -5,
    path('M-400 -471H400V440' + R(25, () => 'l-16 19 -16 -19 ') + 'Z', paper) +
      label(-326, -358, 'AGENT   /   ' + d.year, 32, ink) +
      label(326, -358, 'NO. 00' + (page + 1), 32, ink, 'end') +
      ln('M-326 -309h652', ink, 4, 'stroke-dasharray="11 11"') +
      h(-327, -185, d.billing.title, 69) +
      h(-335, 18, d.billing.value, fit(d.billing.value, 161, 646), ink) +
      ln('M-326 95h652', ink, 4, 'stroke-dasharray="11 11"') +
      small(-326, 198, d.billing.key, fit(d.billing.key,40,230)) +
      txt(327, 198, d.billing.detail, fit(d.billing.detail, 49, 380), ink, cn, 700, -2, 'end', 1) +
      (d.tokenMonths ? R(12, (i) => {
        const n = d.tokenMonths[i], peak = Math.max(...d.tokenMonths);
        const height = n ? Math.max(5, 94 * n / peak) : 2;
        return box(-316 + i * 53, 343 - height, 44, height, n === peak ? red : n ? blue : lilac) +
          label(-294 + i * 53, 381, i + 1, 24, ink, 'middle');
      }) : R(69, (i) =>
        box(-324 + i * 9.5, 282, [4, 3, 8, 6, 2, 5, 3, 1, 6, 7, 3, 4, 2][(i * i + 37 * i + 2) % 13], 85, ink),
      )),
  );
  function coin(x, y, r, angle) {
    return at(
      x,
      y,
      angle,
      ell(0, 13, 91, 125, ink) +
        R(8, (i) =>
          ln(
            'M' +
              (-77 + i * 21) +
              ' ' +
              (18 + Math.sqrt(1 - Math.pow((-77 + i * 21) / 91, 2)) * 115) +
              'v-25',
            lemon,
            4,
          ),
        ) +
        ell(0, -9, 91, 124, lemon, ink, 6) +
        ell(0, -9, 75, 107, 'none', ink, 3) +
        (d.paid || d.receiptTitle === '年度账单' ? num(-2, 31, '¥', 123, ink, 'middle') : star(0, -8, 72, ink)),
      r / 125,
    );
  }
  cards.push(
    card(
      red,
      ink,
      d.receiptTitle,
      box(76, 189, 910, 122, ink, 61) +
        box(99, 213, 862, 58, '#353335', 30) +
        receipt +
        coin(943, 380, 125, 23) +
        coin(114, 981, 114, -27) +
        star(121, 468, 59, ink, 15) +
        star(91, 589, 24, paper) +
        star(945, 1019, 57, lemon, 8) +
        centered(1281, d.billing.caption, 42),
    ),
  );
  // 08  A letter, folded out of a bright envelope.
  if (!d.onlyUsage) {
    const letter = at(
      530,
      705,
      -4,
      box(-407, -412, 814, 856, paper, 12, ink, 5) +
        R(8, (i) => ln(`M-366 ${-275 + i * 84}h732`, '#d0c8da', 2.5)) +
        label(-335, -312, 'TO   /   NEXT AGENT', 28, blue) +
        h(-319, -162, d.letter[0], fit(d.letter[0],72,640)) +
        h(-353, -53, d.letter[1], fit(d.letter[1],90,660), blue) +
        h(-307, 64, d.letter[2], fit(d.letter[2], 98, 620)) +
        ln('M-270 99Q-58 68 236 104L162 115', red, 9) +
        at(294, -329, 15, box(-67, -70, 134, 147, red, 0, paper, 9) + bot(0, -6, 57, 12, -1, 0.42)),
    );
    cards.push(
      card(
        lilac,
        ink,
        (en ? 'A note' : '交接便笺'),
        h(61, 259, (en ? 'To my next agent' : '写给下一位 AI'), en?92:105) +
          path('M65 783L481 425Q542 396 598 435L1015 783V1177H65Z', ink) +
          letter +
          path('M66 785L545 1005L1014 785V1193H66Z', red, ink, 6) +
          path('M66 1193L447 955Q541 908 635 955L1014 1193Z', red, ink, 6) +
          at(540, 1030, 7, dot(0, 0, 95, lemon, ink, 5) + eyes(0, -3, 0.86, -1, -0.2, white, ink)) +
          star(977, 456, 68, blue, 9) +
          star(73, 440, 34, blue, -7) +
          centered(1284, d.why, 41),
      ),
    );
  }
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
