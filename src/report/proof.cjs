// 1970s Offset Press Proof × Early Pen-Plotter × Uncoated Cotton Paper poster theme.
// Pure 2D SVG (no Three.js, no external assets or network requests).
const { pad, escapeHtml: esc } = require('../core.cjs');
const { months: EN_MONTHS } = require('../en.cjs');
const { fmt } = require('./story.cjs');
const { entries, titles } = require('./deck.cjs');
const { translator } = require('./presets.cjs');
const { reportTitle } = require('./pages.cjs');

const P = {
  paper: '#F6F2E7',
  ink: '#181715',
  muted: '#5E584F',
  faint: '#9A9284',
  ghost: '#D8D1C2',
  red: '#E34617',
  yellow: '#EEB61B',
  green: '#16924E',
  blue: '#158FD8',
  sky: '#8EC5E8',
};

// Official GitHub Octicons mark-github-16 (16×16). MIT license in assets/runtime/NOTICE.md.
const GITHUB_ICON =
  'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z';

const fix = (n) => +Number(n).toFixed(2);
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

function measureUnits(str, isDisplay = false) {
  return Array.from(String(str)).reduce((n, c) => {
    if (isDisplay) {
      if (/[MW@%]/.test(c)) return n + 1.06;
      if (/[A-Z0-9]/.test(c)) return n + 0.74;
      if (/[ .,il:!]/.test(c)) return n + 0.36;
      if (/[ -~]/.test(c)) return n + 0.64;
      return n + 1.04;
    }
    if (/[MW@%]/.test(c)) return n + 1.0;
    if (/[A-Z0-9]/.test(c)) return n + 0.68;
    if (/[ .,il:!]/.test(c)) return n + 0.34;
    if (/[ -~]/.test(c)) return n + 0.59;
    return n + 1.02;
  }, 0);
}

function fitSize(str, max, width, isDisplay = false, spacing = 0) {
  const s = String(str);
  const units = Math.max(1, measureUnits(s, isDisplay));
  const effSpacing = Math.min(spacing, (width / Math.max(1, s.length)) * 0.25);
  return fix(Math.max(12, Math.min(max, (width - s.length * effSpacing) / units)));
}

function paperFibersPattern(id = 'paperFibers') {
  let seed = 19740519;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const W = 360,
    H = 360;
  let grain = '';
  let fibers = '';
  for (let i = 0; i < 650; i++) {
    const x = fix(rand() * W);
    const y = fix(rand() * H);
    const r = fix(0.35 + rand() * 0.55);
    const tone = rand();
    const fill = tone > 0.55 ? '#7A6B54' : tone > 0.25 ? '#433B30' : '#B5A68E';
    const op = fix(0.025 + rand() * 0.048);
    grain += `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${op}"/>`;
  }
  for (let i = 0; i < 145; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const ang = rand() * Math.PI * 2;
    const len = 5 + rand() * 19;
    const bend = (rand() - 0.5) * 6.5;
    const mx = x + Math.cos(ang) * len * 0.5 - Math.sin(ang) * bend;
    const my = y + Math.sin(ang) * len * 0.5 + Math.cos(ang) * bend;
    const ex = x + Math.cos(ang) * len;
    const ey = y + Math.sin(ang) * len;
    const sw = fix(0.45 + rand() * 0.48);
    const col = rand() > 0.28 ? '#7F7058' : '#4E4436';
    const op = fix(0.062 + rand() * 0.082);
    fibers += `<path d="M${fix(x)} ${fix(y)}Q${fix(mx)} ${fix(my)} ${fix(ex)} ${fix(ey)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" opacity="${op}"/>`;
  }
  return `<pattern id="${id}" width="${W}" height="${H}" patternUnits="userSpaceOnUse">${grain}${fibers}</pattern>`;
}

const PAPER_PATTERN = paperFibersPattern('paperFibers');

function footerColophon(pageNum, total) {
  const swatches =
    `<g data-part="spot-swatch-bar" transform="translate(90 1338)">` +
    `<rect x="0" y="0" width="22" height="10" fill="${P.red}"/>` +
    `<rect x="28" y="0" width="22" height="10" fill="${P.yellow}"/>` +
    `<rect x="56" y="0" width="22" height="10" fill="${P.green}"/>` +
    `<rect x="84" y="0" width="22" height="10" fill="${P.blue}"/>` +
    `</g>`;

  if (pageNum === null) {
    return (
      swatches +
      `<g data-part="repo-imprint">` +
      `<path transform="translate(754 1329) scale(1.65)" fill="${P.muted}" d="${GITHUB_ICON}"/>` +
      `<text x="990" y="1350" text-anchor="end" font-family="PosterMono, PosterLight" font-size="22" fill="${P.muted}">myagentyear2026</text>` +
      `</g>`
    );
  }

  return (
    swatches +
    `<g data-part="repo-imprint">` +
    `<path transform="translate(418 1329) scale(1.65)" fill="${P.muted}" d="${GITHUB_ICON}"/>` +
    `<text x="454" y="1350" text-anchor="start" font-family="PosterMono, PosterLight" font-size="22" fill="${P.muted}">myagentyear2026</text>` +
    `</g>` +
    `<text data-part="page-number" x="990" y="1350" text-anchor="end" font-family="PosterMono, PosterLight" font-size="24" fill="${P.muted}">${pageNum} / ${total}</text>`
  );
}

function runningTitle(d) {
  const title = reportTitle(d.en, 'proof', d.presets);
  return `<text data-part="running-title" x="540" y="77" text-anchor="middle" font-family="${d.en ? 'PosterGrotesk, PosterLight' : 'PosterLight, PosterGrotesk'}" font-size="24" letter-spacing="1.8" fill="${P.muted}">${esc(title)}</text>`;
}

function wrapSVG(inner, label) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1440" viewBox="0 0 1080 1440" data-theme="proof" role="img" aria-label="${esc(label)}">` +
    `<defs>${PAPER_PATTERN}</defs>` +
    `<rect data-part="paper-stock" width="1080" height="1440" fill="${P.paper}"/>` +
    inner +
    `<rect data-part="paper-fibers" width="1080" height="1440" fill="url(#paperFibers)" style="mix-blend-mode:multiply" pointer-events="none"/>` +
    `</svg>`
  );
}

// ---------------------------------------------------------------------------
// 01 · Cover — Spectral Horizon (4 equal overprinting spot-ink circles)
// ---------------------------------------------------------------------------
function renderCover(d) {
  const en = d.en;
  const title = reportTitle(en, 'proof', d.presets);
  const cy = 836,
    r = 162,
    step = 192;
  const x0 = 540 - step * 1.5;
  const discs = [
    { id: 'vermilion', cx: x0, col: P.red },
    { id: 'marigold', cx: x0 + step, col: P.yellow },
    { id: 'kelly', cx: x0 + step * 2, col: P.green },
    { id: 'cerulean', cx: x0 + step * 3, col: P.blue },
  ];
  const circles = discs
    .map(
      (c) =>
        `<circle data-part="disc-${c.id}" cx="${fix(c.cx)}" cy="${cy}" r="${r}" fill="${c.col}" style="mix-blend-mode:multiply"/>`,
    )
    .join('');

  const body =
    `<text data-part="year" x="84" y="250" font-family="PosterDisplay, PosterSC" font-size="188" letter-spacing="-7" fill="${P.ink}">${esc(d.year)}</text>` +
    `<text data-part="title" x="90" y="334" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(title, en ? 48 : 52, 900)}" letter-spacing="${en ? 0.5 : 1.8}" fill="${P.ink}">${esc(title)}</text>` +
    `<g data-part="spectral-horizon" style="isolation:isolate">${circles}</g>` +
    footerColophon(null);

  return wrapSVG(body, title + ' ' + d.year);
}

// ---------------------------------------------------------------------------
// 02 · Days Together — Seasonal Punch-Bar Calendar Matrix
// ---------------------------------------------------------------------------
function renderDays(d, item, tCopy) {
  const en = d.en;
  const kicker = tCopy('days.youChattedWithYourAgent');
  const daysStr = String(d.days);
  const unitStr = tCopy('days.unit', { plural: d.days === 1 ? '' : 's' });
  const numSize = 148;
  const unitX = fix(84 + measureUnits(daysStr, true) * numSize * 0.94 + 14);
  const summaryStr = tCopy('days.summary', {
    messages: d.messages,
    plural: d.total === 1 ? '' : 's',
    longest: d.longest,
    days: d.longest === 1 ? '' : 's',
  });

  const peaks = item.peaks || [],
    peak = peaks[0];
  const peakLabel = !peak
    ? tCopy('days.fewerToMore')
    : (peaks.length > 1
        ? peaks.length + tCopy('days.daysTied')
        : tCopy('days.peak') + peak.day.slice(5).replace('-', '.')) +
      ' · ' +
      fmt(peak.count) +
      tCopy('days.msgs');

  const quarterInk = (m) => [P.blue, P.green, P.yellow, P.red][Math.floor((m - 1) / 3)];
  const dayX = (day) => 190 + (day - 1) * 26.2;
  const barW = 16,
    maxBarH = 38,
    topBaseY = 468,
    rowStep = 55;

  let labels = [1, 5, 10, 15, 20, 25, 31]
    .map(
      (day) =>
        `<text x="${fix(dayX(day) + barW / 2)}" y="408" text-anchor="middle" font-family="PosterMono, PosterLight" font-size="20" fill="${P.faint}">${pad(day)}</text>`,
    )
    .join('');

  let bars = '';
  for (let m = 1; m <= 12; m++) {
    const baseY = topBaseY + (m - 1) * rowStep;
    const ink = quarterInk(m);
    labels += `<text x="90" y="${fix(baseY - 3)}" font-family="PosterMono, PosterLight" font-size="22" fill="${P.muted}">${en ? EN_MONTHS[m - 1] : pad(m) + ' 月'}</text>`;
    const lastDay = new Date(Date.UTC(+d.year, m, 0)).getUTCDate();
    for (let day = 1; day <= lastDay; day++) {
      const date = d.year + '-' + pad(m) + '-' + pad(day);
      const count = d.daily[date] || 0;
      const x = dayX(day);
      if (date > d.through) {
        bars += `<rect x="${fix(x + 4)}" y="${fix(baseY - 2)}" width="8" height="2" fill="${P.ghost}" opacity="0.55"/>`;
      } else if (!count) {
        bars += `<rect x="${fix(x)}" y="${fix(baseY - 3)}" width="${barW}" height="3" fill="${P.ghost}"/>`;
      } else {
        const isPeak = peak && count === peak.count;
        const h = Math.max(7, Math.round(7 + Math.sqrt(count / Math.max(1, d.peak)) * (maxBarH - 7)));
        bars += `<rect x="${fix(x)}" y="${fix(baseY - h)}" width="${barW}" height="${h}" fill="${isPeak ? P.ink : ink}"/>`;
        if (isPeak) bars += `<circle cx="${fix(x + barW / 2)}" cy="${fix(baseY - h - 9)}" r="4.5" fill="${P.red}"/>`;
      }
    }
  }

  const qLabels = ['Q1', 'Q2', 'Q3', 'Q4'];
  const qCols = [P.blue, P.green, P.yellow, P.red];
  const legend =
    `<g data-part="calendar-legend">` +
    qLabels
      .map(
        (q, i) =>
          `<rect x="${90 + i * 74}" y="1152" width="16" height="16" fill="${qCols[i]}"/>` +
          `<text x="${114 + i * 74}" y="1167" font-family="PosterMono, PosterLight" font-size="20" fill="${P.muted}">${q}</text>`,
      )
      .join('') +
    `<text x="990" y="1166" text-anchor="end" font-family="PosterMono, PosterLight" font-size="${fitSize(peakLabel, 25, 560)}" fill="${P.ink}">${esc(peakLabel)}</text>` +
    `</g>`;

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="190" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(kicker, 38, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(kicker)}</text>` +
    `<text data-part="hero-days" x="84" y="332" font-family="PosterDisplay, PosterSC" font-size="${numSize}" letter-spacing="-5" fill="${P.ink}">${esc(daysStr)}</text>` +
    `<text data-part="hero-unit" x="${unitX}" y="328" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${en ? 52 : 66}" fill="${P.red}">${esc(unitStr)}</text>` +
    `<g data-part="calendar-punch-bars">${labels}${bars}</g>` +
    legend +
    `<text data-part="summary-line" x="90" y="1256" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(summaryStr, 38, 900)}" letter-spacing="${en ? 0.1 : 0.8}" fill="${P.ink}">${esc(summaryStr)}</text>` +
    footerColophon(item.number, item.total);

  return wrapSVG(body, kicker);
}

// ---------------------------------------------------------------------------
// 03 · Token Usage — 4-Color Pen-Plotter Open Book
// ---------------------------------------------------------------------------
function renderUsage(d, item, tCopy) {
  const en = d.en;
  const b = d.billing;
  const title = b.audit ? 'CC Switch' : tCopy('usage.tokensThisYear');
  const total =
    b.tokens || (b.audit ? b.audit + tCopy('usage.channels') : tCopy('usage.usageUnavailable'));
  const isLatin = /^[ -~]+$/.test(total);
  const heroSize = fitSize(total, isLatin ? 134 : 112, 900, isLatin, isLatin ? -4 : -1);

  const cx = 540,
    topSpineY = 550,
    botSpineY = 900;
  const colors = [P.blue, P.green, P.yellow, P.red];
  let lines = '';
  const layers = 16;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const col = colors[Math.min(3, Math.floor(t * 4))];
    const sw = i === 0 || i === layers - 1 ? 2.5 : 2.0;
    const halfW = 448 - t * 48;
    const lift = t * 58;
    const arch = 14 + Math.pow(t, 1.15) * 62;
    const tySpine = topSpineY - lift * 0.24;
    const bySpine = botSpineY - lift * 0.44;
    const lx = cx - halfW,
      rx = cx + halfW;
    const tyOuter = tySpine - arch * 0.34;
    const byOuter = bySpine - arch * 0.34;
    const lCtrl1X = cx - halfW * 0.36,
      lCtrl2X = cx - halfW * 0.74;
    const rCtrl1X = cx + halfW * 0.36,
      rCtrl2X = cx + halfW * 0.74;

    const topLeft = `M${cx} ${fix(tySpine)}C${fix(lCtrl1X)} ${fix(tySpine - arch)} ${fix(lCtrl2X)} ${fix(tyOuter - arch * 0.45)} ${fix(lx)} ${fix(tyOuter)}`;
    const botLeft = `L${fix(lx)} ${fix(byOuter)}C${fix(lCtrl2X)} ${fix(byOuter - arch * 0.45)} ${fix(lCtrl1X)} ${fix(bySpine - arch)} ${cx} ${fix(bySpine)}`;
    const topRight = `M${cx} ${fix(tySpine)}C${fix(rCtrl1X)} ${fix(tySpine - arch)} ${fix(rCtrl2X)} ${fix(tyOuter - arch * 0.45)} ${fix(rx)} ${fix(tyOuter)}`;
    const botRight = `L${fix(rx)} ${fix(byOuter)}C${fix(rCtrl2X)} ${fix(byOuter - arch * 0.45)} ${fix(rCtrl1X)} ${fix(bySpine - arch)} ${cx} ${fix(bySpine)}`;

    if (i === 0 || i === layers - 1 || i % 3 === 0) {
      lines += `<path d="${topLeft}${botLeft}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="0.88" style="mix-blend-mode:multiply"/>`;
      lines += `<path d="${topRight}${botRight}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="0.88" style="mix-blend-mode:multiply"/>`;
    } else {
      lines += `<path d="M${fix(lx)} ${fix(tyOuter)}L${fix(lx)} ${fix(byOuter)}C${fix(lCtrl2X)} ${fix(byOuter - arch * 0.45)} ${fix(lCtrl1X)} ${fix(bySpine - arch)} ${cx} ${fix(bySpine)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" opacity="0.82" style="mix-blend-mode:multiply"/>`;
      lines += `<path d="M${fix(rx)} ${fix(tyOuter)}L${fix(rx)} ${fix(byOuter)}C${fix(rCtrl2X)} ${fix(byOuter - arch * 0.45)} ${fix(rCtrl1X)} ${fix(bySpine - arch)} ${cx} ${fix(bySpine)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" opacity="0.82" style="mix-blend-mode:multiply"/>`;
    }
  }

  const ty = topSpineY - 58 * 0.24;
  const by = botSpineY - 58 * 0.44;
  lines += `<path d="M${cx} ${fix(ty)}V${fix(by)}" fill="none" stroke="${P.red}" stroke-width="2.4" stroke-linecap="round" style="mix-blend-mode:multiply"/>`;

  const turns = [
    { dir: -1, span: 315, c1y: 74, c2y: 68, endY: 50, col: P.red },
    { dir: -1, span: 225, c1y: 86, c2y: 82, endY: 68, col: P.yellow },
    { dir: 1, span: 225, c1y: 86, c2y: 82, endY: 68, col: P.green },
    { dir: 1, span: 315, c1y: 74, c2y: 68, endY: 50, col: P.blue },
  ];
  for (const p of turns) {
    const ex = cx + p.dir * p.span;
    const tey = ty - p.endY,
      bey = by - p.endY;
    const c1x = cx + p.dir * p.span * 0.36;
    const c2x = cx + p.dir * p.span * 0.74;
    const dPath =
      `M${cx} ${fix(ty)}C${fix(c1x)} ${fix(ty - p.c1y)} ${fix(c2x)} ${fix(ty - p.c2y)} ${fix(ex)} ${fix(tey)}` +
      `L${fix(ex)} ${fix(bey)}C${fix(c2x)} ${fix(by - p.c2y)} ${fix(c1x)} ${fix(by - p.c1y)} ${cx} ${fix(by)}`;
    lines += `<path d="${dPath}" fill="none" stroke="${p.col}" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" opacity="0.9" style="mix-blend-mode:multiply"/>`;
  }

  const price = b.money ? tCopy('usage.estimatedAPICost') + b.money : '';
  const paid = b.paid ? tCopy('usage.confirmedPaid') + '   ' + b.paid : '';

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(title, 38, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(title)}</text>` +
    `<text data-part="hero-tokens" x="84" y="330" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${heroSize}" letter-spacing="${isLatin ? -4 : -1}" fill="${P.ink}">${esc(total)}</text>` +
    `<g data-part="plotter-open-book" style="isolation:isolate">${lines}</g>` +
    (b.books
      ? `<text data-part="books-equivalent" x="90" y="1096" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(b.books, en ? 48 : 52, 900)}" letter-spacing="${en ? 0.2 : 1.2}" fill="${P.ink}">${esc(b.books)}</text>`
      : '') +
    (price
      ? `<text data-part="api-estimate" x="90" y="1168" font-family="${en ? 'PosterMono, PosterLight' : 'PosterLight, PosterMono'}" font-size="${fitSize(price, 34, 900)}" letter-spacing="0.4" fill="${P.muted}">${esc(price)}</text>`
      : '') +
    (paid
      ? `<text data-part="confirmed-paid" x="90" y="1234" font-family="PosterMono, PosterLight" font-size="${fitSize(paid, 28, 900)}" fill="${P.faint}">${esc(paid)}</text>`
      : '') +
    footerColophon(item.number, item.total);

  return wrapSVG(body, title);
}

// ---------------------------------------------------------------------------
// 04 · Models by Month — Winding Ascending Opaque Orbits
// ---------------------------------------------------------------------------
function renderModels(d, item, tCopy) {
  const en = d.en;
  const { annual, legend } = d.models;
  const months = d.models.months.map((m) => ({ ...m, total: m.known }));
  const active = months.filter((m) => m.total);
  const single = active.length === 1;
  const modelLabel = (name) => (name === 'Gemini' ? tCopy('models.geminiFamily') : name);
  const keys = legend.map((name, i) => [modelLabel(name), i]);
  if (annual.other) keys.push([tCopy('models.other'), 4]);
  const title =
    modelLabel(item.lead) ||
    (annual.status === 'tie'
      ? tCopy('models.aTie')
      : single
        ? tCopy('models.modelMix')
        : tCopy('models.monthByMonth'));
  const isLatin = /^[ -~]+$/.test(title);
  const heroSize = fitSize(title, isLatin ? 120 : 108, 900, isLatin, isLatin ? -3 : 0);

  const slots = [
    { id: 'vermilion', cx: 356, cy: 986, r: 74, col: P.red },
    { id: 'marigold', cx: 490, cy: 922, r: 98, col: P.yellow },
    { id: 'kelly', cx: 394, cy: 774, r: 132, col: P.green },
    { id: 'cerulean', cx: 606, cy: 608, r: 178, col: P.blue },
  ];
  const circles = slots
    .map((s) => `<circle data-part="orbit-${s.id}" cx="${s.cx}" cy="${s.cy}" r="${s.r}" fill="${s.col}"/>`)
    .join('');

  const rankInks = [P.blue, P.green, P.yellow, P.red, P.faint];
  let subtitle = '';
  let legendItems = '';

  if (single) {
    const m = active[0];
    const unit = item.unit === 'messages' ? tCopy('models.yourMessages') : tCopy('models.tokens');
    const subStr = pad(m.month) + tCopy('models.unit', { year: d.year }) + unit;
    subtitle = `<text data-part="models-single-month" x="90" y="388" font-family="PosterMono, PosterLight" font-size="${fitSize(subStr, 26, 900)}" fill="${P.muted}">${esc(subStr)}</text>`;
    const vals = [...m.values];
    vals[4] = m.other;
    legendItems = keys
      .slice(0, 4)
      .map(([name, k], idx) => {
        const col = idx % 2,
          row = Math.floor(idx / 2);
        const x = 90 + col * 460;
        const y = 1138 + row * 56;
        const pct = percent(vals[k] || 0, m.total);
        return (
          `<circle cx="${x + 8}" cy="${y - 9}" r="8" fill="${rankInks[idx]}"/>` +
          `<text x="${x + 28}" y="${y}" font-family="${/\p{Script=Han}/u.test(name) ? 'PosterSC, PosterGrotesk' : 'PosterGrotesk, PosterSC'}" font-size="${fitSize(name, 30, 290)}" fill="${idx === 0 ? P.ink : P.muted}">${esc(name)}</text>` +
          `<text x="${x + 424}" y="${y}" text-anchor="end" font-family="PosterMono, PosterLight" font-size="25" fill="${P.muted}">${esc(pct)}</text>`
        );
      })
      .join('');
  } else {
    legendItems = keys
      .slice(0, 5)
      .map(([name], idx) => {
        const col = idx % 2,
          row = Math.floor(idx / 2);
        const x = 90 + col * 460;
        const y = (keys.length > 4 ? 1110 : 1138) + row * 54;
        return (
          `<circle cx="${x + 8}" cy="${y - 9}" r="8" fill="${rankInks[idx % rankInks.length]}"/>` +
          `<text x="${x + 28}" y="${y}" font-family="${/\p{Script=Han}/u.test(name) ? 'PosterSC, PosterGrotesk' : 'PosterGrotesk, PosterSC'}" font-size="${fitSize(name, 30, 390)}" fill="${idx === 0 ? P.ink : P.muted}">${esc(name)}</text>`
        );
      })
      .join('');
  }

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(item.title, 38, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(item.title)}</text>` +
    `<text data-part="hero-model" x="84" y="328" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${heroSize}" letter-spacing="${isLatin ? -3 : 0}" fill="${P.ink}">${esc(title)}</text>` +
    subtitle +
    `<g data-part="winding-ascending-orbits">${circles}</g>` +
    `<g data-part="model-names-minimal">${legendItems}</g>` +
    footerColophon(item.number, item.total);

  return wrapSVG(body, item.title);
}

// ---------------------------------------------------------------------------
// 05 · Agent Activity / Work — Pure Solid Bauhaus Color Columns
// ---------------------------------------------------------------------------
function renderWork(d, item, tCopy) {
  const en = d.en;
  const isCalls = item.unit === 'calls';
  const heroStr = isCalls
    ? fmt(item.n) + tCopy('work.calls', { plural: item.n === 1 ? '' : 's' })
    : fmt(item.tokens) + ' Tokens';
  const isLatin = /^[ -~]+$/.test(heroStr);
  const heroSize = fitSize(heroStr, isLatin ? 104 : 102, 900, isLatin, isLatin ? -3 : -1);

  let centerArt = '';
  if (isCalls) {
    const rows = item.rows || [];
    const maxN = rows[0]?.[1] || 1;
    const count = rows.length;
    const gap = 36;
    const colW = (900 - Math.max(0, count - 1) * gap) / Math.max(1, count);
    const baseY = 1094,
      maxH = 510;
    const colInks = [P.red, P.yellow, P.blue];

    centerArt =
      `<g data-part="solid-color-columns">` +
      rows
        .map(([name, n], i) => {
          const x = 90 + i * (colW + gap);
          const col = colInks[i % colInks.length];
          const h = Math.max(48, Math.round((n / maxN) * maxH));
          const topY = baseY - h;
          const countStr = fmt(n) + tCopy('work.times', { plural: n === 1 ? '' : 's' });
          return (
            `<text x="${fix(x)}" y="${fix(topY - 20)}" font-family="PosterMono, PosterLight" font-size="${fitSize(countStr, 26, colW)}" fill="${P.muted}">${esc(countStr)}</text>` +
            `<rect data-part="work-col-${i}" x="${fix(x)}" y="${fix(topY)}" width="${fix(colW)}" height="${h}" fill="${col}"/>` +
            `<text x="${fix(x)}" y="${baseY + 58}" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(name, 34, colW)}" fill="${P.ink}">${esc(name)}</text>` +
            `<text x="${fix(x)}" y="${baseY + 96}" font-family="PosterMono, PosterLight" font-size="20" fill="${P.faint}">${pad(i + 1)}</text>`
          );
        })
        .join('') +
      `</g>`;
  } else {
    // Subagent token share mode: 2 bold solid Bauhaus blocks comparing subagent tokens vs known role tokens
    const ratio = item.known ? Math.min(1, item.tokens / item.known) : 1;
    const pct = percent(item.tokens, item.known || item.tokens);
    const baseY = 1044,
      maxH = 440,
      colW = 426;
    const subH = Math.max(64, Math.round(ratio * maxH));
    centerArt =
      `<g data-part="subagent-token-columns">` +
      `<text x="90" y="${baseY - subH - 22}" font-family="PosterDisplay, PosterSC" font-size="56" letter-spacing="-2" fill="${P.red}">${esc(pct)}</text>` +
      `<rect x="90" y="${baseY - subH}" width="${colW}" height="${subH}" fill="${P.red}"/>` +
      `<text x="90" y="${baseY + 54}" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(tCopy('work.subagentsUsed'), 34, colW)}" fill="${P.ink}">${esc(tCopy('work.subagentsUsed'))}</text>` +
      `<text x="564" y="${baseY - maxH - 22}" font-family="PosterMono, PosterLight" font-size="28" fill="${P.muted}">${esc(fmt(item.known))}</text>` +
      `<rect x="564" y="${baseY - maxH}" width="${colW}" height="${maxH}" fill="${P.blue}"/>` +
      `<text x="564" y="${baseY + 54}" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(tCopy('work.tokensWithARecordedRole'), 34, colW)}" fill="${P.muted}">${esc(tCopy('work.tokensWithARecordedRole'))}</text>` +
      `</g>`;
  }

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(item.title, 38, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(item.title)}</text>` +
    `<text data-part="hero-work" x="84" y="328" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${heroSize}" letter-spacing="${isLatin ? -3 : -1}" fill="${P.ink}">${esc(heroStr)}</text>` +
    centerArt +
    footerColophon(item.number, item.total);

  return wrapSVG(body, item.title);
}

// ---------------------------------------------------------------------------
// 06 · Message Times / Rhythm — Proportional Weekday Discs + 24h Chromatic Array
// ---------------------------------------------------------------------------
function renderRhythm(d, item, tCopy) {
  const en = d.en;
  const week = en
    ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    : Array.from('一二三四五六日', (v) => '周' + v);
  const peaks = (arr) => arr.flatMap((v, k) => (v === Math.max(...arr) ? [k] : []));
  const peakDays = peaks(d.weekdays);
  const peakHours = peaks(d.hourly);
  const topDayStr =
    peakDays.length > 3
      ? tCopy('rhythm.daysTied', { length: peakDays.length })
      : peakDays.map((n) => week[n]).join(' / ');
  const hourStr = pad(peakHours[0]) + ':00–' + pad((peakHours[0] + 1) % 24) + ':00';
  const peakHourTitle = peakHours.length > 1 ? tCopy('rhythm.aPeakHour') : tCopy('rhythm.dailyPeakHour');
  const kicker = tCopy('rhythm.yourBusiestDayWithYour');
  const isLatin = /^[ -~]+$/.test(topDayStr);
  const heroSize = fitSize(topDayStr, isLatin ? 118 : 112, 900, isLatin, isLatin ? -3 : 0);

  const wMax = Math.max(...d.weekdays, 1);
  const wMin = Math.min(...d.weekdays);
  const discY = 556,
    maxR = 64,
    minR = 34;
  const stepX = (932 - 148) / 6;

  let weekDiscs = '';
  d.weekdays.forEach((val, i) => {
    const cx = 148 + i * stepX;
    const isPeak = val > 0 && val === wMax;
    const ratio = wMax > wMin ? (val - wMin) / (wMax - wMin) : 1;
    const r = val ? fix(minR + Math.sqrt(ratio) * (maxR - minR)) : 12;
    const col = isPeak ? P.red : i >= 5 ? P.yellow : i < 3 ? P.blue : P.green;
    weekDiscs +=
      `<text x="${fix(cx)}" y="${fix(discY - maxR - 20)}" text-anchor="middle" font-family="PosterMono, PosterLight" font-size="22" fill="${isPeak ? P.red : P.faint}">${esc(fmt(val))}</text>` +
      `<circle cx="${fix(cx)}" cy="${discY}" r="${r}" fill="${col}"/>` +
      `<text x="${fix(cx)}" y="${fix(discY + maxR + 42)}" text-anchor="middle" font-family="${en ? 'PosterMono, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="25" fill="${isPeak ? P.red : P.muted}">${esc(week[i])}</text>`;
  });

  const hMax = Math.max(...d.hourly, 1);
  const hBaseY = 1212,
    hMaxH = 228,
    hColW = 28;
  const hGap = (900 - 24 * hColW) / 23;
  const hourHeader =
    `<text x="90" y="810" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(peakHourTitle, 34, 900)}" fill="${P.muted}">${esc(peakHourTitle)}</text>` +
    `<text x="86" y="906" font-family="PosterDisplay, PosterSC" font-size="78" letter-spacing="-3" fill="${P.ink}">${esc(hourStr)}</text>`;

  let hourCols = '';
  d.hourly.forEach((val, h) => {
    const x = 90 + h * (hColW + hGap);
    const cx = x + hColW / 2;
    const isPeak = val > 0 && val === hMax;
    const bh = val ? Math.max(12, Math.round((val / hMax) * hMaxH)) : 0;
    const col = isPeak ? P.red : h >= 6 && h < 12 ? P.yellow : h >= 12 && h < 18 ? P.green : P.blue;
    hourCols +=
      bh > 0
        ? `<rect x="${fix(x)}" y="${fix(hBaseY - bh)}" width="${hColW}" height="${bh}" fill="${col}"/>`
        : `<rect x="${fix(x)}" y="${hBaseY - 3}" width="${hColW}" height="3" fill="${P.ghost}"/>`;
    if (h % 3 === 0 || isPeak) {
      const peakNear = d.hourly.some((v2, h2) => v2 === hMax && Math.abs(h2 - h) === 1);
      if (isPeak || !peakNear) {
        hourCols += `<text x="${fix(cx)}" y="${hBaseY + 38}" text-anchor="middle" font-family="PosterMono, PosterLight" font-size="20" fill="${isPeak ? P.red : P.faint}">${pad(h)}</text>`;
      }
    }
  });

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(kicker, 38, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(kicker)}</text>` +
    `<text data-part="hero-day" x="84" y="328" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${heroSize}" letter-spacing="${isLatin ? -3 : 0}" fill="${P.ink}">${esc(topDayStr)}</text>` +
    `<g data-part="weekday-proportional-discs">${weekDiscs}</g>` +
    `<g data-part="hourly-daynight-spectrum">${hourHeader}${hourCols}</g>` +
    footerColophon(item.number, item.total);

  return wrapSVG(body, kicker);
}

// ---------------------------------------------------------------------------
// 07 · Typing / What You Wrote — 1970s Olivetti 4-Color Tactile Key Matrix
// ---------------------------------------------------------------------------
function renderTyping(d, item, tCopy) {
  const en = d.en;
  const heroStr = fmt(item.characters) + tCopy('typing.characters');
  const longestStr = tCopy('typing.theLongestHadCharacters', { max: fmt(item.max) });
  const isLatin = /^[ -~]+$/.test(heroStr);
  const heroSize = fitSize(heroStr, isLatin ? 102 : 104, 900, isLatin, isLatin ? -3 : -1);

  const keySize = 72,
    keyGap = 20,
    step = keySize + keyGap;
  const rowsSpec = [
    { count: 10, offsetX: 0, colors: [P.blue, P.blue, P.ghost, P.yellow, P.yellow, P.ghost, P.green, P.green, P.ghost, P.red] },
    { count: 9, offsetX: step / 2, colors: [P.ghost, P.red, P.red, P.ghost, P.blue, P.yellow, P.ghost, P.green, P.red] },
    { count: 8, offsetX: step, colors: [P.yellow, P.ghost, P.green, P.blue, P.blue, P.ghost, P.yellow, P.ghost] },
  ];
  const kbStartX = 90,
    kbStartY = 548;
  let keys = '';
  rowsSpec.forEach((row, rIdx) => {
    const y = kbStartY + rIdx * step;
    for (let k = 0; k < row.count; k++) {
      const x = kbStartX + row.offsetX + k * step;
      const col = row.colors[k];
      keys += `<rect x="${fix(x)}" y="${fix(y)}" width="${keySize}" height="${keySize}" rx="13" fill="${col}" opacity="${col === P.ghost ? 0.62 : 1}"/>`;
    }
  });
  keys += `<rect x="274" y="${kbStartY + 3 * step + 6}" width="532" height="66" rx="14" fill="${P.ink}"/>`;

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(item.title, 38, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(item.title)}</text>` +
    `<text data-part="hero-typing" x="84" y="328" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${heroSize}" letter-spacing="${isLatin ? -3 : -1}" fill="${P.ink}">${esc(heroStr)}</text>` +
    `<g data-part="olivetti-key-matrix">${keys}</g>` +
    `<text data-part="longest-line" x="90" y="1168" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(longestStr, 42, 900)}" fill="${P.ink}">${esc(longestStr)}</text>` +
    footerColophon(item.number, item.total);

  return wrapSVG(body, item.title);
}

// ---------------------------------------------------------------------------
// 08 · Thread Span — Opposing Red & Blue Suns with 3-Wave Reunion Bridge
// ---------------------------------------------------------------------------
function renderThread(d, item, tCopy) {
  const en = d.en;
  const t = d.thread;
  const days = t.span > 1;
  const dateFmt = (s) => s.slice(5).replace('-', '.');
  const first = days ? dateFmt(t.first) : t.start;
  const last = days ? dateFmt(t.last) : t.end;
  const kicker = days ? tCopy('thread.yourLongestThreadByTime') : tCopy('thread.yourThreadWithTheMost');
  const summary = days
    ? tCopy('thread.messagesOnDifferentDays', { length: t.days.length, messages: fmt(t.messages) })
    : tCopy('thread.fromTheFirstMessageTo');
  const heroVal = fmt(days ? t.span : t.messages);
  const unitVal = days ? tCopy('thread.days') : tCopy('thread.messages');
  const numSize = 148;
  const unitX = fix(84 + measureUnits(heroVal, true) * numSize * 0.94 + 14);
  const singleDayDate = !days
    ? `<text data-part="thread-single-date" x="90" y="392" font-family="PosterMono, PosterLight" font-size="28" fill="${P.muted}">${esc(dateFmt(t.first))}</text>`
    : '';

  const r = 132,
    ly = 742,
    lx = 90 + r,
    rx = 990 - r;
  const bridges = [
    { dy: -52, amp: 46, col: P.yellow, sw: 2.4 },
    { dy: 0, amp: -36, col: P.green, sw: 2.6 },
    { dy: 52, amp: 42, col: P.blue, sw: 2.4 },
  ];
  const bridgePaths = bridges
    .map((b) => {
      const y0 = ly + b.dy;
      const dPath = `M${lx} ${y0}C${fix(lx + 210)} ${fix(y0 - b.amp)} ${fix(rx - 210)} ${fix(y0 + b.amp)} ${rx} ${y0}`;
      return `<path d="${dPath}" fill="none" stroke="${b.col}" stroke-width="${b.sw}" stroke-linecap="round" style="mix-blend-mode:multiply"/>`;
    })
    .join('');

  let nodes = '';
  if (days && t.span > 1) {
    const activeOffsets = t.days.map((day) => (Date.parse(day) - Date.parse(t.first)) / 86400000);
    const p0x = lx,
      p1x = lx + 210,
      p2x = rx - 210,
      p3x = rx;
    const cubic = (a, b, c, dd, u) => {
      const m = 1 - u;
      return m * m * m * a + 3 * m * m * u * b + 3 * m * u * u * c + u * u * u * dd;
    };
    activeOffsets.forEach((off, idx) => {
      const f = off / (t.span - 1);
      const u = 0.255 + f * 0.49;
      const b = bridges[idx % bridges.length];
      const y0 = ly + b.dy;
      const nx = cubic(p0x, p1x, p2x, p3x, u);
      const ny = cubic(y0, y0 - b.amp, y0 + b.amp, y0, u);
      nodes += `<circle cx="${fix(nx)}" cy="${fix(ny)}" r="7.5" fill="${b.col}"/>`;
    });
  }

  const suns =
    `<circle data-part="start-sun" cx="${lx}" cy="${ly}" r="${r}" fill="${P.red}"/>` +
    `<circle data-part="end-sun" cx="${rx}" cy="${ly}" r="${r}" fill="${P.blue}"/>` +
    `<text x="${lx}" y="${ly + r + 58}" text-anchor="middle" font-family="PosterMono, PosterLight" font-size="34" fill="${P.red}">${esc(first)}</text>` +
    `<text x="${rx}" y="${ly + r + 58}" text-anchor="middle" font-family="PosterMono, PosterLight" font-size="34" fill="${P.blue}">${esc(last)}</text>`;

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="190" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(kicker, 38, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(kicker)}</text>` +
    `<text data-part="hero-span" x="84" y="332" font-family="PosterDisplay, PosterSC" font-size="${numSize}" letter-spacing="-5" fill="${P.ink}">${esc(heroVal)}</text>` +
    `<text data-part="hero-unit" x="${unitX}" y="328" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(unitVal, en ? 52 : 66, Math.max(180, 990 - unitX))}" fill="${P.red}">${esc(unitVal)}</text>` +
    singleDayDate +
    `<g data-part="two-suns-bridge"><g style="isolation:isolate">${bridgePaths}</g>${suns}${nodes}</g>` +
    `<text data-part="thread-summary" x="90" y="1190" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(summary, 42, 900)}" fill="${P.ink}">${esc(summary)}</text>` +
    footerColophon(item.number, item.total);

  return wrapSVG(body, kicker);
}

// ---------------------------------------------------------------------------
// 09 · Ways to Use AI — Swiss Concentric Quarter-Arc Fan
// ---------------------------------------------------------------------------
function renderUses(d, item, tCopy) {
  const en = d.en;
  const rows = item.rows.slice(0, 6);
  const n = item.rows.length;
  const kicker = tCopy('uses.thisYearYouFound');
  const heroStr = tCopy('uses.usesForAI', { n });
  const isLatin = /^[ -~]+$/.test(heroStr);
  const heroSize = fitSize(heroStr, isLatin ? 108 : 110, 900, isLatin, isLatin ? -3 : -1);
  const threadStr = (c) => fmt(c) + tCopy('uses.threads');

  const maxS = rows[0]?.sessions || 1;
  const cx = 430,
    cy = 1078,
    thick = 50,
    step = 76,
    outerMidR = 535;
  const arcInks = [P.red, P.yellow, P.green, P.blue, P.red, P.yellow];

  let arcs = '';
  let labels = '';
  rows.forEach(({ label: name, sessions }, i) => {
    const r = outerMidR - i * step;
    const ink = arcInks[i % arcInks.length];
    const frac = sessions / maxS;
    const deg = 28 + 62 * Math.pow(frac, 0.72);
    const rad = ((-90 + deg) * Math.PI) / 180;
    const sy = cy - r;
    const ex = cx + r * Math.cos(rad);
    const ey = cy + r * Math.sin(rad);
    arcs += `<path data-part="use-arc-${i}" d="M${cx} ${fix(sy)}A${r} ${r} 0 0 1 ${fix(ex)} ${fix(ey)}" fill="none" stroke="${ink}" stroke-width="${thick}" stroke-linecap="butt"/>`;
    labels +=
      `<text x="396" y="${fix(sy + 1)}" text-anchor="end" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(name, 33, 304)}" fill="${P.ink}">${esc(name)}</text>` +
      `<text x="396" y="${fix(sy + 26)}" text-anchor="end" font-family="PosterMono, PosterLight" font-size="20" fill="${P.muted}">${esc(threadStr(sessions))}</text>`;
  });

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(kicker, 38, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(kicker)}</text>` +
    `<text data-part="hero-uses" x="84" y="330" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${heroSize}" letter-spacing="${isLatin ? -3 : -1}" fill="${P.ink}">${esc(heroStr)}</text>` +
    `<g data-part="swiss-quarter-arcs">${arcs}</g>` +
    `<g data-part="swiss-arc-labels">${labels}</g>` +
    footerColophon(item.number, item.total);

  return wrapSVG(body, kicker);
}

// ---------------------------------------------------------------------------
// 10 · Working With You / Direction — 70s Concentric Target + Solid Columns
// ---------------------------------------------------------------------------
function renderDirection(d, item, tCopy) {
  const en = d.en;
  const tie = item.rows[0].sessions === item.rows[1]?.sessions;
  const heroStr = tie ? tCopy('direction.aFewThings') : item.reminder;
  const isLatin = /^[ -~]+$/.test(heroStr);
  const heroSize = fitSize(heroStr, 84, 900, isLatin, isLatin ? -2 : 0);
  const threadStr = (c) => fmt(c) + tCopy('direction.threads');

  const cx = 540,
    cy = 626;
  const rings = [
    { r: 196, col: P.blue },
    { r: 152, col: P.paper },
    { r: 144, col: P.green },
    { r: 100, col: P.paper },
    { r: 92, col: P.yellow },
    { r: 48, col: P.paper },
    { r: 40, col: P.red },
  ]
    .map((ring) => `<circle cx="${cx}" cy="${cy}" r="${ring.r}" fill="${ring.col}"/>`)
    .join('');

  const rows = item.rows;
  const maxS = rows[0]?.sessions || 1;
  const count = rows.length;
  const gap = 36;
  const colW = (900 - Math.max(0, count - 1) * gap) / Math.max(1, count);
  const baseY = 1144,
    maxH = 224;
  const colInks = [P.red, P.blue, P.green];

  const cols = rows
    .map((x, i) => {
      const bx = 90 + i * (colW + gap);
      const h = Math.max(44, Math.round((x.sessions / maxS) * maxH));
      const topY = baseY - h;
      const col = colInks[i % colInks.length];
      return (
        `<text x="${fix(bx)}" y="${fix(topY - 18)}" font-family="PosterMono, PosterLight" font-size="${fitSize(threadStr(x.sessions), 26, colW)}" fill="${P.muted}">${esc(threadStr(x.sessions))}</text>` +
        `<rect x="${fix(bx)}" y="${fix(topY)}" width="${fix(colW)}" height="${h}" fill="${col}"/>` +
        `<text x="${fix(bx)}" y="${baseY + 54}" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(x.label, 34, colW)}" fill="${P.ink}">${esc(x.label)}</text>`
      );
    })
    .join('');

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(item.title, 38, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(item.title)}</text>` +
    `<text data-part="hero-direction" x="84" y="324" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${heroSize}" letter-spacing="${isLatin ? -2 : 0}" fill="${P.ink}">${esc(heroStr)}</text>` +
    `<g data-part="pop-target-medallion">${rings}</g>` +
    `<g data-part="direction-columns">${cols}</g>` +
    footerColophon(item.number, item.total);

  return wrapSVG(body, item.title);
}

// ---------------------------------------------------------------------------
// 11 · Favorite Phrases — SYSTEM 1974 Carbon Punch-Bar Matrix + Adaptive List
// ---------------------------------------------------------------------------
function renderPhrases(d, item, tCopy) {
  const en = d.en;
  const dialects = d.dialects || [];
  const languages = dialects.some(([, count]) => count) ? dialects.length : 0;
  const rows = languages ? dialects : d.actions || [];
  const accents = [P.red, P.yellow, P.green, P.blue];

  // Branch A: Thank-you-only fallback
  if (!d.quote && item.thanks && !rows.length) {
    const kicker = item.title;
    const heroStr = tCopy('phrases.thankYou');
    const subStr = tCopy('phrases.youGaveThanksInMessages', { thanks: item.thanks });
    const isLatin = /^[ -~]+$/.test(heroStr);
    const body =
      runningTitle(d) +
      `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(kicker, 38, 900)}" fill="${P.muted}">${esc(kicker)}</text>` +
      `<text data-part="hero-phrases" x="84" y="334" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(heroStr, 118, 900, isLatin)}" fill="${P.ink}">${esc(heroStr)}</text>` +
      `<text data-part="phrases-thanks" x="90" y="760" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(subStr, 46, 900)}" fill="${P.red}">${esc(subStr)}</text>` +
      footerColophon(item.number, item.total);
    return wrapSVG(body, kicker);
  }

  // Branch B: Quote candidate or conversation-style fallback
  if (d.quote || !rows.length) {
    const kicker = tCopy('phrases.yourConversationStyle');
    const heroStr = d.phrase.title;
    const sub1 = d.phrase.caption;
    const sub2 = tCopy('phrases.messagesInThreads', { sessions: d.sessions, messages: d.messages });
    const isLatin = /^[ -~]+$/.test(heroStr);
    let decoBars = '';
    for (let i = 0; i < 12; i++) {
      const x = 90 + i * 78;
      const h = 52 + ((i * 37) % 128);
      decoBars += `<rect x="${x}" y="${884 - h}" width="32" height="${h}" fill="${i < 4 ? accents[i] : P.ink}" opacity="${i < 4 ? 1 : 0.85}"/>`;
    }
    const body =
      runningTitle(d) +
      `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(kicker, 38, 900)}" fill="${P.muted}">${esc(kicker)}</text>` +
      `<text data-part="hero-phrases" x="84" y="334" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(heroStr, 108, 900, isLatin)}" fill="${P.ink}">${esc(heroStr)}</text>` +
      `<g data-part="quote-carbon-bars">${decoBars}</g>` +
      `<text x="90" y="1020" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(sub1, 44, 900)}" fill="${P.ink}">${esc(sub1)}</text>` +
      `<text x="90" y="1096" font-family="PosterMono, PosterLight" font-size="${fitSize(sub2, 32, 900)}" fill="${P.red}">${esc(sub2)}</text>` +
      footerColophon(item.number, item.total);
    return wrapSVG(body, kicker);
  }

  // Branch C: Mastered 20 programming languages (or frequent actions fallback)
  const active = languages ? dialects.filter(([, c]) => c > 0) : rows.slice(0, 5);
  const hits = active.length;
  const kicker = languages
    ? d.year + tCopy('phrases.programmingLanguages')
    : tCopy('phrases.yourFrequentCommands');
  const heroStr = languages
    ? tCopy('phrases.youVeMasteredOf', { hits, languages })
    : tCopy('phrases.codeInPlainEnglish');
  const isLatin = /^[ -~]+$/.test(heroStr);
  const heroSize = fitSize(heroStr, isLatin ? 88 : 96, 900, isLatin, isLatin ? -2.5 : -1);
  const countStr = (n) => fmt(n) + (languages ? tCopy('phrases.unit') : tCopy('phrases.msgs'));

  const maxC = active[0]?.[1] || 1;
  const nActive = active.length;
  const compact = nActive > 5;
  const dense = nActive > 12;
  const totalBars = languages ? Math.min(20, dialects.length) : Math.max(5, active.length);
  const barW = languages ? 28 : 96;
  const gap = (900 - totalBars * barW) / Math.max(1, totalBars - 1);
  const baseY = dense ? 604 : compact ? 674 : 748;
  const minBarH = dense ? 74 : compact ? 92 : 138;
  const spanBarH = dense ? 108 : compact ? 142 : 168;

  let matrix = '';
  const sourceBars = languages ? dialects.slice(0, 20) : active;
  sourceBars.forEach(([, count], idx) => {
    const x = 90 + idx * (barW + gap);
    if (count > 0) {
      const h = Math.round(minBarH + Math.pow(count / maxC, 0.58) * spanBarH);
      const topY = baseY - h;
      const dotCol = accents[idx % accents.length];
      matrix += `<rect x="${fix(x)}" y="${fix(topY)}" width="${barW}" height="${h}" fill="${P.ink}"/>`;
      matrix += `<circle cx="${fix(x + barW / 2)}" cy="${fix(topY - 19)}" r="${compact ? 8.5 : 10}" fill="${dotCol}"/>`;
      if (!compact || idx === 0 || (idx + 1) % 2 === 0 || idx === nActive - 1) {
        matrix += `<text x="${fix(x + barW / 2)}" y="${baseY + 30}" text-anchor="middle" font-family="PosterMono, PosterLight" font-size="17" fill="${P.ink}">${pad(idx + 1)}</text>`;
      }
    } else {
      const h = (compact ? 32 : 42) + ((idx * 17) % 24);
      matrix += `<rect x="${fix(x)}" y="${fix(baseY - h)}" width="${barW}" height="${h}" fill="${P.ghost}" opacity="0.72"/>`;
      if ((idx + 1) % 5 === 0) {
        matrix += `<text x="${fix(x + barW / 2)}" y="${baseY + 30}" text-anchor="middle" font-family="PosterMono, PosterLight" font-size="17" fill="${P.faint}">${pad(idx + 1)}</text>`;
      }
    }
  });

  let list = '';
  if (!compact) {
    const stepY = nActive <= 4 ? 90 : 74;
    const startY = nActive <= 4 ? 884 : 856;
    list = active
      .map(([name, count], i) => {
        const y = startY + i * stepY;
        const col = accents[i % accents.length];
        return (
          `<rect x="90" y="${fix(y - 24)}" width="14" height="24" fill="${col}"/>` +
          `<text x="128" y="${fix(y)}" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(name, 38, 660)}" fill="${P.ink}">${esc(name)}</text>` +
          `<text x="990" y="${fix(y - 2)}" text-anchor="end" font-family="PosterMono, PosterLight" font-size="28" fill="${P.muted}">${esc(countStr(count))}</text>`
        );
      })
      .join('');
  } else {
    const rowsPerCol = Math.ceil(nActive / 2);
    const colW = 424,
      colGap = 52;
    const startY = dense ? 694 : 784;
    const stepY = dense ? 56 : Math.min(82, Math.floor(470 / Math.max(1, rowsPerCol)));
    const maxNameFont = dense ? 22 : 27;
    const countFont = dense ? 19 : 22;
    const tagH = dense ? 16 : 20;

    list = active
      .map(([name, count], i) => {
        const col = Math.floor(i / rowsPerCol);
        const row = i % rowsPerCol;
        const x = 90 + col * (colW + colGap);
        const y = startY + row * stepY;
        const colInk = accents[i % accents.length];
        return (
          `<rect x="${fix(x)}" y="${fix(y - tagH + 1)}" width="10" height="${tagH}" fill="${colInk}"/>` +
          `<text x="${fix(x + 24)}" y="${fix(y)}" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(name, maxNameFont, colW - 112)}" fill="${P.ink}">${esc(name)}</text>` +
          `<text x="${fix(x + colW)}" y="${fix(y - 1)}" text-anchor="end" font-family="PosterMono, PosterLight" font-size="${countFont}" fill="${P.muted}">${esc(countStr(count))}</text>`
        );
      })
      .join('');
  }

  const thanksLine =
    !languages && item.thanks
      ? `<text x="90" y="1264" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(tCopy('phrases.youAlsoGaveThanksIn', { thanks: item.thanks }), 30, 900)}" fill="${P.red}">${esc(tCopy('phrases.youAlsoGaveThanksIn', { thanks: item.thanks }))}</text>`
      : '';

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(kicker, 36, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(kicker)}</text>` +
    `<text data-part="hero-phrases" x="84" y="324" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${heroSize}" letter-spacing="${isLatin ? -2.5 : -1}" fill="${P.ink}">${esc(heroStr)}</text>` +
    `<g data-part="carbon-punch-matrix">${matrix}</g>` +
    `<g data-part="mastered-phrases-list">${list}</g>` +
    thanksLine +
    footerColophon(item.number, item.total);

  return wrapSVG(body, kicker);
}

// ---------------------------------------------------------------------------
// 12 · Courtesy — Cover-2B 4-Color Bauhaus Balance Scale
// ---------------------------------------------------------------------------
function renderCourtesy(d, item, tCopy) {
  const en = d.en;
  const dry = item.mode === 'dry';
  const kicker = tCopy('courtesy.heading');
  const heroStr = dry ? '“' + item.punchline + '”' : item.title;
  const isLatin = /^[ -~“”’]+$/.test(heroStr);
  const heroSize = fitSize(heroStr, dry ? (en ? 104 : 134) : 78, 900, isLatin, isLatin ? -3 : -1);

  const heroEl =
    dry && !en
      ? `<text data-part="hero-courtesy" x="78" y="346" dx="0 0 0 0 0 -0.16em" font-family="PosterSC, PosterGrotesk" font-size="${heroSize}" letter-spacing="-2" fill="${P.ink}">${esc(heroStr)}</text>`
      : `<text data-part="hero-courtesy" x="84" y="340" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${heroSize}" letter-spacing="${isLatin ? -3 : -1}" fill="${P.ink}">${esc(heroStr)}</text>`;

  const pivotX = 540,
    pivotY = 892,
    beamHalf = 398;
  const fulcrum = `<polygon points="${pivotX},${pivotY + 4} ${pivotX - 48},988 ${pivotX + 48},988" fill="${P.ink}"/>`;
  const lx = -beamHalf + 122,
    rx = beamHalf - 86;

  let centerArt = '';
  let bottomLine = '';

  if (item.windows) {
    const [w0, w1] = item.windows;
    const dateFmt = (s) => s.slice(5).replace('-', '.');
    const r0 = w0.hits / Math.max(1, w0.n);
    const r1 = w1.hits / Math.max(1, w1.n);
    const p0 = percent(w0.hits, w0.n);
    const p1 = percent(w1.hits, w1.n);
    const tilt = r1 >= r0 ? 11 : -11;
    const rad = (tilt * Math.PI) / 180;
    const leftH = Math.max(36, Math.round(40 + r0 * 140));
    const rightH = Math.max(36, Math.round(40 + r1 * 140));

    const lxW = pivotX + lx * Math.cos(rad),
      lyW = pivotY + lx * Math.sin(rad);
    const rxW = pivotX + rx * Math.cos(rad),
      ryW = pivotY + rx * Math.sin(rad);

    centerArt =
      `<g data-part="bauhaus-trend-scale">` +
      `<g transform="translate(${pivotX} ${pivotY}) rotate(${tilt})">` +
      `<rect x="${lx - 92}" y="${-10 - leftH}" width="184" height="${leftH}" fill="${P.blue}"/>` +
      `<rect x="${rx - 92}" y="${-10 - rightH}" width="184" height="${rightH}" fill="${P.red}"/>` +
      `<rect x="${-beamHalf}" y="-10" width="${beamHalf * 2}" height="10" fill="${P.ink}"/>` +
      `</g>` +
      fulcrum +
      `<circle cx="${pivotX}" cy="${pivotY}" r="8" fill="${P.paper}"/>` +
      `<text x="${fix(lxW)}" y="${fix(lyW + 62)}" text-anchor="middle" font-family="PosterDisplay, PosterSC" font-size="52" fill="${P.blue}">${esc(p0)}</text>` +
      `<text x="${fix(lxW)}" y="${fix(lyW + 102)}" text-anchor="middle" font-family="PosterMono, PosterLight" font-size="24" fill="${P.muted}">${esc(dateFmt(w0.start) + ' – ' + dateFmt(w0.end))}</text>` +
      `<text x="${fix(rxW)}" y="${fix(ryW + 62)}" text-anchor="middle" font-family="PosterDisplay, PosterSC" font-size="52" fill="${P.red}">${esc(p1)}</text>` +
      `<text x="${fix(rxW)}" y="${fix(ryW + 102)}" text-anchor="middle" font-family="PosterMono, PosterLight" font-size="24" fill="${P.muted}">${esc(dateFmt(w1.start) + ' – ' + dateFmt(w1.end))}</text>` +
      `</g>`;
  } else {
    const a = item.annual || { hits: 0, n: 1, thanks: 0 };
    const rate = percent(a.hits, a.n);
    const tilt = dry ? -14 : Math.max(-10, Math.min(8, Math.round((a.hits / Math.max(1, a.n) - 0.35) * 32)));
    const rad = (tilt * Math.PI) / 180;

    const leftLoad =
      `<rect x="${lx - 108}" y="-68" width="216" height="54" fill="${P.blue}"/>` +
      `<rect x="${lx - 82}" y="-128" width="164" height="50" fill="${P.green}"/>` +
      `<circle cx="${lx}" cy="-192" r="56" fill="${P.yellow}"/>`;
    const rightR = dry ? 11 : Math.max(18, Math.min(62, Math.round(24 + (a.hits / Math.max(1, a.n)) * 84)));
    const rightLoad = `<circle cx="${rx}" cy="${-10 - rightR - 8}" r="${rightR}" fill="${P.red}"/>`;

    const lxW = pivotX + lx * Math.cos(rad),
      lyW = pivotY + lx * Math.sin(rad);
    const rxW = pivotX + rx * Math.cos(rad),
      ryW = pivotY + rx * Math.sin(rad);

    const leftLabel = tCopy('courtesy.proofMessages', { count: fmt(a.n) });
    const rightLabel = dry
      ? tCopy('courtesy.proofThanks', { count: fmt(a.thanks ?? 0) })
      : rate;

    centerArt =
      `<g data-part="bauhaus-tilted-scale">` +
      `<g transform="translate(${pivotX} ${pivotY}) rotate(${tilt})">` +
      leftLoad +
      rightLoad +
      `<rect x="${-beamHalf}" y="-10" width="${beamHalf * 2}" height="10" fill="${P.ink}"/>` +
      `</g>` +
      fulcrum +
      `<circle cx="${pivotX}" cy="${pivotY}" r="8" fill="${P.paper}"/>` +
      `<text x="${fix(lxW)}" y="${fix(lyW + 54)}" text-anchor="middle" font-family="PosterMono, PosterLight" font-size="24" fill="${P.muted}">${esc(leftLabel)}</text>` +
      `<text x="${fix(rxW)}" y="${fix(ryW - rightR * 2 - 34)}" text-anchor="middle" font-family="${dry ? 'PosterMono, PosterLight' : 'PosterDisplay, PosterSC'}" font-size="${dry ? 24 : 46}" fill="${P.red}">${esc(rightLabel)}</text>` +
      `</g>`;

    const summary = dry
      ? (en ? '' : tCopy('courtesy.prefix') + ' ') +
        rate +
        ' ' +
        tCopy('courtesy.ofYourMessagesUsedPolite')
      : rate + ' ' + tCopy('courtesy.ofYourMessagesIncludedA');
    bottomLine = `<text data-part="courtesy-evidence" x="90" y="1178" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(summary, 40, 900)}" fill="${P.ink}">${esc(summary)}</text>`;
  }

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(kicker, 38, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(kicker)}</text>` +
    heroEl +
    centerArt +
    bottomLine +
    footerColophon(item.number, item.total);

  return wrapSVG(body, kicker);
}

// ---------------------------------------------------------------------------
// 13 · Style — SYSTEM 1974 Vertical Carbon Bar-Hatch × Solid Bauhaus Slabs
// ---------------------------------------------------------------------------
function renderStyle(d, item, tCopy) {
  const en = d.en;
  const best = item.rows.reduce((a, b) =>
    Math.abs(a.hits / a.n - 0.5) >= Math.abs(b.hits / b.n - 0.5) ? a : b,
  );
  const heroStr =
    Math.abs(best.hits / best.n - 0.5) < 0.05
      ? tCopy('style.aCloseSplit')
      : best.labels[+(2 * best.hits > best.n)];
  const isLatin = /^[ -~]+$/.test(heroStr);
  const heroSize = fitSize(heroStr, isLatin ? 106 : 112, 900, isLatin, isLatin ? -3 : -1);

  const inks = [P.red, P.yellow, P.green, P.blue];
  const rows = item.rows;
  const stepY = rows.length <= 4 ? 196 : 162;
  const startY = 508;

  const slabs = rows
    .map(({ hits, n, labels }, i) => {
      const f = hits / Math.max(1, n);
      const y = startY + i * stepY;
      const barY = y + 32,
        barH = 54;
      const col = inks[i % inks.length];
      const rightWins = f >= 0.5;
      const pctLeft = percent(n - hits, n);
      const pctRight = percent(hits, n);

      const bothVisible = f > 0.025 && f < 0.975;
      const splitGap = bothVisible ? 10 : 0;
      const leftW = bothVisible ? Math.max(16, (900 - splitGap) * (1 - f)) : f <= 0.025 ? 900 : 0;
      const rightW = bothVisible ? 900 - splitGap - leftW : f >= 0.975 ? 900 : 0;
      const rightX = 90 + leftW + splitGap;

      const carbonHatch = (x0, w0) => {
        if (w0 < 4) return '';
        let h = '';
        for (let cx = x0; cx + 3.2 <= x0 + w0 + 0.5; cx += 9.5) {
          h += `<rect x="${fix(cx)}" y="${barY}" width="3.4" height="${barH}" fill="${P.ink}"/>`;
        }
        return h;
      };

      const leftGraphic =
        leftW > 0
          ? !rightWins
            ? `<rect x="90" y="${barY}" width="${fix(leftW)}" height="${barH}" fill="${col}"/>`
            : carbonHatch(90, leftW)
          : '';
      const rightGraphic =
        rightW > 0
          ? rightWins
            ? `<rect x="${fix(rightX)}" y="${barY}" width="${fix(rightW)}" height="${barH}" fill="${col}"/>`
            : carbonHatch(rightX, rightW)
          : '';

      return (
        `<text x="90" y="${y}" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(labels[0], 34, 420)}" fill="${!rightWins ? P.ink : P.muted}">${esc(labels[0])}</text>` +
        `<text x="990" y="${y}" text-anchor="end" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(labels[1], 34, 420)}" fill="${rightWins ? P.ink : P.muted}">${esc(labels[1])}</text>` +
        leftGraphic +
        rightGraphic +
        `<text x="90" y="${barY + barH + 30}" font-family="PosterMono, PosterLight" font-size="22" fill="${!rightWins ? P.ink : P.faint}">${esc(pctLeft)}</text>` +
        `<text x="990" y="${barY + barH + 30}" text-anchor="end" font-family="PosterMono, PosterLight" font-size="22" fill="${rightWins ? P.ink : P.faint}">${esc(pctRight)}</text>`
      );
    })
    .join('');

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(item.title, 38, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(item.title)}</text>` +
    `<text data-part="hero-style" x="84" y="330" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${heroSize}" letter-spacing="${isLatin ? -3 : -1}" fill="${P.ink}">${esc(heroStr)}</text>` +
    `<g data-part="system1974-balance-slabs">${slabs}</g>` +
    footerColophon(item.number, item.total);

  return wrapSVG(body, item.title);
}

// ---------------------------------------------------------------------------
// 14 · Impression — Bauhaus Cerulean/Kelly/Carbon Geometric Eye + 5 Keywords
// ---------------------------------------------------------------------------
function renderImpression(d, item, tCopy) {
  const en = d.en;
  const keywords = d.keywords || [];
  const n = keywords.length;
  const thought = d.ai ? d.impression : item.impression;
  const focus = thought || item.use || tCopy('impression.yourYearInWords');
  const kicker = thought
    ? tCopy('impression.throughYourAgentSEyes')
    : item.use
      ? tCopy('impression.whatYouWorkedOn')
      : tCopy('impression.inYourMessages');
  const isLatin = /^[ -~]+$/.test(focus);
  const heroSize = fitSize(focus, isLatin ? 72 : 76, 900, isLatin, isLatin ? -2 : 0);

  const together =
    n && thought && item.use
      ? `<text x="90" y="378" font-family="PosterMono, PosterLight" font-size="${fitSize(tCopy('impression.together') + item.use, 26, 900)}" fill="${P.muted}">${esc(tCopy('impression.together') + item.use)}</text>`
      : '';

  // Approved 1A-2 Bauhaus Geometric Eye: Cerulean outer × Paper sclera × Kelly Green iris × Carbon pupil
  const cx = 540,
    cy = 626,
    R = 390,
    hw = 296;
  const eyePath = `M${cx - hw} ${cy}A${R} ${R} 0 0 1 ${cx + hw} ${cy}A${R} ${R} 0 0 1 ${cx - hw} ${cy}Z`;
  const eye =
    `<path data-part="bauhaus-eye-outer" d="${eyePath}" fill="${P.blue}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="120" fill="${P.paper}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="90" fill="${P.green}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="46" fill="${P.ink}"/>` +
    `<circle cx="${cx + 18}" cy="${cy - 16}" r="12" fill="${P.paper}"/>`;

  const subHeading = n
    ? tCopy('impression.yourKeywords', { n })
    : item.use && thought
      ? tCopy('impression.yourProjects')
      : tCopy('impression.yourFirstChat');

  const accents = [P.red, P.yellow, P.green, P.blue, P.ink];
  let lower = `<text x="90" y="948" font-family="PosterMono, PosterSC" font-size="25" letter-spacing="1" fill="${P.muted}">${esc(subHeading)}</text>`;

  if (n) {
    lower +=
      `<g data-part="impression-keywords">` +
      keywords
        .slice(0, 6)
        .map((word, i) => {
          const col = i % 3,
            row = Math.floor(i / 3);
          const x = 90 + col * 314;
          const y = 1054 + row * 124;
          const accent = accents[i % accents.length];
          return (
            `<text x="${fix(x)}" y="${fix(y - 24)}" font-family="PosterMono, PosterLight" font-size="22" fill="${accent}">${pad(i + 1)}</text>` +
            `<text x="${fix(x + 42)}" y="${fix(y)}" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(word, en ? 48 : 62, 268)}" fill="${P.ink}">${esc(word)}</text>`
          );
        })
        .join('') +
      `</g>`;
  } else {
    const val = item.use && thought ? item.use : d.first;
    const note = item.use && thought ? '' : tCopy('impression.firstMessage');
    lower +=
      `<text x="90" y="1062" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(val, 62, 900)}" fill="${P.ink}">${esc(val)}</text>` +
      (note
        ? `<text x="90" y="1132" font-family="PosterMono, PosterLight" font-size="${fitSize(note, 32, 900)}" fill="${P.muted}">${esc(note)}</text>`
        : '');
  }

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="192" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(kicker, 38, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(kicker)}</text>` +
    `<text data-part="hero-impression" x="86" y="314" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${heroSize}" letter-spacing="${isLatin ? -2 : 0}" fill="${P.ink}">${esc(focus)}</text>` +
    together +
    `<g data-part="bauhaus-classic-eye">${eye}</g>` +
    lower +
    footerColophon(item.number, item.total);

  return wrapSVG(body, kicker);
}

// ---------------------------------------------------------------------------
// 15 · Letter to the Next Agent — Abstract Chromatic Page-Turn + Carbon Fold
// ---------------------------------------------------------------------------
function renderLetter(d, item, tCopy) {
  const en = d.en;
  const recipient = tCopy('letter.toTheNextAgent');
  const signature = (en ? '— ' : '—— ') + tCopy('letter.thePreviousAgent');
  const lines = d.letter || [];

  const firstY = lines.length <= 2 ? 408 : 364;
  const stepY = lines.length >= 4 ? 92 : 108;
  const letterText = lines
    .map((line, i) => {
      const isLast = i === lines.length - 1;
      const size = fitSize(line, en ? 60 : 68, 900);
      return `<text x="90" y="${fix(firstY + i * stepY)}" font-family="${en ? 'PosterGrotesk, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${size}" fill="${isLast ? P.blue : P.ink}">${esc(line)}</text>`;
    })
    .join('');
  const sigY = firstY + Math.max(0, lines.length - 1) * stepY + 90;
  const sigEl = `<text x="990" y="${sigY}" text-anchor="end" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterLight, PosterGrotesk'}" font-size="${fitSize(signature, 32, 600)}" fill="${P.muted}">${esc(signature)}</text>`;

  const y0 = 884,
    hBand = 72,
    gap = 14,
    foldSize = 216;
  const fx = 990 - foldSize,
    fy = 1214 - foldSize;
  const bandColors = [P.red, P.yellow, P.green, P.blue];
  let bands = '';
  bandColors.forEach((col, i) => {
    const by1 = y0 + i * (hBand + gap);
    const by2 = by1 + hBand;
    const rx1 = Math.min(990, 990 + fy - by1);
    const rx2 = Math.min(990, 990 + fy - by2);
    if (rx1 === 990 && rx2 === 990) {
      bands += `<rect x="90" y="${by1}" width="900" height="${hBand}" fill="${col}"/>`;
    } else if (rx1 === 990 && rx2 < 990) {
      bands += `<polygon points="90,${by1} 990,${by1} 990,${fy} ${rx2},${by2} 90,${by2}" fill="${col}"/>`;
    } else {
      bands += `<polygon points="90,${by1} ${rx1},${by1} ${rx2},${by2} 90,${by2}" fill="${col}"/>`;
    }
  });

  let carbonCorner = '';
  const cStripes = 12;
  const cPitch = (foldSize - 16) / cStripes;
  for (let i = 0; i < cStripes; i++) {
    const yc = fy + 18 + i * cPitch;
    const xLeft = 990 + fy - yc + 12;
    if (xLeft >= 986) continue;
    carbonCorner += `<rect x="${fix(xLeft)}" y="${fix(yc)}" width="${fix(990 - xLeft)}" height="${fix(cPitch * 0.48)}" fill="${P.ink}"/>`;
  }
  const turnedLip = `<polygon points="${fx},1214 990,${fy} ${fx},${fy}" fill="#FBF8F0"/>`;

  const body =
    runningTitle(d) +
    `<text data-part="kicker" x="90" y="198" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterSC, PosterGrotesk'}" font-size="${fitSize(recipient, 40, 900)}" letter-spacing="${en ? 0.2 : 1}" fill="${P.muted}">${esc(recipient)}</text>` +
    `<g data-part="letter-lines">${letterText}</g>` +
    sigEl +
    `<g data-part="abstract-page-turn" aria-hidden="true">${bands}${turnedLip}${carbonCorner}</g>` +
    footerColophon(item.number, item.total);

  return wrapSVG(body, recipient);
}

// ---------------------------------------------------------------------------
// 16 · Closing — Cover-2B Spectral Sunset Horizon + 1974 Carbon Reflections
// ---------------------------------------------------------------------------
function renderClosing(d) {
  const en = d.en;
  const opening = d.opening;
  const isLatin = /^[ -~“”’]+$/.test(opening);
  const heroSize = fitSize(opening, isLatin ? 96 : 112, 900, isLatin, isLatin ? -3 : -1);

  const r = 162,
    hy = 874;
  const centers = [
    { cx: 252, col: P.red },
    { cx: 444, col: P.yellow },
    { cx: 636, col: P.green },
    { cx: 828, col: P.blue },
  ];
  const halfSuns = centers
    .map(
      (s, i) =>
        `<path data-part="setting-sun-${i}" d="M${fix(s.cx - r)} ${hy}A${r} ${r} 0 0 1 ${fix(s.cx + r)} ${hy}Z" fill="${s.col}" style="mix-blend-mode:multiply"/>`,
    )
    .join('');

  const reflWidths = [900, 740, 560, 390, 236, 108];
  const reflBars = reflWidths
    .map((w, i) => {
      const y = hy + 22 + i * 24;
      const h = Math.max(4, 10.5 - i * 1.2);
      return `<rect x="${fix(540 - w / 2)}" y="${fix(y)}" width="${w}" height="${fix(h)}" fill="${P.ink}" opacity="${fix(0.92 - i * 0.11)}"/>`;
    })
    .join('');

  const body =
    `<text data-part="closing-opening" x="540" y="294" text-anchor="middle" font-family="${isLatin ? 'PosterDisplay, PosterSC' : 'PosterSC, PosterGrotesk'}" font-size="${heroSize}" letter-spacing="${isLatin ? -3 : 2}" fill="${P.ink}">${esc(opening)}</text>` +
    `<text data-part="closing-line" x="540" y="382" text-anchor="middle" font-family="${en ? 'PosterGrotesk, PosterLight' : 'PosterLight, PosterGrotesk'}" font-size="${fitSize(d.lastLine, 44, 860)}" letter-spacing="${en ? 0.5 : 4}" fill="${P.red}">${esc(d.lastLine)}</text>` +
    `<g data-part="spectral-sunset-suns" style="isolation:isolate">${halfSuns}</g>` +
    `<g data-part="horizon-carbon-reflections">${reflBars}</g>` +
    `<text data-part="closing-period" x="540" y="1210" text-anchor="middle" font-family="PosterMono, PosterLight" font-size="${fitSize(d.lastIntro, 28, 900)}" letter-spacing="0.5" fill="${P.muted}">${esc(d.lastIntro)}</text>` +
    footerColophon(null);

  return wrapSVG(body, d.lastTitle);
}

const RENDERERS = {
  cover: renderCover,
  days: renderDays,
  usage: renderUsage,
  models: renderModels,
  work: renderWork,
  rhythm: renderRhythm,
  typing: renderTyping,
  thread: renderThread,
  uses: renderUses,
  direction: renderDirection,
  phrases: renderPhrases,
  courtesy: renderCourtesy,
  style: renderStyle,
  impression: renderImpression,
  letter: renderLetter,
  closing: renderClosing,
};

function proof(d, selection) {
  const pages = entries(d, selection);
  const tCopy = translator(d);
  const cards = pages.map((item) => RENDERERS[item.id](d, item, tCopy));
  return {
    cards,
    titles: titles(
      pages.map((x) => x.id),
      d.en,
      d.theme,
    ),
  };
}

module.exports = { proof };
