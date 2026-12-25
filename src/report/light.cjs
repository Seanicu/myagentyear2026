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
// Keep the seeded light strips identical when the editor hides scattered reflections.
const scatter = (...args) => stroke(...args).replace('<path ', '<path data-particles="" ');
const spectrumLights = ['#194cfb', '#1a93ff', '#23e5ff', '#68ffda', '#ff679c', '#ff9130', '#ffdb69', '#fff4cf'];

// The top strip is the exact value. Reflections fall down the side of the
// stack, never above the measured height.
function lightColumn(x, baseline, width, height, day, peak) {
  if (!height) return '';
  const top = baseline - height;
  const rows = Math.ceil(height / 5);
  const left = x - width / 2,
    right = x + width / 2;
  let seed = 581 + day * 719;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const banks = spectrumLights.map(() => '');
  let dim = '',
    side = '',
    glints = '',
    ink = 0;
  for (let j = 0; j < rows; j++) {
    const t = j / rows,
      y = +(top + t * height).toFixed(2);
    if (j % 3 === 0) ink = Math.floor(rand() * 2 + 1.6 * (1 - t));
    const hue =
      peak && t < 0.23 ? 5 + (j % 3) : j === 0 ? 3 : rand() < 0.17 ? 3 + Math.floor(rand() * 4) : ink;
    if (j === 0 || rand() > 0.12 || j === rows - 1) {
      banks[hue] += `M${left} ${y}h${width}`;
      if (rand() < 0.2) glints += `M${left} ${y}h${width}`;
    } else dim += `M${left} ${y}h${width}`;
    for (let i = 0; i < 6; i++) {
      const z = rand();
      side += `M${(right + z * 11).toFixed(1)} ${(y + Math.min(7 * z, baseline - y)).toFixed(1)}h.3`;
    }
  }
  const lights = banks
    .map((d, i) => {
      if (!d) return '';
      const c = spectrumLights[i];
      return stroke(d, c, 16, 0.07) + stroke(d, c, 7, 0.19) + stroke(d, c, i > 4 ? 3.2 : 2.4, 0.9);
    })
    .join('');
  return (
    `<g data-part="weekday-${day}" data-height="${height}">` +
    scatter(side, peak ? '#ffbd62' : '#69cfff', 1.7, 0.54) +
    (dim ? stroke(dim, '#2c8fff', 2.1, .44) : '') +
    lights +
    (glints ? stroke(glints, '#fff', 1, 0.62) : '') +
    glow(x, top, width * 0.85, peak ? 30 : 17, peak ? 'sun' : 'ice', peak ? 0.54 : 0.36) +
    stroke(`M${left} ${top}h${width}`, peak ? '#ffefad' : '#b7fbff', 3.2) +
    '</g>'
  );
}

// Each hour is a stack of light strips viewed across an inclined plane.
// Project the ends separately so the gaps, front faces and dark sides share
// the same vanishing lines. Only the illuminated run encodes activity.
function theatre(values) {
  const top = Math.max(...values);
  const palette = spectrumLights;
  const sectors = values.map((count, hour) => {
    let seed = 1741 + hour * 7919;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    // 08:00 sits on the ascending edge of the back row.
    const angle = ((hour - 13) * Math.PI) / 12;
    const peak = top > 0 && count === top;
    const share = top ? count / top : 0;
    const inner = 286,
      outer = inner + 234 * Math.sqrt(share);
    const project = (r, side, drop = 0) => {
      const a = angle + side * 0.101;
      const x = r * Math.cos(a),
        y = r * Math.sin(a);
      const scale = 1 / (1 - y * 0.000085);
      return [x * scale, (0.67 * y - 0.22 * x) * scale + drop].map((v) => +v.toFixed(1)).join(' ');
    };
    const strip = (r, drop = 0, w = 1) => 'M' + project(r, -w, drop) + 'L' + project(r, w, drop);
    const depth = Math.min(52 + rand() * 32, 918 - 488 - Number(project(outer, 0).split(' ')[1]));
    const edge = Math.cos(angle) > 0 ? -1 : 1;
    const buckets = new Map();
    const add = (k, d) => buckets.set(k, (buckets.get(k) || '') + d);
    // A dim second bank behind the measuring surface catches reflected light.

    for (let j = 0; j < 220; j++) {
      const r = inner - 20 + rand() * 237;
      add(-1, 'M' + project(r, rand() * 2 - 1, rand() * 34) + 'h.5');
    }
    const n = Math.ceil((outer - inner) / 5);
    let hue = 1;
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n,
        r = inner + t * (outer - inner);
      if (rand() < 0.32) hue = rand() < 0.36 ? 3 + Math.floor(rand() * 4) : Math.floor(rand() * 2 + t * 1.4);
      const cap = i === n - 1;
      const k = peak && t > 0.72 ? 5 + Math.floor(rand() * 3) : cap ? 6 : hue;
      if (rand() < 0.19 && !cap) continue;
      const w = 0.94 + 0.06 * rand();
      add(k, strip(r, 0, w));
      if (i % 9 === 0 && t < 0.8) add(11, strip(r, 0, w));
      if ((t > 0.48 || rand() < 0.1) && rand() < 0.35) add(8, strip(r, -0.6, w));
      for (let j = 0; j < 12; j++) {
        add(j < 5 ? 9 : 10, 'M' + project(r, edge * w, rand() * depth) + 'v1.7');
      }
    }
    const face = repeat(220, () => {
      const x = rand() * 2 - 1;
      return 'M' + project(outer, x, rand() * depth) + 'v1.1';
    });
    let art = scatter(buckets.get(-1), '#68ceff', 2, 0.43);
    // Light leaking through the base and down the far edge of each block.
    const floor = repeat(16, () => {
      const r = inner + rand() * 170;
      return (
        'M' +
        project(r, rand() * 2 - 1, 23) +
        'l' +
        (2 * Math.cos(angle)).toFixed(1) +
        ' ' +
        (2 * Math.sin(angle)).toFixed(1)
      );
    });
    art += scatter(floor, '#ffc36a', 3, 0.72) + scatter(floor, '#ff7d17', 10, 0.12);
    if (n) {
      const [mx, my] = project((outer + inner) / 2, 0).split(' ');
      art +=
        glow(mx, my, 115, 100, 'ice', 0.13) +
        scatter(face, '#ffbc72', 1.6, 0.39) +
        scatter(buckets.get(9) || '', '#36e3ff', 1.8, 0.46) +
        scatter(buckets.get(10) || '', '#fba84a', 1.4, 0.48);
      for (const [k, d] of buckets) {
        if (k < 0 || k >= 8) continue;
        const ink = palette[k],
          hot = k > 4;
        art +=
          stroke(d, ink, 27, hot ? 0.09 : 0.045) +
          stroke(d, ink, 10, hot ? 0.25 : 0.15) +
          stroke(d, ink, hot ? 3.3 : 2.25, hot ? 0.94 : 0.78);
      }
      if (buckets.has(11)) art += stroke(buckets.get(11), '#030b19', 3.1, 0.79);
      if (buckets.has(8)) art += stroke(buckets.get(8), '#fff', 1.35, 0.76);
      const [x, y] = project(outer, 0).split(' ');
      art += glow(x, y, 85, 60, 'sun', peak ? 0.76 : 0.28) + stroke(strip(outer), '#fffbd7', peak ? 5 : 2.5);
    } else {
      // Only pin lights in the inactive sections, never a filled bar.
      art += stroke(
        repeat(19, () => strip(inner + rand() * 105, 0, 0.55 + rand() * 0.43)),
        '#469dff',
        1.3,
        0.45,
      );
    }
    if (hour % 6 === 0) {
      const [x, y] = project(237, 0).split(' ');
      art += `<text x="${x}" y="${+y + 7}" font-size="21" fill="#c7e1ff" text-anchor="middle" font-family="PosterMono">${String(hour).padStart(2, '0')}</text>`;
    }
    return {
      z: Math.sin(angle),
      svg: `<g data-hour="${hour}" data-count="${count}" ${peak ? 'data-peak="' + hour + '"' : ''}>${art}</g>`,
    };
  });
  return (
    '<g data-part="hour-clock" data-wave="theatre" transform="translate(540 488)">' +
    sectors
      .sort((a, b) => a.z - b.z)
      .map((e) => e.svg)
      .join('') +
    '</g>'
  );
}
function clock(values, ridge = false) {
  if (!ridge) return theatre(values);
  const top = Math.max(...values);
  const layer = 'ridge';
  const ink = 'url(#' + layer + '-light)';
  const coords = (h, t) => {
    const i = Math.floor(h) % 24,
      f = h % 1,
      u = f * f * (3 - 2 * f);
    const value = top ? ((1 - u) * values[i] + u * values[(i + 1) % 24]) / top : 0;
    const phase = (h * Math.PI) / 12;
    const drift = Math.sin(phase * 3 + 4 * t) + 0.58 * Math.sin(phase * 6 - 5 * t);
    return [-207 + h * 18, 30 - 163 * value * (1 - 0.72 * t) + 91 * t + 48 * t * (1 - t) * drift];
  };
  const path = (t) =>
    repeat(
      23 * 8 + 1,
      (i) =>
        (i ? 'L' : 'M') +
        coords(i / 8, t)
          .map((v) => v.toFixed(1))
          .join(' '),
    );
  const lines = top
    ? stroke(path(0), ink, 19, 0.08) +
      stroke(path(0), ink, 7, 0.16) +
      repeat(37, (j) =>
        stroke(path(j / 36), ink, j === 0 ? 2.2 : 1.1, j === 0 ? 1 : 0.18 + 0.42 * (1 - j / 36)),
      )
    : '';
  const peaks = repeat(24, (h) => {
    if (!top || values[h] !== top) return '';
    const [x, y] = coords(h, 0);
    return (
      `<g data-peak="${h}" transform="translate(${x} ${y})">` +
      glow(0, 0, 25, 25, 'ice') +
      glow(0, 0, 5, 32, 'ice') +
      '<circle r="4" fill="white"/></g>'
    );
  });
  // Batch dust by brightness, keeping the editable layer count bounded.
  let seed = 71;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const dust = top
    ? repeat(3, (j) =>
        stroke(
          repeat(460, () => {
            const [x, y] = coords(rand() * 23, rand());
            const fuzz = () => (rand() - 0.5) * rand() ** 2 * 104;
            return 'M' + (x + fuzz()).toFixed(1) + ' ' + (y + fuzz()).toFixed(1) + 'h.1';
          }),
          ink,
          1 + j * 0.85,
          0.84 - j * 0.21,
        ),
      )
    : '';
  const labels = [0, 6, 12, 18, 23]
    .map((h) => {
      const [x, y] = [-207 + 18 * h, 171];
      return `<text x="${x}" y="${y + 7}" text-anchor="middle" font-size="22" font-family="PosterMono" fill="#bddafd">${String(h).padStart(2, '0')}</text>`;
    })
    .join('');
  return (
    `<g data-part="hour-clock" data-wave="${layer}" transform="translate(540 598) scale(2.08 1.42)">` +
    '<defs>' +
    linear(layer + '-light', ['#6384ff', '#74f5ff', '#aebaff', '#eeaaff']) +
    '</defs>' +
    lines +
    dust +
    labels +
    peaks +
    '</g>'
  );
}
// Illustrative dialogue, independent of the user's messages and counts.
function dialogue(en, offset, relay) {
  const inks = linear('request', ['#a3f4ff', '#60bcfc', '#5367dd']) +
    linear('reply', ['#6277ed', '#ac9eff', '#f4deff']);
  function bubble(x, y, reply) {
    const ink = reply ? 'reply' : 'request';
    const size = reply ? 0.91 : 1;
    // Vary the Bezier handles independently so the contours fan out at the edges.
    const lines = relay ? '' : repeat(17, (i) => {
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
  if (relay) return `<g data-dialogue="${offset ? 'full' : 'compact'}" aria-hidden="true" transform="translate(0 ${offset ? -50 : -111})">` +
    bubble(338, 640, false) + bubble(740, offset ? 832 : 816, true) + '</g>';
  const stars = [[133, 506, 12], [534, 505, 9], [795, 627, 16], [316, 874, 9], [489, 979, 14], [978, 930, 8]];
  return '<defs>' + inks + '</defs>' +
    `<g data-dialogue="${offset ? 'full' : 'compact'}" aria-hidden="true" transform="translate(0 ${offset - 126})">` +
    bubble(366, 640, false) + bubble(719, 857, true) +
    stars.map(([x, y, r]) =>
      `<path transform="translate(${x} ${y}) scale(${r / 12})" fill="#d8eaff" d="M0 -16Q1 -1 12 0Q1 1 0 16Q-1 1 -12 0Q-1 -1 0 -16Z"/>`
    ).join('') + '</g>';
}
function sky(page, d, offset = 0) {
  const compact = page === 15 && !offset && !d.editorBase;
  return defs +
    (compact ? '<rect width="1080" height="1440" fill="#02040a"/>' : '') +
    `<image width="1080" height="${page === 1 && !d.editorBase ? 1680 : 1440}" xlink:href="optics:${page}"${compact ? ' transform="scale(1 .9)"' : ''}/>` +
    (page === 1 ? '' :
      '<defs><linearGradient id="edgeFade" x2="0" y2="1"><stop stop-color="#02040a"/><stop offset="1" stop-color="#02040a" stop-opacity="0"/></linearGradient></defs>' +
      '<g data-matte="" fill="url(#edgeFade)"><rect y="-1" width="1080" height="84"/><rect transform="translate(0 1441) scale(1 -1)" width="1080" height="84"/></g>') +
    (page === 15 ? dialogue(d.en, offset, !d.editorBase) : page === 9 ? figure() : page === 5 ? clock(d.hourly) : '');
}
module.exports = { lightColumn, clock, sky, stroke, glow, repeat, heat };
