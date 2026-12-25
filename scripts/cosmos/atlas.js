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
function clearTheatre() {
  instrument(false);
}
function instrument(withStars = true) {
  if (withStars) stars(10500);
  field(`
    vec2 q=p-vec2(540.,474.);
    q.y=(q.y+.19*q.x)/.64;
    float a=atan(q.y,q.x),r=length(q);
    float mist=clouds(p*.013+sin(a*3.));
    c+=mix(vec3(.016,.18,.9),vec3(.86,.17,.02),smoothstep(330.,515.,r))*bell((r-415.)/162.)*mist*.24;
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
 vec3 ink=1.36*pow(spectral(${hue.toFixed(5)}+v*.41+u*.21),vec3(1.45));
 vec2 uv=coord*vec2(48.,45.);
 float mark=bit(uv,hash(floor(uv)));
 float d=min((1.-u)*388.,min(v,1.-v)*408.);
 float hair=stroke(d,1.22)+.33*stroke(d-3.5,.29);
 float fibres=pow(noise(vec2(u*3.,v*161.)),6.);
 float glint=pow(.5+.5*cos(u*9.+v*5.+f*11.),9.);
 float lit=pow(rim,3.)+.8*glint+.32*mark;
 c=ink*(.051+lit*.34+fibres*.72)+ice*pow(rim,7.)*.39;
 c+=mix(ink,vec3(1.),.38)*hair*(1.42+glint*2.44);
 c+=ink*exp(-d/7.)*.23+vec3(1.,.62,.32)*exp(-u*4.)*.31;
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
        const C = side === 1 ? [1, 0.42, 0.16] : [0.15, 0.65, 1];
        point(x + (random() - 0.5) * 88, y - random() ** 3 * 95, z, 1.2 + random() ** 5 * 5, b * 2.48, C);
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
function spectrumColor(v) {
  return [0.55 + 0.45 * cos(v), 0.56 + 0.44 * cos(v - 2.1), 0.58 + 0.42 * cos(v - 4.2)];
}
function spark(x, y, r, light, ink, m0 = 0, m1 = 0, m2 = 0, m3 = 0) {
  if (light > 0) point(x, y, 0, r * 1.94, light, ink, m0, m1, m2, m3);
}
// A woven 3-D strip. Vary the spacing in projection so that folded sheets
// form caustics without any painted highlights.
function braid() {
  stars();
  renderer.userData = { liveAnim: 'braid', animStart: dots.length / 3 };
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
      const c = spectrumColor(u * 4.1 + 2.9 + t * 0.42);
      const q = j % 7 === 0;
      spark(x, y, 1.36, (q ? 0.31 : 0.029) * (0.5 + u), c, u, v);
      if (q && k % 6 === 0) spark(x, y, 1.6 + random(), 0.44, c, u, v);
      if (random() < 0.036)
        spark(x, y + (random() - 0.5) * 160, 1.3 + random() ** 5 * 2, random() ** 3 * 0.55, c, u, v);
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
    const c = spectrumColor(hue);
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

// Page 14. A spatial dendrite with progressive forks on a Fibonacci sphere.
function neural() {
  stars();
  const start = dots.length / 3;
  const T = THREE;
  function branch(root, axis, len, depth, hue) {
    const p = root.clone(),
      v = axis.clone();
    const bend = new T.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.009);
    const ink = spectrumColor(hue);
    for (let i = 0; i < len; i++) {
      v.add(bend).normalize();
      p.add(v);
      const power = (0.085 + 0.5 * saturate(0.5 + p.z / 440)) * saturate((p.x + 313) / 110);
      point(830 + p.x, 838 + p.y, p.z, 1.65 + depth * 0.18, power, ink);
      if (random() < 0.55)
        point(
          830 + p.x + random() * 22 - 11,
          838 + p.y + random() * 22 - 11,
          p.z,
          1 + random() * 2,
          0.38 * power,
          ink,
        );
      if (i >= len - 1 && !depth) {
        point(830 + p.x, 838 + p.y, p.z, 3 + random() * 5, 2.1 * power, ink);
        point(830 + p.x, 838 + p.y, p.z, 14, 0.14 * power, ink);
      }
    }
    if (depth > 0) {
      const normal = new T.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).cross(v).normalize();
      for (const sign of [-1, 1])
        branch(
          p,
          v.clone().applyAxisAngle(normal, sign * (0.18 + 0.51 * random())),
          len * (0.62 + 0.24 * random()),
          depth - 1,
          hue + sign * 0.19,
        );
    }
  }
  for (let j = 0; j < 54; j++) {
    const z = (j + 0.5) / 27 - 1,
      r = sqrt(1 - z * z),
      a = j * 2.399963;
    branch(
      new T.Vector3(),
      new T.Vector3(r * cos(a), r * sin(a), z),
      78 + random() * 36,
      6,
      4.3 + 1.6 * cos(3 * a + 0.9),
    );
  }
  // Separate the galaxy of background stars from the rotatable point cloud.
  renderer.userData = { cloudStart: start, pivot: new THREE.Vector3(290, -118, 0) };
  field(
    `vec2 d=p-vec2(830.,838.);
    c+=ice*(1.4*bell(length(d)/10.)+.49*bell(length(d)/33.)+.42*bell(d.y/1.1)*bell(d.x/110.));
  `,
    15,
  );
}

// Polar samples follow the same Earth limb as sunrise. Keep the calendar clear.
function particleDawn() {
  stars(10500);
  field(`
    vec2 q=p-vec2(772.,456.);
    float d=length(p-vec2(832.,1128.))-675.;
    float sun=bell(q.x/135.);
    c+=mix(blue,fire,sun)*exp(-abs(d)/26.)*(.17+.45*sun)*clouds(p*.022);
    c+=vec3(1.,.63,.32)*(2.6*bell(length(q)/26.)+.25*bell(length(q)/76.));
    c+=ice*.58*bell(q.y/1.2)*bell(q.x/168.);
    c*=1.-smoothstep(499.,560.,y);
  `);
  for (let i = 0; i < 79000; i++) {
    const a = random() * 1.34 - 0.88;
    const width = random() ** 3;
    const d = i < 46000 ? (random() - 0.5) * (5 + width * 56) : -(random() ** 2) * 104;
    const x = 832 + (675 + d) * sin(a),
      y = 1128 - (675 + d) * cos(a);
    if (y > 556 || x > 1080) continue;
    const t = max(0, 1 - (y - 495) / 61);
    const sun = exp(-(((x - 772) / 103) ** 2));
    const city = sin(x * 0.09 + d * 0.16) + cos(x * 0.039 - d * 0.33) + sin(x * 0.2 + d * 0.09);
    const bright = random() ** 6;
    const warm = random() < sun * 0.82 || (d < -9 && city > 1.2);
    point(
      x,
      y,
      0,
      1.2 + bright * 3.4,
      min(1, t * t) * (0.09 + 1.04 * bright) * (i < 46000 ? 0.79 : 0.04 + 0.45 * max(0, city)),
      warm ? [1, 0.52, 0.21] : [0.14, 0.51, 1],
    );
  }
  for (let i = 0; i < 8400; i++) {
    const a = random() * TAU,
      r = random() ** 2 * 113;
    point(
      772 + cos(a) * r,
      456 + sin(a) * r * 0.76,
      0,
      1.2 + random() ** 3 * 4,
      (0.1 + random() ** 5 * 2.4) * (1 - r / 113) ** 2,
      [1, 0.64, 0.32],
    );
  }
}
