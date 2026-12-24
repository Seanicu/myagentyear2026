// Vector type, optics and data marks are composed at export. The expensive
// radiance pass is deterministic and precomputed by scripts/optics.cjs.
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const stroke = (d, c, w = 1, a = 1) =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-opacity="${a}" fill="none" stroke-linecap="round"/>`;
const glow = (x, y, w, h, c, a = 1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill-opacity="${a}" fill="url(#${c})"/>`;
const linear = (id, colors, vertical = false) =>
  `<linearGradient id="${id}" ${vertical ? 'x2="0%" y2="100%"' : ''}>` +
  colors.map((s, j) => `<stop offset="${j / (colors.length - 1)}" stop-color="${s}"/>`).join('') +
  '</linearGradient>';
const halo = (id, c) =>
  `<radialGradient id="${id}"><stop stop-color="${c}"/><stop offset=".28" stop-color="${c}" stop-opacity=".46"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
// Use the same luminance steps for the day marks, their glow and the key.
const heat = ['#35405a', '#3554a1', '#427aea', '#4faeff', '#5ee1ff', '#ccfffb'];
const ramps = [
  ['#5254be', '#8279f6', '#74d4fd', '#c7fff3'],
  ['#434ac3', '#678cfa', '#99e3ff'],
  ['#5950c2', '#a592fa', '#e0ccff'],
  ['#6a4388', '#c276bf', '#ffbbde'],
  ['#7a4259', '#f39077', '#ffe5b1'],
];
const defs =
  '<defs>' +
  halo('ice', '#76deff') +
  halo('sun', '#ffc695') +
  linear('pearl', ['#fff', '#d3e6ff', '#98ccff', '#e6fcff'], true) +
  linear('aurora', ['#fbfdff', '#a0e5ff', '#c1c2ff', '#ffd7d5']) +
  linear('hour', ['#9de4ff', '#4788eb', '#473ba1', '#181736'], true) +
  linear('peak', ['#fff6d9', '#ffba8a', '#e96b87', '#602957'], true) +
  linear('day', ['#b2fbff', '#56bfda', '#486bd5', '#21254d'], true) +
  ramps.map((c, j) => linear('band' + j, c)).join('') +
  heat.map((c, j) => halo('cell' + j, c)).join('') +
  '</defs>';
// The soles touch the shadow in the ninth scene.
function figure() {
  return `<g transform="translate(540 1146)" fill="#050916">
  <ellipse rx="36" ry="5" opacity=".66"/>
  <path d="M-17 -104L-16 -67Q-19 -54 -17 -41L-16 -13L-14 -8L-20 -4Q-23 0 -19 0H-6L-5 -6L-6 -11L-4 -15L-4 -44L-2 -55L0 -83L3 -58Q2 -51 5 -42L6 -15L8 -11L7 -6L8 0H21Q24 -2 19 -5L15 -9L17 -13L18 -47L17 -61L17 -104Z"/>
  <path d="M-7 -181Q-16 -180 -18 -176L-17 -172Q-25 -169 -26 -157L-28 -143L-27 -141L-30 -132Q-30 -125 -23 -116L-21 -114L-23 -108L-22 -105L-24 -98Q-10 -94 9 -96L22 -98L20 -105L22 -108L21 -115Q31 -125 29 -133L27 -138L28 -141L25 -159Q24 -169 17 -171Q20 -178 7 -181Z"/>
  <path d="M-7 -175L-8 -184L-11 -183L-10 -188L-13 -193L-12 -198L-14 -196Q-14 -206 -6 -209L-9 -210Q-3 -212 2 -210L1 -212Q9 -211 12 -203L14 -204L12 -199L13 -193L11 -194Q12 -188 9 -186L10 -183L7 -184L7 -175Z"/>
  </g>`;
}
// A circular monotone interpolation places every hour exactly at its tick.
// The radial distance above the rim is linear in message count, including zero.
function clock(values) {
  const top = Math.max(...values);
  const angle = (h) => (h * Math.PI) / 12;
  function polar(h, r) {
    return [(r * Math.sin(angle(h))).toFixed(2), (-r * Math.cos(angle(h))).toFixed(2)];
  }
  const color = [
    '#4b6bff',
    '#00caff',
    '#00ffb2',
    '#ffde27',
    '#ff581c',
    '#ff2168',
    '#ec29ff',
    '#8844ff',
    '#4b6bff',
  ];
  const layers = repeat(
    8,
    (j) =>
      `<linearGradient id="phase${j}" gradientUnits="userSpaceOnUse" x1="${polar(j * 3, 180)[0]}" y1="${polar(j * 3, 180)[1]}" x2="${polar(j * 3 + 3, 180)[0]}" y2="${polar(j * 3 + 3, 180)[1]}"><stop stop-color="${color[j]}"/><stop offset="1" stop-color="${color[j + 1]}"/></linearGradient>`,
  );
  function radius(h) {
    const i = Math.floor(h) % 24,
      f = h % 1,
      t = f * f * (3 - 2 * f);
    return top ? (90 * ((1 - t) * values[i] + t * values[(i + 1) % 24])) / top : 0;
  }
  const waves = top
    ? repeat(8, (j) => {
        const path = (scale) =>
          repeat(37, (i) => {
            const h = j * 3 + i / 12;
            return (i ? 'L' : 'M') + polar(h, 149 + scale * radius(h)).join(' ');
          });
        const ink = 'url(#phase' + j + ')';
        return (
          stroke(path(1), ink, 24, 0.09) +
          stroke(path(1), ink, 9, 0.24) +
          repeat(30, (k) => {
            const h = j * 3 + (k + 0.5) / 10;
            const [x, y] = polar(h, 149 + radius(h));
            return '<circle cx="' + x + '" cy="' + y + '" r="1.15" fill="#fff" opacity=".85"/>';
          }) +
          repeat(18, (k) => stroke(path((k + 1) / 18), ink, k === 17 ? 2.4 : 1.1, k === 17 ? 1 : 0.67))
        );
      })
    : '';
  const ticks = repeat(120, (i) => {
    const hour = i / 5,
      peak = top && i % 5 === 0 && values[hour] === top;
    const ink = peak ? '#ffdc9c' : '#cce9ff';
    const size = i % 5 ? 6 : peak ? 25 : 15;
    return (
      `<g transform="rotate(${i * 3})">` +
      stroke('M0 -144v' + size, ink, peak ? 4 : i % 5 ? 1 : 2, i % 5 ? 0.44 : 1) +
      (peak ? glow(0, -144, 20, 35, 'sun', 0.65) : '') +
      '</g>'
    );
  });
  const labels = repeat(8, (i) => {
    const [x, y] = polar(i * 3, 102);
    return `<text x="${x}" y="${Number(y) + 7}" text-anchor="middle" font-size="21" font-family="PosterMono" fill="#e7f4ff">${String(i * 3).padStart(2, '0')}</text>`;
  });
  const hand =
    top && values.filter((v) => v === top).length === 1
      ? `<g transform="rotate(${values.indexOf(top) * 15})">` +
        stroke('M0 14V-76', '#ffdfab', 3) +
        glow(0, -76, 16, 16, 'sun', 0.8) +
        '</g>'
      : '';
  return (
    `<defs>${layers}</defs><g transform="translate(780 988)">` +
    waves +
    ticks +
    labels +
    hand +
    '<circle r="6" fill="#ffecd3"/><circle r="3" fill="#112042"/></g>'
  );
}
// Illustrative dialogue, independent of the user's messages and counts.
function dialogue(en, offset) {
  const inks = linear('request', ['#a3f4ff', '#60bcfc', '#5367dd']) +
    linear('reply', ['#6277ed', '#ac9eff', '#f4deff']);
  function bubble(x, y, reply) {
    const ink = reply ? 'reply' : 'request';
    const size = reply ? 0.91 : 1;
    // Vary the Bezier handles independently so the contours fan out at the edges.
    const lines = repeat(17, (i) => {
      const t = i / 16, u = Math.sin(t * Math.PI);
      const w = 260 - 56*t, h = 156 - 40*t;
      const tail = 201 - 91*t;
      const path = `M${-w} 0 C${-w} ${-h*.8} -138 ${-h-41*u} 0 ${-h}
        C155 ${-h+35*u} ${w} ${-h*.86} ${w} 0
        S155 ${h+30*u} 0 ${h}
        Q-51 ${h} -93 ${h-11}
        Q-122 ${h+12-28*t} ${-200+80*t} ${tail}
        Q${-162+49*t} ${h-13} -169 ${h-33}
        Q${-w} 85 ${-w} 0Z`;
      return stroke(path, 'url(#' + ink + ')', i === 0 ? 2.5 : 1.15, i === 0 ? 1 : .19 + .64*(1-t)**2);
    });
    const phrase = reply ? '乐意之至。' : '能再帮个忙吗？';
    const english = reply ? 'My pleasure.' : 'One more favor?';
    const primary = en ? english : phrase;
    const secondary = en ? '' : english;
    const tint = reply ? '#c0b5ff' : '#88d7ff';
    return `<g transform="translate(${x} ${y})">
      <g transform="scale(${reply ? -size : size} ${size}) rotate(-7)">${lines}</g>
      <g font-family="PosterGrotesk, PosterLight" text-anchor="middle">
        <text x="${en ? 0 : 10}" y="${en ? 12 : -7}" font-size="${en ? 35 : 42}" fill="#eef6ff">${primary}</text>
        ${secondary ? `<text x="0" y="43" font-size="25" letter-spacing="1" fill="${tint}">${secondary}</text>` : ''}
      </g></g>`;
  }
  const stars = [[133, 506, 12], [534, 505, 9], [795, 627, 16], [316, 874, 9], [489, 979, 14], [978, 930, 8]];
  return '<defs>' + inks + '</defs>' +
    `<g aria-hidden="true" transform="translate(0 ${offset - 126})">` +
    bubble(366, 640, false) + bubble(719, 857, true) +
    stars.map(([x, y, r]) =>
      `<path transform="translate(${x} ${y}) scale(${r / 12})" fill="#d8eaff" d="M0 -16Q1 -1 12 0Q1 1 0 16Q-1 1 -12 0Q-1 -1 0 -16Z"/>`
    ).join('') + '</g>';
}
function sky(page, d, offset = 0) {
  return defs +
    `<image width="1080" height="1440" xlink:href="optics:${page}"/>` +
    (page === 15 ? dialogue(d.en, offset) : page === 9 ? figure() : page === 5 ? clock(d.hourly) : '');
}
module.exports = { sky, stroke, glow, repeat, heat };
