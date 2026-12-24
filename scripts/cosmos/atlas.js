// Earth at the terminator. Only a fine field of distant stars above the limb.
function sunrise() {
  stars(10500);
  field(`
 vec2 q=p-vec2(832.,1128.);
 float a=atan(q.x,-q.y),r=length(q),d=r-675.;
 float n=clouds(p*.022);
 vec3 amber=vec3(1.,.49,.23);
 float sun=bell((a+.089)/.155);
 vec3 ink=mix(vec3(.076,.32,1.),amber,sun);
 c+=ink*exp(-abs(d)/22.)*(.39+sun);
 c+=ice*bell(d/2.7)*1.4;
 c+=ink*(.134+.24*sun)*bell(d/127.)*n;
 if(d<0.){
 vec2 land=vec2(a*786.,sqrt(-d)*36.);
 float cloud=clouds(land*.031+n*2.);
 float coast=clouds(land*.008);
 float cities=pow(noise(land*.37),5.)*bell((coast-.48)/.048);
 c+=ice*(.13+cloud)*pow(cloud,3.)*exp(d/42.)+amber*cities*exp(d/65.);
 }
 c+=ice*bell((x-772.)/216.)*bell((y-440.)/122.)*n*.13;
 c+=vec3(1.,.69,.43)*(bell(length(p-vec2(772.,456.))/39.)*3.+bell((y-456.)/1.8)*bell((x-772.)/226.));
 c*=1.-smoothstep(495.,572.,y);
 `);
}
function instrument() {
  stars();
  field(`
 vec2 q=p-vec2(780.,988.);
 float r=length(q),a=atan(q.y,q.x);
 vec3 ink=mix(vec3(.01,.18,1.),vec3(.95,.015,.55),.48+.46*cos(a*2.-1.));
 ink=mix(ink,vec3(.02,1.,.76),pow(.5+.5*cos(a+.51),6.));
 c+=ink*bell((r-157.)/53.)*(.16+.28*noise(vec2(a*122.,r*.04)));
 c+=ink*(.08*bell(r/145.)+.22*bell((r-147.)/29.));
 c+=ice*(.44*bell((r-148.)/1.)+.23*bell((r-82.)/.61));
 c+=ink*bell((r-48.)/28.)*(.044+.062*cos(r*1.95)+.078*noise(vec2(a*84.,1.)));
 c+=ice*bell((r-16.)/1.4)*.35;
 c+=vec3(.8,.49,.29)*bell(r/13.)*.6;
 `);
}
// Transparent curved leaves, sorted from back to front. UVs stay on each
// sheet, so runes follow its bend and disappear over the curled edge.
function book() {
  stars();
  field(`
 vec2 q=p-vec2(542.,808.);
 c+=vec3(.13,.26,.77)*bell(q.x/397.)*bell(q.y/112.)*.46;
 c+=ice*bell(q.x/260.)*bell((q.y-99.)/3.)*.54;
 c+=vec3(.99,.64,.4)*bell(q.x/127.)*bell(q.y/147.)*.18;
 `);
  let index = 1;
  for (const side of [-1, 1]) {
    for (let k = 0; k < 17; k++) {
      const f = k / 16,
        t = pow(f, 1.52),
        end = side > 0 ? 1.21 : 1.11;
      const lift = 0.07 + t * end,
        angle = lift + 0.1 * sin(k * 0.75) * t;
      const hue = side === 1 ? 6.72 - 2.83 * f : 2.54 + 1.31 * f;
      function leaf(u, v) {
        const theta = angle + sin(v * 3.1 + f * 5) * (0.038 + t * 0.213);
        const reach = u * (371 + sin(6 * f) * 14);
        const z = (v - 0.5) * 406 + sin(u * PI) * 45 - 25;
        const x = side * reach * cos(theta);
        const y = -reach * sin(theta) - sin(u * PI) * (67 + 22 * t) + v * 39 * pow(u, 3);
        return [540 + x - 0.245 * z, 823 + y + z * 0.284 - 0.043 * x, z + x * 0.16];
      }
      sheet(
        72,
        28,
        leaf,
        `
 float f=${f.toFixed(5)};
 vec3 ink=spectral(${hue.toFixed(5)}+v*.41+u*.21);
 vec2 uv=coord*vec2(48.,45.);
 float mark=bit(uv,hash(floor(uv)));
 float d=min((1.-u)*388.,min(v,1.-v)*408.);
 float hair=stroke(d,1.22)+.33*stroke(d-3.5,.29);
 float fibres=pow(noise(vec2(u*3.,v*161.)),6.);
 float glint=pow(.5+.5*cos(u*9.+v*5.+f*11.),9.);
 float lit=pow(rim,3.)+.8*glint+.32*mark;
 c=ink*(.051+lit*.34+fibres*.72)+ice*pow(rim,7.)*.54;
 c+=mix(ink,vec3(1.),.6)*hair*(1.42+glint*2.44);
 c+=ink*exp(-d/7.)*.23+vec3(1.,.73,.48)*exp(-u*4.)*.35;
 alpha=min(1.,.175+hair*.82);
 `,
        index++,
      );
      for (let i = 0; i < 820; i++) {
        const u = random(),
          v = random() ** 0.55;
        const [x, y, z] = leaf(u, v);
        const s = random() ** 6,
          b = s * min(1, max(0, (y - 429) / 143));
        const C = side === 1 ? [1, 0.46, 0.26] : [0.31, 0.63, 1];
        point(x + (random() - 0.5) * 88, y - random() ** 3 * 95, z, 1.2 + random() ** 5 * 5, b * 2.17, C);
      }
    }
  }
  field(
    `
 vec2 q=p-vec2(492.,893.);
 c+=vec3(1.,.7,.44)*(bell(length(q)/13.)*3.+bell(q.y/1.7)*bell(q.x/121.));
 `,
    60,
  );
}

// Project subpixel strands as additive points. No opaque surfaces or depth
// masks, so closely spaced threads build up into bright folds.
const saturate = (x) => max(0, min(1, x));
function prism(v) {
  return [0.55 + 0.45 * cos(v), 0.56 + 0.44 * cos(v - 2.1), 0.58 + 0.42 * cos(v - 4.2)];
}
function spark(x, y, r, light, ink) {
  if (light > 0) point(x, y, 0, r * 1.94, light, ink);
}
// A woven 3-D strip. Vary the spacing in projection so that folded sheets
// form caustics without any painted highlights.
function braid() {
  stars();
  for (let j = 0; j < 228; j++) {
    const t = j / 227,
      v = t * TAU;
    for (let k = 0; k < 1180; k++) {
      const u = k / 1180,
        x = u * 1130 - 25;
      const a = u * 8 + v * 0.9;
      const y =
        459 +
        32 * sin(u * 7.4 - 0.88) +
        sin(a) * (26 + 51 * u) +
        26 * sin(u * 12 - v * 1.04) +
        14 * cos(u * 14 - v * 2);
      const c = prism(u * 4.1 + 2.9 + t * 0.42);
      const q = j % 7 === 0;
      spark(x, y, 1.36, (q ? 0.31 : 0.029) * (0.5 + u), c);
      if (q && k % 6 === 0) spark(x, y, 1.6 + random(), 0.44, c);
      if (random() < 0.036)
        spark(x, y + (random() - 0.5) * 160, 1.3 + random() ** 5 * 2, random() ** 3 * 0.55, c);
    }
  }
}
// A branching vascular network with photoreceptive endpoints and tiny axons.
function portrait() {
  stars();
  // Preserve the original branching sequence, independent of the sky pass.
  seed = 3992158354;
  function grow(x, y, theta, len, depth, hue) {
    let a = theta,
      bend = (random() - 0.5) * 0.85;
    const c = prism(hue);
    for (let k = 0; k < len; k++) {
      const t = k / len;
      a += bend / len + (random() - 0.5) * 0.055;
      const dx = cos(a),
        dy = sin(a);
      x += dx;
      y += dy;
      const shade = saturate((x - 421) / 208) * saturate((y - 391) / 109) * saturate((1320 - y) / 104);
      // Overlap two small light samples per step to keep fine branches continuous.
      const diameter = 1.58 + depth * 0.125;
      point(x, y, 0, diameter, 0.36 * shade, c);
      point(x - 0.5 * dx, y - 0.5 * dy, 0, diameter, 0.36 * shade, c);
      const spread = random() ** 4 * (depth * 2 + 24);
      spark(
        x + (random() - 0.5) * spread,
        y + (random() - 0.5) * spread,
        random() ** 3 * 1.24 + 0.68,
        0.28 * shade * random(),
        c,
      );
      if (!depth && t > 0.93) {
        const size = 2.4 + 3.2 * random() ** 2;
        const intensity = shade * (0.48 + random() ** 4 * 4);
        point(x, y, 0, size, intensity, c);
        point(x, y, 0, size * 2.5, intensity * 0.085, c);
      }
    }
    if (depth > 0 && x > 400 && x < 1170 && y > 374 && y < 1360) {
      const b = random() * 0.35 + 0.12;
      grow(x, y, a - b, len * (0.61 + 0.26 * random()), depth - 1, hue - 0.17);
      grow(x, y, a + b, len * (0.61 + 0.26 * random()), depth - 1, hue + 0.24);
    }
  }
  for (let j = 0; j < 34; j++) {
    const a = (j * TAU) / 34;
    grow(836, 838, a, 66 + random() * 65, 7, 4.3 + 1.64 * cos(a * 3 + 0.9));
  }
  field(
    `
   vec2 d=p-vec2(837.,838.);
   c+=ice*(1.1*bell(length(d)/8.)+.49*bell(length(d)/28.)+
    .39*bell(d.y/1.1)*bell(d.x/93.)+.19*bell(d.x/1.)*bell(d.y/61.));
  `,
    15,
  );
}
