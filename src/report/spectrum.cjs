const { stroke, glow } = require('./light.cjs');
const { pad } = require('../core.cjs');

function pigments(k, color) {
  return `<radialGradient id="planet${k}" cx=".3" cy=".24" r=".8">
    <stop stop-color="#fff"/><stop offset=".25" stop-color="${color}"/>
    <stop offset=".66" stop-color="${color}" stop-opacity=".74"/>
    <stop offset=".92" stop-color="${color}" stop-opacity=".18"/>
    <stop offset="1" stop-color="${color}" stop-opacity=".68"/>
  </radialGradient>
  <radialGradient id="aura${k}">
    <stop stop-color="${color}"/><stop offset=".44" stop-color="${color}" stop-opacity=".36"/>
    <stop offset="1" stop-color="${color}" stop-opacity="0"/>
  </radialGradient>`;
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
    const ink = changed ? colors[leader < 0 ? 3 : leader] : m.total ? '#ecf6ff' : '#596987';
    art += label(x, header, pad(m.month), 30, 54, ink, 'middle', 'mono');
    if (!m.total) continue;
    grid += stroke(`M${x} ${header + 26}v${step * keys.length - 4}`, '#afcaf9', 1, 0.11);
    keys.forEach(([, k], i) => {
      const y = row(i);
      const value = k === 4 ? m.unknown : k === 3 ? m.other : m.values[k];
      if (!value) {
        grid += dot(x, y, 2, '#36425c');
        return;
      }
      const r = Math.max(2.5, +(24 * Math.sqrt(value / m.total)).toFixed(2));
      const lead = m.leader && (leader < 0 ? 3 : leader) === k;
      const halo = r * (lead ? 2.65 : 1.8);
      art += glow(x, y, halo, halo, 'aura' + k, lead ? 0.86 : 0.46);
      art += dot(x, y, r, 'url(#planet' + k + ')');
      if (lead) {
        art += `<ellipse cx="${x}" cy="${y}" rx="${r + 8}" ry="${r * 0.4}" transform="rotate(-28 ${x} ${y})" stroke="${colors[k]}" stroke-width="1.75" fill="none"/>`;
        if (changed) {
          art +=
            glow(x, y, 8, 52, 'ice', 0.95) +
            glow(x, y, 42, 7, 'ice', 0.9) +
            stroke(`M${x} ${y - 32}v64M${x - 22} ${y}h44`, '#fff', 1.6, 0.8) +
            dot(x, y, 4, '#fff');
        }
      }
    });
  }
  return '<defs>' + keys.map(([, k]) => pigments(k, colors[k])).join('') + '</defs>' + grid + art;
}
module.exports = { spectrum };
