const { stroke } = require('./light.cjs');
const { pad } = require('../core.cjs');

// Even area per particle, with slight angular jitter to break up regular spokes.
// All dots have identical ink, diameter and opacity across the flat disk.
function particleDisk(r, color, phase = 0) {
  const width = Math.min(1.64, r * 0.35);
  const limit = r - width / 2 - 0.02;
  const count = Math.ceil(3.02 * (limit / width) ** 2);
  const half = +(width / 2).toFixed(2);
  const circle = `a${half} ${half} 0 1 0 .01 0Z`;
  let path = '';
  for (let i = 0; i < count; i++) {
    const radius = limit * Math.sqrt((i + 0.5) / count);
    const angle = i * 2.39996323 + phase + (0.125 * width * Math.sin(i * 37.17)) / radius;
    const x = (radius * Math.cos(angle)).toFixed(2);
    const y = (radius * Math.sin(angle) - half).toFixed(2);
    path += `M${x} ${y}${circle}`;
  }
  return `<path fill="${color}" d="${path}"/>`;
}

// Break longer names at a word or version boundary before shrinking the type.
function rowTitle(name, y, color, label) {
  const lines = [name];
  if (name.length > 10) {
    const separator = name.includes(' ') ? ' ' : '-';
    let split = 0;
    for (let i = 1; i < name.length - 1; i++) {
      if (name[i] === separator && Math.abs(i - name.length / 2) < Math.abs(split - name.length / 2))
        split = i;
    }
    if (split) lines.splice(0, 1, name.slice(0, split + 1).trim(), name.slice(split + 1).trim());
  }
  return lines
    .map((text, i) => label(80, y + 11 + (i - (lines.length - 1) / 2) * 38, text, 33, 213, color))
    .join('');
}

// Each row has a fixed model. Disk area represents monthly share. Only the
// precomputed monthly leader gets an orbit, never the largest combined group.
function spectrum({ months, legend, changes }, keys, colors, label, dot) {
  const step = Math.min(206, 508 / keys.length);
  const row = (i) => 915 + step * (i - (keys.length - 1) / 2);
  const col = (month) => 329 + 59 * (month - 1);
  const header = row(0) - step / 2 - 22;
  let grid = '',
    art = '';
  keys.forEach(([name, k], i) => {
    const y = row(i);
    grid += stroke('M80 ' + (y + step / 2) + 'H1000', '#afcaf9', 1, 0.16);
    art += rowTitle(name, y, colors[k], label);
  });
  for (const m of months) {
    const x = col(m.month);
    const changed = changes.some((t) => t.month === m.month);
    const leader = m.leader ? legend.indexOf(m.leader) : -1;
    const ink = changed ? colors[leader < 0 ? 4 : leader] : m.total ? '#ecf6ff' : '#596987';
    art += label(x, header, pad(m.month), 30, 54, ink, 'middle', 'mono');
    if (!m.total) continue;
    grid += stroke(`M${x} ${header + 26}v${step * keys.length - 4}`, '#afcaf9', 1, 0.11);
    keys.forEach(([, k], i) => {
      const y = row(i);
      const value = k === 4 ? m.other : m.values[k];
      if (!value) {
        grid += dot(x, y, 2, '#36425c');
        return;
      }
      const r = Math.max(2.5, +(24 * Math.sqrt(value / m.total)).toFixed(2));
      const lead = m.leader && (leader < 0 ? 4 : leader) === k;
      art += `<g data-part="monthly-share" data-radius="${r}" transform="translate(${x} ${y})">${particleDisk(r, colors[k], m.month + k)}</g>`;
      if (lead) {
        const ring = r + 4.5;
        art += `<circle data-part="monthly-leader" cx="${x}" cy="${y}" r="${ring}" stroke="${colors[k]}" stroke-width="1.4" stroke-opacity=".85" fill="none"/>`;
        if (changed) {
          const u = x + ring * 0.6,
            v = y - ring * 0.8;
          art += dot(u, v, 3, colors[k]);
        }
      }
    });
  }
  return grid + art;
}
module.exports = { spectrum };
