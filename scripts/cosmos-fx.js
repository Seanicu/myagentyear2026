// Deterministic 1080x1680 optical & particle FX layer for Cosmos playback.
// Renders both page-specific internal artwork animations (turning book pages,
// chip-to-node particle streams, orbital radar scan, solar corona flames, etc.)
// and cross-page particle morph transitions where particles fly from page A's
// visual centerpiece and bloom into page B's centerpiece.
const CosmosFX = (() => {
  const W = 1080,
    H = 1680,
    TAU = Math.PI * 2;
  const clamp = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
  const mix = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const easeInOut = (t) => {
    const x = clamp(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const fract = (x) => x - Math.floor(x);
  const hash = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453123);
  const hash2 = (a, b) => fract(Math.sin(a * 127.1 + b * 269.5) * 43758.5453123);

  // Pre-baked soft radial glow sprites for blazing-fast additive rendering.
  const PALETTE = {
    ice: [160, 232, 255],
    cyan: [64, 224, 255],
    blue: [74, 134, 255],
    gold: [255, 206, 138],
    amber: [255, 138, 66],
    violet: [176, 140, 255],
    rose: [255, 118, 174],
    mint: [108, 255, 212],
    white: [248, 252, 255],
  };
  const COLOR_KEYS = Object.keys(PALETTE);
  let sprites = null;

  function ensureSprites() {
    if (sprites || typeof document === 'undefined') return sprites;
    sprites = {};
    for (const [name, [r, g, b]] of Object.entries(PALETTE)) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g2 = c.getContext('2d');
      const grad = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, `rgba(255,255,255,0.95)`);
      grad.addColorStop(0.22, `rgba(${r},${g},${b},0.82)`);
      grad.addColorStop(0.55, `rgba(${r},${g},${b},0.22)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      g2.fillStyle = grad;
      g2.fillRect(0, 0, 64, 64);
      sprites[name] = c;
    }
    return sprites;
  }

  function glow(ctx, x, y, r, colorKey, alpha) {
    if (alpha <= 0.004 || r <= 0.4) return;
    const sp = ensureSprites()?.[colorKey];
    if (!sp) return;
    ctx.globalAlpha = Math.min(1, alpha);
    const d = r * 2;
    ctx.drawImage(sp, x - r, y - r, d, d);
  }

  function streak(ctx, x, y, vx, vy, len, width, colorKey, alpha) {
    if (alpha <= 0.004) return;
    const [r, g, b] = PALETTE[colorKey] || PALETTE.ice;
    const mag = Math.hypot(vx, vy) || 1;
    const dx = (vx / mag) * len,
      dy = (vy / mag) * len;
    const grad = ctx.createLinearGradient(x - dx, y - dy, x, y);
    grad.addColorStop(0, `rgba(${r},${g},${b},0)`);
    grad.addColorStop(0.6, `rgba(${r},${g},${b},${(alpha * 0.65).toFixed(3)})`);
    grad.addColorStop(1, `rgba(255,255,255,${Math.min(1, alpha).toFixed(3)})`);
    ctx.strokeStyle = grad;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - dx, y - dy);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  // Exact geometric sampler for each page's visual centerpiece (1080x1440 coords).
  // Used by cross-page particle morph transitions so particles detach from Page A's
  // actual sculpture and land directly onto Page B's sculpture.
  // The dawn cover grows upward. All other stages stay centered at full width.
  const stageY = (page, v) => page === 'cover' && v?.art === 'bloomFlux' && v.color === 5 && !v.background ? 240 : 120;
  function sampleShape(page, v, i, total) {
    const pt = localShape(page, v, i, total);
    pt.y += stageY(page, v);
    return pt;
  }
  function localShape(page, v, i, total) {
    const f = i / total;
    const r1 = hash(i * 1.13 + 7),
      r2 = hash(i * 2.71 + 19),
      r3 = hash(i * 4.37 + 31);
    const art = v?.art || '';
    const vis = v?.visual || '';

    switch (page) {
      case 'cover': {
        if (['bloom', 'bloomFlux', 'porthole'].includes(art)) {
          if (f < 0.55) {
            const a = f / 0.55 * TAU;
            const rad = 120 + 135 * Math.sqrt(r1);
            return { x: 540 + Math.cos(a) * rad * 1.05, y: 752 + Math.sin(a) * rad * 0.82, color: r2 < 0.5 ? 'gold' : 'ice' };
          }
          return { x: 80 + r1 * 920, y: 880 + r2 * 420, color: r3 < 0.45 ? 'gold' : r3 < 0.8 ? 'ice' : 'rose' };
        }
        if (['loft', 'shore'].includes(art)) {
          return { x: 420 + (r1 - 0.5) * 320, y: 790 + (r2 - 0.5) * 210, color: r3 < 0.5 ? 'mint' : 'gold' };
        }
        // Paper plane & trail (send)
        const t = r1;
        return {
          x: mix(933, 210, t) + (r2 - 0.5) * (50 + t * 220),
          y: mix(323, 1280, t) + Math.sin(t * 7) * 70 + (r3 - 0.5) * 90,
          color: r3 < 0.3 ? 'amber' : 'ice',
        };
      }
      case 'days': {
        // Curved Earth dawn limb centered at (832, 1128), r = 675
        const a = -0.82 + f * 1.18 + (r1 - 0.5) * 0.08;
        const rad = 675 + (r2 - 0.5) * 44;
        const x = 832 + rad * Math.sin(a);
        const y = 1128 - rad * Math.cos(a);
        return { x: Math.min(1050, Math.max(240, x)), y: Math.min(545, y), color: Math.abs(x - 772) < 120 ? 'gold' : 'cyan' };
      }
      case 'usage': {
        // Open luminous book centered at (540, 808)
        const side = i % 2 ? 1 : -1;
        const reach = 40 + r1 * 320;
        const angle = 0.14 + r2 * 1.05;
        return {
          x: 540 + side * reach * Math.cos(angle),
          y: 823 - reach * Math.sin(angle) + (r3 - 0.5) * 160,
          color: side > 0 ? (r2 < 0.5 ? 'amber' : 'gold') : r2 < 0.5 ? 'cyan' : 'violet',
        };
      }
      case 'models': {
        // Undulating spectral braid across y = 459
        const u = f;
        const x = 20 + u * 1040;
        const y = 459 + 34 * Math.sin(u * 7.4 - 0.88) + Math.sin(u * 8 + r1 * TAU) * (26 + 51 * u) + (r2 - 0.5) * 40;
        const pal = ['cyan', 'violet', 'rose', 'amber', 'gold'];
        return { x, y, color: pal[Math.min(4, Math.floor(u * 5))] };
      }
      case 'work': {
        // Central chip (540, 607) + 6 peripheral nodes
        const nodes = [
          [540, 607],
          [220, 464],
          [146, 607],
          [220, 750],
          [860, 464],
          [934, 607],
          [860, 750],
        ];
        const idx = i % 7;
        const [nx, ny] = nodes[idx];
        const a = r1 * TAU,
          rad = idx === 0 ? r2 * 95 : 22 + r2 * 38;
        return { x: nx + Math.cos(a) * rad, y: ny + Math.sin(a) * rad, color: nx < 540 ? 'blue' : nx > 540 ? 'mint' : 'cyan' };
      }
      case 'rhythm': {
        // Tilted 24h orbital theatre centered at (540, 488)
        const a = f * TAU;
        const rad = 286 + r1 * 185;
        const rx = rad * Math.cos(a),
          ry = rad * Math.sin(a);
        return {
          x: 540 + rx,
          y: 488 + 0.67 * ry - 0.22 * rx,
          color: r2 < 0.35 ? 'gold' : r2 < 0.7 ? 'cyan' : 'blue',
        };
      }
      case 'typing': {
        // Tilted ASCII spiral plane around (510, 605)
        const a = f * TAU * 3;
        const rad = Math.sqrt(r1) * 340;
        return {
          x: 510 + Math.cos(a) * rad,
          y: 605 + Math.sin(a) * rad * 0.42 + Math.cos(a) * rad * 0.14,
          color: r2 < 0.5 ? 'cyan' : 'violet',
        };
      }
      case 'thread': {
        // Sun core (540, 726) + 3 concentric orbital rings
        const ring = i % 4;
        const rad = [24 + r1 * 42, 131, 230, 324][ring] + (r2 - 0.5) * 18;
        const a = f * TAU + r3 * 0.5;
        return {
          x: 540 + Math.cos(a) * rad,
          y: 726 + Math.sin(a) * rad,
          color: ring === 0 ? 'gold' : ring === 1 ? 'amber' : 'cyan',
        };
      }
      case 'uses': {
        // 5-arm tilted spiral galaxy centered at (833, 266)
        const arm = i % 5;
        const rad = 18 + r1 * 235;
        const a = (arm * TAU) / 5 - rad * 0.0136 + (r2 - 0.5) * 0.45;
        const lx = rad * Math.cos(a),
          ly = rad * Math.sin(a) * 0.536;
        return {
          x: 833 + 0.85 * lx + 0.527 * ly,
          y: 266 - 0.527 * lx + 0.85 * ly,
          color: rad < 75 ? 'gold' : r3 < 0.5 ? 'violet' : 'cyan',
        };
      }
      case 'direction': {
        // Intertwined duet braids centered at (540, 610)
        const sign = i % 2 ? 1 : -1;
        const t = f;
        const env = Math.pow(Math.sin(Math.PI * t), 0.7);
        const a = TAU * (t * 1.61 - 0.054);
        return {
          x: 540 + (t - 0.5) * 790,
          y: 610 - sign * env * 126 * Math.cos(a) + (r1 - 0.5) * 44,
          color: sign < 0 ? 'cyan' : 'rose',
        };
      }
      case 'phrases': {
        // Glowing voiceprint capsule / well around (540, 1110)
        if (vis === 'well') {
          const a = f * TAU,
            rad = 140 + r1 * 260;
          return { x: 557 + Math.cos(a) * rad, y: 1102 + Math.sin(a) * rad * 0.36 - Math.cos(a) * rad * 0.13, color: r2 < 0.5 ? 'mint' : 'blue' };
        }
        const a = f * TAU,
          rx = 59 + r1 * 180,
          ry = 85 + r2 * 60;
        return { x: 540 + Math.cos(a) * rx, y: 1110 + Math.sin(a) * ry, color: r3 < 0.5 ? 'ice' : 'blue' };
      }
      case 'courtesy': {
        // Dual relay comet loops around (539, 686)
        const side = i % 2 ? 1 : -1;
        const a = f * TAU;
        const x = 258 * Math.cos(a),
          y = 146 * Math.sin(a);
        return {
          x: 539 + side * (201 - x) + (r1 - 0.5) * 26,
          y: 686 + side * (96 - y + 0.097 * x) + (r2 - 0.5) * 26,
          color: side < 0 ? 'cyan' : 'gold',
        };
      }
      case 'style': {
        // Yin-yang polarity dual currents centered at (827, 259)
        const side = i % 2 ? 1 : -1;
        const a = f * TAU;
        const rad = 58 + r1 * 105;
        return {
          x: 827 + side * 42 + Math.cos(a) * rad,
          y: 259 + Math.sin(a) * rad,
          color: side < 0 ? 'cyan' : 'amber',
        };
      }
      case 'impression': {
        // Stardust likeness profile / neural tree centered at (830, 838)
        const a = f * TAU;
        const rad = 40 + Math.sqrt(r1) * 240;
        return {
          x: 820 + Math.cos(a) * rad * 0.9,
          y: 838 + Math.sin(a) * rad * 1.25,
          color: r2 < 0.35 ? 'cyan' : r2 < 0.7 ? 'violet' : 'rose',
        };
      }
      case 'letter': {
        // Glowing jade envelope centered at (540, 956)
        return {
          x: 540 + (r1 - 0.5) * 520,
          y: 956 + (r2 - 0.5) * 280 - r3 * 120,
          color: r3 < 0.55 ? 'mint' : 'white',
        };
      }
      case 'closing': {
        // Light gate doorway centered at (540, 760)
        const edge = i % 3;
        if (edge === 0) return { x: 438 + (r1 - 0.5) * 24, y: 520 + r2 * 440, color: 'gold' };
        if (edge === 1) return { x: 644 + (r1 - 0.5) * 24, y: 520 + r2 * 440, color: 'ice' };
        return { x: 440 + r1 * 204, y: 530 + r2 * 410, color: r3 < 0.5 ? 'gold' : 'white' };
      }
      default:
        return { x: 540 + (r1 - 0.5) * 600, y: 720 + (r2 - 0.5) * 600, color: 'ice' };
    }
  }

  // Page 03 (usage): Continuous 3D-projected turning luminous book pages
  // lifting off the right stack, arching gracefully over the glowing spine,
  // and settling onto the left stack + rising dust sparks.
  function fxBook(ctx, sec, fade) {
    const pages = 4;
    const cycle = 2.8; // seconds per full page turn
    for (let p = 0; p < pages; p++) {
      const u = fract(sec / cycle + p / pages);
      // Smooth angular sweep from right stack (~0.10 rad) across top (PI/2) to left (~PI - 0.14).
      const eased = easeInOut(u);
      const theta = mix(0.11, Math.PI - 0.14, eased);
      const bend = Math.sin(eased * Math.PI); // maximum curl at apex
      const alpha = fade * Math.sin(u * Math.PI) ** 0.72;
      if (alpha <= 0.01) continue;

      // Project a 3D curved leaf matching atlas.js book() projection!
      function proj(uu, vv) {
        const cur = theta + Math.sin(vv * 3.1 + u * 6.5) * (0.04 + 0.19 * bend) - uu * uu * 0.24 * bend;
        const reach = uu * 368;
        const z = (vv - 0.5) * 404 + Math.sin(uu * Math.PI) * (42 + 24 * bend) - 25;
        const x = reach * Math.cos(cur);
        const y = -reach * Math.sin(cur) - Math.sin(uu * Math.PI) * (66 + 30 * bend) + vv * 36 * uu * uu * uu;
        return [540 + x - 0.245 * z, 823 + y + z * 0.284 - 0.043 * x];
      }

      // Build curved page perimeter polygon.
      ctx.save();
      ctx.beginPath();
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const [x, y] = proj(i / steps, 0);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = 0; i <= steps; i++) {
        const [x, y] = proj(1, i / steps);
        ctx.lineTo(x, y);
      }
      for (let i = steps; i >= 0; i--) {
        const [x, y] = proj(i / steps, 1);
        ctx.lineTo(x, y);
      }
      ctx.closePath();

      const [sx, sy] = proj(0, 0.5);
      const [ex, ey] = proj(1, 0.5);
      const grad = ctx.createLinearGradient(sx, sy, ex, ey);
      const warm = 1 - eased;
      const r1 = Math.round(mix(82, 255, warm)),
        g1 = Math.round(mix(196, 152, warm)),
        b1 = Math.round(mix(255, 92, warm));
      grad.addColorStop(0, `rgba(255,214,160,${(0.06 * alpha).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${r1},${g1},${b1},${(0.16 * alpha).toFixed(3)})`);
      grad.addColorStop(1, `rgba(220,248,255,${(0.32 * alpha).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fill();

      // Luminous glowing leading edge of the turning page.
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const [x, y] = proj(1, i / steps);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${r1},${g1},${b1},${(0.75 * alpha).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Subtle glowing fiber/glyph lines across the turning leaf.
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(210,240,255,${(0.24 * alpha).toFixed(3)})`;
      for (let row = 1; row <= 5; row++) {
        const vv = row / 6;
        ctx.beginPath();
        for (let i = 2; i <= steps - 1; i += 2) {
          const [x, y] = proj(i / steps, vv);
          if (i === 2) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Luminous sparks detaching off the turning page tip!
      for (let s = 0; s < 10; s++) {
        const life = fract(u * 1.8 + hash(p * 37 + s));
        const [tx, ty] = proj(0.72 + 0.28 * hash(s * 13 + p), hash(s * 29 + p));
        const dx = (hash(s * 5 + p) - 0.5) * 44 * life;
        const dy = -life * (65 + 75 * hash(s * 11 + p));
        const sa = fade * Math.sin(life * Math.PI) * alpha * 0.9;
        glow(ctx, tx + dx, ty + dy, 3.2 + 5 * (1 - life), warm > 0.5 ? 'gold' : 'ice', sa);
      }
    }

    // Continuous ambient rising sparks from the open book spine.
    for (let i = 0; i < 42; i++) {
      const life = fract(sec * (0.18 + 0.16 * hash(i + 5)) + hash(i * 3.7));
      const side = i % 2 ? 1 : -1;
      const sx = 540 + side * (20 + hash(i + 11) * 290);
      const sy = 835 - hash(i + 23) * 140;
      const x = sx + Math.sin(life * 5 + i) * 18;
      const y = sy - life * (140 + 130 * hash(i + 41));
      const a = fade * Math.sin(life * Math.PI) * (0.35 + 0.55 * hash(i + 71));
      glow(ctx, x, y, 2.5 + 5.5 * hash(i + 9), side > 0 ? 'amber' : 'cyan', a);
    }
  }

  // Page 05 (work): Continuous particle streams emitted from the central chip
  // flowing smoothly along all 6 curved conduits into the 6 outer tool nodes.
  function fxChip(ctx, sec, fade) {
    const cx = 540,
      cy = 607;
    const lanes = [-1, 0, 1];
    const sides = [-1, 1];
    let idx = 0;
    for (const side of sides) {
      for (const lane of lanes) {
        const end = lane ? 320 : 394;
        const h = lane * 143;
        const col = side < 0 ? 'cyan' : 'mint';
        const nx = cx + side * end,
          ny = cy + h;

        // 18 flowing particles per conduit (108 total!).
        for (let k = 0; k < 18; k++) {
          const speed = 0.42 + 0.24 * hash(idx * 7 + k);
          const t = fract(sec * speed + hash(idx * 31 + k * 5.3));
          const w = (hash(idx * 17 + k) - 0.5) * 0.9;
          const phase = w * 4 + lane + side * 0.5;
          const lx = 94 + (end - 122) * t;
          const ly = h * (0.47 + 0.53 * t * t * (3 - 2 * t)) + (16 + 8 * Math.sin(Math.PI * t)) * (Math.sin(6 * t + phase) + 0.6 * w);
          const x = cx + side * lx,
            y = cy + ly;
          // Tangent velocity for subtle directional light streak.
          const dt = 0.02,
            t2 = Math.min(1, t + dt);
          const lx2 = 94 + (end - 122) * t2;
          const ly2 = h * (0.47 + 0.53 * t2 * t2 * (3 - 2 * t2)) + (16 + 8 * Math.sin(Math.PI * t2)) * (Math.sin(6 * t2 + phase) + 0.6 * w);
          const vx = side * (lx2 - lx),
            vy = ly2 - ly;
          const env = Math.sin(t * Math.PI) ** 0.65;
          const r = 3.2 + 5.2 * hash(k * 11 + idx);
          streak(ctx, x, y, vx, vy, 18 + 14 * env, 2.1, col, fade * env * 0.72);
          glow(ctx, x, y, r, k % 4 === 0 ? 'white' : col, fade * env * 0.9);
        }

        // Subtle pulse ring arriving at each peripheral tool node.
        const pulse = fract(sec * 0.55 + idx * 0.17);
        const rad = 39 + pulse * 26;
        const pa = fade * (1 - pulse) * Math.min(1, pulse * 6) * 0.42;
        if (pa > 0.01) {
          const [rr, gg, bb] = PALETTE[col];
          ctx.strokeStyle = `rgba(${rr},${gg},${bb},${pa.toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(nx, ny, rad, 0, TAU);
          ctx.stroke();
        }
        idx++;
      }
    }

    // Core chip spark release.
    for (let i = 0; i < 20; i++) {
      const life = fract(sec * 0.35 + hash(i * 9.1));
      const a = hash(i * 13.7) * TAU;
      const dist = 28 + life * 95;
      glow(ctx, cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, 3.5 + 4 * (1 - life), 'ice', fade * Math.sin(life * Math.PI) * 0.55);
    }
  }

  // Page 06 (rhythm): Delicate luminous particle scan sweeping around the tilted
  // 24-hour orbital theatre ellipse (540, 488), shedding subtle fading sparks.
  function fxRhythm(ctx, sec, fade, visual) {
    if (visual === 'ridge') {
      const u = fract(sec * 0.18);
      const sx = 110 + u * 860;
      const grad = ctx.createLinearGradient(sx - 90, 0, sx + 12, 0);
      grad.addColorStop(0, 'rgba(116,245,255,0)');
      grad.addColorStop(0.85, `rgba(116,245,255,${(0.18 * fade).toFixed(3)})`);
      grad.addColorStop(1, `rgba(255,255,255,${(0.32 * fade).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(sx - 90, 390, 102, 430);
      for (let i = 0; i < 24; i++) {
        const life = fract(sec * 0.45 + hash(i * 7.3));
        const x = sx - life * 85;
        const y = 440 + hash(i * 19) * 330 - life * 24;
        glow(ctx, x, y, 2.5 + 4 * (1 - life), i % 3 ? 'cyan' : 'violet', fade * Math.sin(life * Math.PI) * 0.7);
      }
      return;
    }

    // Exact tilted projection from src/report/light.cjs theatre()
    const proj = (angle, r) => {
      const x = r * Math.cos(angle),
        y = r * Math.sin(angle);
      const sc = 1 / (1 - y * 0.000085);
      return [540 + x * sc, 488 + (0.67 * y - 0.22 * x) * sc];
    };

    const head = (sec * 0.62) % TAU;
    const sweepArc = 0.58;
    // Soft translucent scanning sector wedge.
    const steps = 16;
    for (let s = 0; s < steps; s++) {
      const f = s / steps;
      const a0 = head - sweepArc * (1 - f);
      const a1 = head - sweepArc * (1 - (s + 1) / steps);
      const [ix0, iy0] = proj(a0, 278);
      const [ox0, oy0] = proj(a0, 498);
      const [ox1, oy1] = proj(a1, 498);
      const [ix1, iy1] = proj(a1, 278);
      ctx.beginPath();
      ctx.moveTo(ix0, iy0);
      ctx.lineTo(ox0, oy0);
      ctx.lineTo(ox1, oy1);
      ctx.lineTo(ix1, iy1);
      ctx.closePath();
      const a = fade * f * f * 0.14;
      ctx.fillStyle = `rgba(118,226,255,${a.toFixed(3)})`;
      ctx.fill();
    }

    // Crisp faint leading scan ray.
    const [liX, liY] = proj(head, 276);
    const [loX, loY] = proj(head, 504);
    ctx.strokeStyle = `rgba(195,245,255,${(0.45 * fade).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(liX, liY);
    ctx.lineTo(loX, loY);
    ctx.stroke();

    // Subtle glowing scan particles trailing behind the sweeping ray and fading out.
    for (let i = 0; i < 48; i++) {
      const lag = hash(i * 11.3) * 0.95;
      const a = head - lag * 0.85;
      const rad = 285 + hash(i * 23.7) * 205;
      const [px, py] = proj(a, rad);
      const drift = lag * 18;
      const alpha = fade * Math.pow(1 - lag, 1.6) * (0.45 + 0.55 * hash(i * 5));
      glow(ctx, px, py - drift, 2.2 + 4.5 * (1 - lag), i % 4 === 0 ? 'gold' : 'cyan', alpha);
    }
  }

  // Page 08 (thread): Slow, majestic golden solar corona flame wisps + gentle embers.
  function fxSun(ctx, sec, fade) {
    const cx = 540,
      cy = 726;
    for (let i = 0; i < 12; i++) {
      const baseA = (i / 12) * TAU + sec * 0.055;
      const wave = 0.5 + 0.5 * Math.sin(sec * 0.85 + i * 1.9);
      const r0 = 26,
        r1 = 54 + 32 * wave;
      const bend = Math.sin(sec * 0.72 + i * 2.7) * 0.2;
      const x0 = cx + Math.cos(baseA) * r0,
        y0 = cy + Math.sin(baseA) * r0;
      const xm = cx + Math.cos(baseA + bend) * ((r0 + r1) * 0.54),
        ym = cy + Math.sin(baseA + bend) * ((r0 + r1) * 0.54);
      const x1 = cx + Math.cos(baseA + bend * 1.45) * r1,
        y1 = cy + Math.sin(baseA + bend * 1.45) * r1;
      const grad = ctx.createLinearGradient(x0, y0, x1, y1);
      grad.addColorStop(0, `rgba(255,212,132,${(0.3 * fade * (0.6 + 0.4 * wave)).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(255,112,38,${(0.18 * fade * wave).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255,90,24,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 6 + 6 * wave;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(xm, ym, x1, y1);
      ctx.stroke();
    }

    for (let i = 0; i < 36; i++) {
      const life = fract(sec * (0.1 + 0.08 * hash(i + 3)) + hash(i * 4.9));
      const a = hash(i * 17.3) * TAU + life * (hash(i) < 0.5 ? 0.32 : -0.32);
      const r = 24 + life * (62 + 64 * hash(i + 9));
      const alpha = fade * Math.sin(life * Math.PI) ** 0.9 * (0.38 + 0.45 * hash(i + 21));
      glow(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.2 + 4.2 * (1 - life), i % 3 ? 'amber' : 'gold', alpha);
    }
  }

  // Page-specific internal live animations.
  // Scenes with native GPU WebGL particle shaders (04, 05, 07, 09, 10, 12, 13, 14, 15)
  // animate their own 30k-269k particles directly on the GPU when hasLive is true,
  // avoiding any mismatch between static base particles and overlay dots!
  function renderPageFX(ctx, page, v, sec, fade = 1, hasLive = false) {
    if (fade <= 0.005) return;
    const art = v?.art || '';
    const vis = v?.visual || '';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(0, stageY(page, v));

    switch (page) {
      case 'cover': {
        if (['bloom', 'bloomFlux', 'porthole'].includes(art)) {
          // Rising star-pollen from wild cosmos flowers + soft CRT glow glint + green power LED pulse.
          for (let i = 0; i < 64; i++) {
            const life = fract(sec * (0.14 + 0.14 * hash(i + 3)) + hash(i * 5.7));
            const sx = 40 + hash(i * 11.3) * 1000;
            const sy = 880 + hash(i * 17.9) * 480;
            const x = sx + Math.sin(life * 5 + i) * 26 + life * 18;
            const y = sy - life * (190 + 180 * hash(i + 29));
            const a = fade * Math.sin(life * Math.PI) * (0.35 + 0.55 * hash(i + 41));
            const col = i % 3 === 0 ? 'gold' : i % 3 === 1 ? 'ice' : 'rose';
            glow(ctx, x, y, 2.4 + 5.2 * hash(i + 7), col, a);
          }
          // Subtle warm sunrise rays shimmering inside CRT glass (540, 752).
          const pulse = 0.5 + 0.5 * Math.sin(sec * 1.7);
          glow(ctx, 540, 768, 72 + 12 * pulse, 'gold', fade * (0.12 + 0.08 * pulse));
          // Green CRT power LED soft pulse.
          const ledX = art === 'porthole' ? 636 : 693,
            ledY = art === 'porthole' ? 1014 : 1010;
          glow(ctx, ledX, ledY, 10 + 4 * pulse, 'mint', fade * (0.35 + 0.35 * pulse));
        } else if (['loft', 'shore', 'tide', 'swell'].includes(art)) {
          // Shimmering ocean water glints + gentle terminal cursor blink.
          for (let i = 0; i < 48; i++) {
            const life = fract(sec * (0.35 + 0.3 * hash(i + 1)) + hash(i * 8.3));
            const x = 60 + hash(i * 13.1) * 960;
            const y = 760 + hash(i * 19.7) * 580;
            const a = fade * Math.sin(life * Math.PI) ** 2 * 0.55;
            glow(ctx, x, y, 2 + 4 * hash(i + 5), i % 3 ? 'ice' : 'gold', a);
          }
        } else {
          // Paper plane wake: continuous luminous trail sparks streaming down-left!
          for (let i = 0; i < 76; i++) {
            const life = fract(sec * (0.28 + 0.22 * hash(i + 2)) + hash(i * 6.1));
            const sx = mix(920, 408, hash(i * 13)) + (hash(i * 19) - 0.5) * 80;
            const sy = mix(330, 890, hash(i * 13)) + (hash(i * 23) - 0.5) * 60;
            const x = sx - life * (220 + 180 * hash(i + 7)) + Math.sin(life * 6 + i) * 28;
            const y = sy + life * (190 + 170 * hash(i + 11));
            const a = fade * Math.sin(life * Math.PI) * (0.38 + 0.55 * hash(i + 31));
            streak(ctx, x, y, -1.1, 0.9, 14 + 12 * (1 - life), 1.6, i % 4 === 0 ? 'amber' : 'ice', a * 0.65);
            glow(ctx, x, y, 2.2 + 4.4 * (1 - life), i % 4 === 0 ? 'gold' : 'ice', a);
          }
        }
        break;
      }
      case 'days': {
        // Continuous solar-wind particles detaching from curved Earth limb (832, 1128, r=675).
        for (let i = 0; i < 72; i++) {
          const life = fract(sec * (0.18 + 0.18 * hash(i + 4)) + hash(i * 7.1));
          const a = -0.84 + hash(i * 13.7) * 1.15;
          const r = 675 + life * (58 + 74 * hash(i + 19));
          const x = 832 + r * Math.sin(a) + (hash(i * 29) - 0.5) * 22 * life;
          const y = 1128 - r * Math.cos(a) - life * 16;
          if (y > 545 || x > 1075) continue;
          const warm = Math.abs(x - 772) < 130;
          const alpha = fade * Math.sin(life * Math.PI) * (0.4 + 0.55 * hash(i + 41));
          glow(ctx, x, y, 2.2 + 4.8 * (1 - life), warm ? 'gold' : 'cyan', alpha);
        }
        const sh = 0.5 + 0.5 * Math.sin(sec * 2.1);
        glow(ctx, 772, 456, 48 + 14 * sh, 'gold', fade * (0.16 + 0.1 * sh));
        break;
      }
      case 'usage': {
        fxBook(ctx, sec, fade);
        break;
      }
      case 'models': {
        // Native GPU per-strand braid wave runs when hasLive is true.
        if (hasLive) break;
        for (let i = 0; i < 48; i++) {
          const life = fract(sec * (0.2 + 0.18 * hash(i + 5)) + hash(i * 4.3));
          const u = fract(hash(i * 11.7) + sec * 0.05);
          const x = 15 + u * 1050;
          const baseY = 459 + 34 * Math.sin(u * 7.4 - 0.88) + Math.sin(u * 8 + hash(i) * TAU) * (24 + 46 * u);
          const y = baseY - life * (44 + 54 * hash(i + 17)) * (i % 2 ? 1 : -0.7);
          const pal = ['cyan', 'violet', 'rose', 'amber', 'gold'];
          const col = pal[Math.min(4, Math.floor(u * 5))];
          glow(ctx, x, y, 2.2 + 4.4 * (1 - life), col, fade * Math.sin(life * Math.PI) * 0.7);
        }
        break;
      }
      case 'work': {
        // Native GPU chip-to-node stream animates all 39k+ particles when hasLive is true.
        if (!hasLive) fxChip(ctx, sec, fade);
        break;
      }
      case 'rhythm': {
        // Subtle sparse particles gently orbiting along the outer rim of the 24h ring.
        if (vis === 'ridge') break;
        for (let i = 0; i < 30; i++) {
          const spd = 0.11 + 0.05 * hash(i * 3.7);
          const a = hash(i * 19.3) * TAU + sec * spd;
          const r = 510 + hash(i * 11.1) * 34;
          const rx = r * Math.cos(a),
            ry = r * Math.sin(a);
          const sc = 1 / (1 - ry * 0.000085);
          const x = 540 + rx * sc;
          const y = 488 + (0.67 * ry - 0.22 * rx) * sc;
          const tw = 0.35 + 0.65 * Math.sin(sec * 1.8 + i * 2.3) ** 2;
          glow(ctx, x, y, 2.2 + 3.4 * hash(i * 7.1), i % 3 === 0 ? 'gold' : 'ice', fade * tw * 0.72);
        }
        break;
      }
      case 'typing': {
        if (hasLive) break;
        for (let i = 0; i < 42; i++) {
          const life = fract(sec * (0.2 + 0.16 * hash(i + 7)) + hash(i * 5.9));
          const a = hash(i * 19.3) * TAU - sec * 0.25;
          const rad = Math.sqrt(hash(i * 13.1)) * 310;
          const x = 510 + Math.cos(a) * rad;
          const y = 605 + Math.sin(a) * rad * 0.42 + Math.cos(a) * rad * 0.14 - life * (40 + 48 * hash(i + 2));
          glow(ctx, x, y, 2.2 + 4 * (1 - life), i % 2 ? 'cyan' : 'violet', fade * Math.sin(life * Math.PI) * 0.58);
        }
        break;
      }
      case 'thread': {
        fxSun(ctx, sec, fade);
        break;
      }
      case 'uses': {
        // Native GPU galaxy rotation spins all 86.5k stars when hasLive is true.
        if (hasLive) break;
        for (let i = 0; i < 48; i++) {
          const arm = i % 5;
          const life = fract(sec * (0.18 + 0.14 * hash(i + 3)) + hash(i * 6.7));
          const rad = 28 + hash(i * 17.3) * 215 + life * 20;
          const a = (arm * TAU) / 5 - rad * 0.0136 + sec * 0.24;
          const lx = rad * Math.cos(a),
            ly = rad * Math.sin(a) * 0.536;
          const x = 833 + 0.85 * lx + 0.527 * ly;
          const y = 266 - 0.527 * lx + 0.85 * ly;
          const col = rad < 85 ? 'gold' : i % 3 === 0 ? 'rose' : i % 3 === 1 ? 'violet' : 'cyan';
          glow(ctx, x, y, 2.2 + 4.4 * (1 - life), col, fade * Math.sin(life * Math.PI) * 0.68);
        }
        break;
      }
      case 'direction': {
        // Native GPU partnership shader flows all 146k braided particles when hasLive is true.
        if (hasLive) break;
        const linked = vis === 'faders';
        for (const sign of [-1, 1]) {
          const col = sign < 0 ? 'cyan' : 'rose';
          for (let k = 0; k < 40; k++) {
            const t = fract(sec * (0.2 + 0.1 * hash(k + sign * 9)) + hash(k * 7.3 + sign));
            let x, y;
            if (linked) {
              const a = t * TAU * sign;
              x = 540 + sign * 126 + 167 * Math.cos(a);
              y = 610 - 121 * Math.sin(a);
            } else {
              const env = Math.pow(Math.sin(Math.PI * t), 0.69);
              const a = TAU * (t * 1.61 - 0.054);
              const x0 = (t - 0.5) * 816;
              const y0 = -sign * env * 126 * Math.cos(a);
              x = 540 + x0 * 0.995 - y0 * 0.1;
              y = 610 + x0 * 0.1 + y0 * 0.995;
            }
            const env = linked ? 0.85 : Math.sin(t * Math.PI) ** 0.6;
            const spread = (hash(k * 19 + sign) - 0.5) * 24;
            glow(ctx, x, y + spread, 2.4 + 4 * hash(k * 5), col, fade * env * 0.78);
          }
        }
        break;
      }
      case 'phrases': {
        // Microphone concentric ripples removed — keep only subtle ambient particle release.
        if (vis === 'well') {
          for (let i = 0; i < 52; i++) {
            const life = fract(sec * (0.18 + 0.14 * hash(i + 5)) + hash(i * 4.7));
            const rad = mix(360, 125, life);
            const a = hash(i * 13.7) * TAU + life * 2.4 + sec * 0.25;
            const px = Math.cos(a) * rad,
              py = Math.sin(a) * rad * 0.36;
            glow(ctx, 557 + px, 1102 + py - px * 0.133, 2.1 + 4.2 * (1 - life), i % 3 ? 'mint' : 'cyan', fade * Math.sin(life * Math.PI) * 0.7);
          }
        } else {
          for (let i = 0; i < 40; i++) {
            const life = fract(sec * (0.2 + 0.14 * hash(i + 2)) + hash(i * 7.9));
            const side = i % 2 ? 1 : -1;
            const x = 540 + side * (56 + life * (170 + 120 * hash(i + 9)));
            const y = 1110 + (hash(i * 17) - 0.5) * (84 + life * 64) + Math.sin(life * 6 + i) * 10;
            glow(ctx, x, y, 2 + 4 * (1 - life), 'ice', fade * Math.sin(life * Math.PI) * 0.64);
          }
        }
        break;
      }
      case 'courtesy': {
        // Native GPU relay shader counter-rotates all 120k+ comet particles when hasLive is true.
        if (hasLive && vis === 'relay') break;
        if (vis === 'relay') {
          for (const side of [-1, 1]) {
            const col = side < 0 ? 'cyan' : 'gold';
            for (let k = 0; k < 38; k++) {
              const t = fract(sec * (0.16 + 0.06 * hash(k + side * 5)) * side + hash(k * 6.3));
              const a = t * TAU + 0.91;
              const x0 = 258 * Math.cos(a),
                y0 = 146 * Math.sin(a);
              const x = 539 + side * (201 - x0) + (hash(k * 13) - 0.5) * 18;
              const y = 686 + side * (96 - y0 + 0.097 * x0) + (hash(k * 17) - 0.5) * 18;
              glow(ctx, x, y, 2.4 + 4 * hash(k * 5), col, fade * 0.75);
            }
          }
        } else {
          for (let i = 0; i < 36; i++) {
            const life = fract(sec * (0.14 + 0.12 * hash(i + 5)) + hash(i * 8.1));
            const x = 140 + hash(i * 11.3) * 800 + Math.sin(life * 4 + i) * 14;
            const y = 960 - life * 420;
            glow(ctx, x, y, 2 + 4 * hash(i + 9), i % 2 ? 'ice' : 'violet', fade * Math.sin(life * Math.PI) * 0.55);
          }
        }
        break;
      }
      case 'style': {
        // Native GPU polarity shader flows all 76k particles when hasLive is true.
        if (hasLive && vis === 'polarity') break;
        for (const side of [-1, 1]) {
          const col = side < 0 ? 'cyan' : 'amber';
          for (let k = 0; k < 34; k++) {
            const t = fract(sec * (0.2 + 0.12 * hash(k + side * 7)) + hash(k * 5.9));
            const inner = t < 0.42;
            const u = inner ? t / 0.42 : (t - 0.42) / 0.58;
            const a = inner ? (u - 1) * Math.PI : u * Math.PI;
            const r = (inner ? 78 : 156) + (hash(k * 17) - 0.5) * 24;
            const x0 = (inner ? 78 : 0) + r * Math.cos(a),
              y0 = r * Math.sin(a);
            const x = 827 + side * (x0 * 0.82 + y0 * 0.57);
            const y = 259 + side * (y0 * 0.82 - x0 * 0.57);
            glow(ctx, x, y, 2.2 + 4 * (1 - t * 0.5), col, fade * Math.sin(t * Math.PI) * 0.75);
          }
        }
        break;
      }
      case 'impression': {
        // Native GPU likeness shader peels all 180k stardust particles when hasLive is true.
        if (hasLive && vis === 'likeness') break;
        for (let i = 0; i < 64; i++) {
          const life = fract(sec * (0.18 + 0.16 * hash(i + 3)) + hash(i * 4.7));
          if (vis === 'likeness') {
            const sy = 500 + hash(i * 17.3) * 740;
            const sx = 610 + Math.sin((sy - 500) * 0.008) * 90 + hash(i * 11) * 140;
            const x = sx + life * (220 + 160 * hash(i + 19));
            const y = sy - life * life * 85 + Math.sin(life * 5 + sy * 0.02) * 20;
            const pal = ['cyan', 'violet', 'rose', 'gold'];
            glow(ctx, x, y, 2.2 + 4 * (1 - life), pal[i % 4], fade * Math.sin(life * Math.PI) * 0.72);
          } else {
            const a = hash(i * 23.1) * TAU;
            const r = 18 + life * (200 + 110 * hash(i + 7));
            const x = 836 + Math.cos(a) * r;
            const y = 838 + Math.sin(a) * r;
            if (x < 430 || x > 1070 || y < 400 || y > 1320) continue;
            glow(ctx, x, y, 2.2 + 4.4 * (1 - life), i % 2 ? 'cyan' : 'violet', fade * Math.sin(life * Math.PI) * 0.7);
          }
        }
        break;
      }
      case 'letter': {
        // Native GPU letter shader rises all 27k jade envelope particles when hasLive is true.
        if (hasLive) break;
        for (let i = 0; i < 80; i++) {
          const life = fract(sec * (0.14 + 0.14 * hash(i + 9)) + hash(i * 5.3));
          const s = hash(i * 13.7) * 2 - 1;
          const x = 540 + s * (165 + life * 280) + Math.sin(life * 4.5 + s * 3) * 20;
          const y = 958 - 85 * Math.abs(s) - life * (270 + 160 * hash(i + 23)) - 0.1 * (x - 540);
          glow(ctx, x, y, 2.1 + 4.6 * (1 - life), i % 3 === 0 ? 'white' : 'mint', fade * Math.sin(life * Math.PI) * 0.75);
        }
        break;
      }
      case 'closing': {
        // Serene golden-amber & frost-cyan light motes rising upward through the light gate (540, 760).
        for (let i = 0; i < 96; i++) {
          const life = fract(sec * (0.12 + 0.14 * hash(i + 5)) + hash(i * 6.9));
          const lane = hash(i * 17.1) * 2 - 1;
          const x = 540 + lane * (110 + 360 * Math.pow(Math.abs(lane), 1.4)) + Math.sin(life * 4 + i) * 18;
          const y = 1040 - life * (520 + 260 * hash(i + 13));
          const col = i % 2 === 0 ? 'gold' : 'ice';
          const alpha = fade * Math.sin(life * Math.PI) * (0.36 + 0.58 * hash(i + 37));
          glow(ctx, x, y, 2.2 + 5.2 * (1 - life * 0.6), col, alpha);
        }
        break;
      }
    }

    ctx.restore();
  }

  // Cross-page Particle Morph Bridge: 380 particles detach from Page A's exact
  // visual sculpture, curve across deep space with luminous comet trails, and
  // blossom directly into Page B's exact visual sculpture!
  function renderBridge(ctx, a, b, u, kind) {
    const p = clamp(u);
    if (p <= 0.002 || p >= 0.998) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (kind === 'portal') {
      const isGarden = ['bloom', 'bloomFlux', 'porthole'].includes(a?.v?.art);
      if (isGarden) {
        // Solar Migration: carry the glowing CRT sun from (540, 770) along a graceful
        // upward-right arc directly onto Page 02's sunrise position (772, 456)!
        const move = easeInOut(clamp((p - 0.1) / 0.66));
        const mt = 1 - move;
        // Quadratic Bezier arc with gentle celestial lift.
        const sx = 540,
          sy = 770 + stageY(a.page, a.v);
        const cx = 610,
          cy = 555 + (stageY(a.page, a.v) + 120) / 2;
        const ex = 772,
          ey = 456 + 120;
        const x = mt * mt * sx + 2 * mt * move * cx + move * move * ex;
        const y = mt * mt * sy + 2 * mt * move * cy + move * move * ey;

        // Smooth fade-in as cover dissolves and smooth blend-out as Page 02's sunrise locks in.
        const sunAlpha = easeOut(clamp(p / 0.16)) * (1 - easeInOut(clamp((p - 0.74) / 0.24)));
        const coreR = mix(56, 26, move);
        const haloR = mix(145, 92, move);

        // Warm outer solar atmosphere + luminous inner sun disc.
        glow(ctx, x, y, haloR * 1.45, 'amber', sunAlpha * 0.45);
        glow(ctx, x, y, haloR, 'gold', sunAlpha * 0.78);
        glow(ctx, x, y, coreR * 1.25, 'white', sunAlpha * 0.96);

        // Anamorphic horizontal dawn flare blooming as the sun reaches the Earth limb!
        const flareW = mix(40, 260, Math.pow(move, 1.4));
        const flareA = sunAlpha * (0.18 + 0.62 * move);
        const fGrad = ctx.createLinearGradient(x - flareW, y, x + flareW, y);
        fGrad.addColorStop(0, 'rgba(255,204,136,0)');
        fGrad.addColorStop(0.38, `rgba(255,198,130,${(flareA * 0.42).toFixed(3)})`);
        fGrad.addColorStop(0.5, `rgba(255,248,232,${flareA.toFixed(3)})`);
        fGrad.addColorStop(0.62, `rgba(160,232,255,${(flareA * 0.42).toFixed(3)})`);
        fGrad.addColorStop(1, 'rgba(160,232,255,0)');
        ctx.fillStyle = fGrad;
        ctx.fillRect(x - flareW, y - 2.5, flareW * 2, 5);

        // Luminous stardust wake trailing behind the migrating sun!
        for (let i = 0; i < 95; i++) {
          const lag = hash(i * 7.3) * 0.42;
          const m = clamp(move - lag);
          if (m <= 0.005 || m >= 0.995) continue;
          const lm = 1 - m;
          const tx = lm * lm * sx + 2 * lm * m * cx + m * m * ex;
          const ty = lm * lm * sy + 2 * lm * m * cy + m * m * ey;
          const spread = (hash(i * 19.1) - 0.5) * (24 + lag * 160);
          const spreadY = (hash(i * 23.7) - 0.5) * (24 + lag * 140);
          const pa = sunAlpha * Math.pow(1 - lag / 0.42, 1.4) * Math.sin(move * Math.PI) * 0.85;
          glow(ctx, tx + spread, ty + spreadY, 2.2 + 4.4 * (1 - lag), i % 3 === 0 ? 'ice' : 'gold', pa);
        }
        ctx.restore();
        return;
      }
      // Classic shallow-sea CRT portal light streaks for loft/shore covers.
      const count = 140;
      const intensity = Math.sin(p * Math.PI) ** 0.7;
      for (let i = 0; i < count; i++) {
        const ang = hash(i * 11.7) * TAU;
        const life = fract(p * 1.45 + hash(i * 5.3));
        const r = Math.pow(life, 1.7) * 760;
        const x = 540 + Math.cos(ang) * r;
        const y = 872 + Math.sin(ang) * r;
        const alpha = intensity * Math.sin(life * Math.PI) * 0.8;
        streak(ctx, x, y, Math.cos(ang), Math.sin(ang), 24 + 75 * life, 2.2, i % 3 ? 'ice' : 'gold', alpha * 0.78);
        glow(ctx, x, y, 2.5 + 4.5 * life, i % 3 ? 'ice' : 'gold', alpha);
      }
      ctx.restore();
      return;
    }

    if (!a || !b) {
      ctx.restore();
      return;
    }

    const N = 380;
    const swirlDir = hash(a.page.length * 13 + b.page.length * 7) < 0.5 ? 1 : -1;

    for (let i = 0; i < N; i++) {
      const src = sampleShape(a.page, a.v, i, N);
      const dst = sampleShape(b.page, b.v, i, N);

      // Organic per-particle staggered launch and arrival windows.
      const stagger = hash(i * 3.17) * 0.22;
      const local = clamp((p - stagger) / (1 - 0.22));
      if (local <= 0.001 || local >= 0.999) continue;

      const t = easeInOut(local);
      const mt = 1 - t;

      // Build graceful curved cubic-Bezier arc with gentle orbital swirl.
      const dx = dst.x - src.x,
        dy = dst.y - src.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = -dy / dist,
        ny = dx / dist;
      const arc = swirlDir * (110 + 190 * (hash2(i, 1) - 0.3)) * (0.45 + 0.55 * Math.min(1, dist / 450));
      const spread = (hash2(i, 2) - 0.5) * 160;

      const c1x = mix(src.x, dst.x, 0.32) + nx * arc + spread;
      const c1y = mix(src.y, dst.y, 0.32) + ny * arc + (hash2(i, 3) - 0.5) * 140;
      const c2x = mix(src.x, dst.x, 0.68) + nx * arc * 0.65 - spread * 0.6;
      const c2y = mix(src.y, dst.y, 0.68) + ny * arc * 0.65 + (hash2(i, 4) - 0.5) * 140;

      // Position on cubic Bezier.
      const x = mt * mt * mt * src.x + 3 * mt * mt * t * c1x + 3 * mt * t * t * c2x + t * t * t * dst.x;
      const y = mt * mt * mt * src.y + 3 * mt * mt * t * c1y + 3 * mt * t * t * c2y + t * t * t * dst.y;

      // Exact derivative for luminous velocity streak.
      const vx =
        3 * mt * mt * (c1x - src.x) + 6 * mt * t * (c2x - c1x) + 3 * t * t * (dst.x - c2x);
      const vy =
        3 * mt * mt * (c1y - src.y) + 6 * mt * t * (c2y - c1y) + 3 * t * t * (dst.y - c2y);

      const env = Math.sin(local * Math.PI) ** 0.72;
      const speedNorm = Math.min(1, Math.hypot(vx, vy) / 900);
      const color = t < 0.48 ? src.color : dst.color;
      const baseR = 2.4 + 4.8 * hash2(i, 5);

      if (speedNorm > 0.14) {
        streak(ctx, x, y, vx, vy, 12 + 34 * speedNorm * env, 1.85, color, env * 0.68);
      }
      glow(ctx, x, y, baseR * (0.75 + 0.5 * env), i % 9 === 0 ? 'white' : color, env * 0.92);
    }

    ctx.restore();
  }

  return {
    W,
    H,
    sampleShape,
    renderPageFX,
    renderBridge,
  };
})();
if (typeof module !== 'undefined') module.exports = CosmosFX;
