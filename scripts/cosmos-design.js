// Shared by the editor and the offline report renderer. Only seed new workspaces.
const CosmosDesign = (() => {
  const defaults = {
    cover: { art: 'bloomFlux', color: 5 },
    days: { visual: 'particleDawn' },
    rhythm: { visual: 'clearTheatre' },
    uses: { visual: 'galaxy' },
    courtesy: { visual: 'relay' },
    style: { visual: 'polarity' },
    impression: { visual: 'likeness' },
  };
  function orbit(index, ink) {
    const rings = [[47, '1 3', 2, .78], [51, '68 8 12 18 3 53', 1.7, .84], [55, '1 6', 1.4, .53]];
    return `<g transform="rotate(${index * 137})" fill="none">` +
      rings.map(([r, dash, width, opacity]) =>
        `<circle r="${r}" stroke="${ink}" stroke-dasharray="${dash}" stroke-width="${width}" opacity="${opacity}"/>`
      ).join('') + '<circle cx="51" cy="0" r="4" fill="#fff"/></g>';
  }
  // The peak remains at the exact observed percentage, including 0 and 100.
  function spectrumRail(ratio, y) {
    const peak = 101 + ratio * 878;
    const inks = ['#4d77ff', '#32d3ff', '#a4faff', '#b69aff', '#ff92ab', '#ffb45a', '#fff2bc'];
    const groups = inks.map(() => '');
    for (let i = 0; i <= 146; i++) {
      const x = 101 + i * 878 / 146;
      const distance = Math.abs(x - peak);
      const envelope = Math.exp(-distance / 108);
      const height = 3 + (5 + 41 * envelope) * (.68 + .32 * Math.cos(i * .79 + y));
      const hue = Math.round(6 * i / 146);
      groups[hue] += `M${x.toFixed(1)} ${(y-height).toFixed(1)}v${(2*height).toFixed(1)}`;
    }
    return groups.map((d, i) =>
      `<path d="${d}" stroke="${inks[i]}" stroke-width="3" stroke-linecap="round" opacity=".83"/>`
    ).join('') +
      `<ellipse cx="${peak}" cy="${y}" rx="64" ry="59" fill="url(#${ratio < .5 ? 'ice' : 'sun'})"/>` +
      `<path d="M${peak} ${y-45}v90" stroke="#fff" stroke-width="3"/>` +
      `<circle cx="${peak}" cy="${y}" r="8" fill="#fff"/>`;
  }
  // Other pages use the same baked stage with SVG choreography and canvas FX.
  const livePages = new Set(['models', 'work', 'typing', 'thread', 'uses', 'direction',
    'courtesy', 'style', 'impression', 'letter']);
  return { defaults, orbit, spectrumRail, livePages };
})();
if (typeof module !== 'undefined') module.exports = CosmosDesign;
