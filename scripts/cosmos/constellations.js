// Light studies for the second half of the annual sequence.
// All samples are in poster coordinates, on the shared HDR particle pass.
function spectrumInk(t) {
  const stops = [
    [0.07, 0.3, 1],
    [0.08, 0.94, 1],
    [0.29, 0.32, 1],
    [0.89, 0.18, 0.54],
    [1, 0.45, 0.08],
    [1, 0.89, 0.46],
  ];
  const u = min(0.999, max(0, t)) * (stops.length - 1),
    i = Math.floor(u);
  return stops[i].map((v, j) => v + (stops[i + 1][j] - v) * (u - i));
}

// 09. Streams of separate activities spiral into a shared nucleus.
function galaxy() {
  stars(11200);
  renderer.userData = { liveAnim: 'galaxy', animStart: dots.length / 3 };
  field(`
    vec2 q=p-vec2(833.,266.);
    vec2 m=mat2(.85,.527,-.527,.85)*q;
    m.y*=1.87;
    float r=length(m), a=atan(m.y,m.x);
    float arm=pow(.5+.5*cos(a*5.+r*.068-uTime*1.4),4.);
    float mist=clouds(m*.027+vec2(uTime*.08,-uTime*.06));
    float curl=sin(2.5*a+r*.034-uTime*.7);
    c+=ice*.53*bell(curl/.045)*bell((r-148.)/90.)*mist;
    c+=mix(blue,fire,bell(r/100.))*(.27+.63*arm)*mist*bell(r/188.);
    c+=vec3(1.,.64,.29)*(2.1*bell(r/42.)+.47*bell(length(q)/57.));
    c+=ice*(2.*bell(length(q)/13.)+.42*bell(q.y/1.2)*bell(q.x/125.));
  `);
  for (let i = 0; i < 86500; i++) {
    const arm = i % 5,
      t = random(),
      lane = (i % 37) / 36;
    const r = 22 + 255 * t,
      dust = random() ** 5;
    const a = (arm * TAU) / 5 - r * 0.0136 + (lane - 0.5) * 0.49 + (random() - 0.5) * (0.05 + dust * 1.22);
    const x = r * cos(a),
      y = r * sin(a) * 0.536 + (random() - 0.5) * (5 + 56 * dust);
    const ink = spectrumInk(0.86 - 0.8 * t + 0.15 * sin(arm * 4 + lane * 3));
    const power = (0.12 + random() ** 5 * 1.64) * min(1, (1 - t) * 3) * (0.55 + 0.45 * cos(lane * 17) ** 2);
    point(833 + 0.85 * x + 0.527 * y, 266 - 0.527 * x + 0.85 * y, 0, 1.2 + random() ** 4 * 4.5, power, ink);
  }
}

// 12. Counter-rotating comets carry the two lines of dialogue.
// Leave the centre of each loop open for editable localised type.
function relay() {
  stars(9200);
  renderer.userData = { liveAnim: 'relay', animStart: dots.length / 3 };
  field(`
    vec2 q=p-vec2(539.,686.);
    c+=vec3(1.,.59,.32)*(.49*bell(length(q)/47.)+3.*bell(length(q)/9.));
    c+=ice*(.83*bell(q.x/1.2)*bell(q.y/42.)+.78*bell(q.y/1.6)*bell(q.x/108.));
  `);
  for (const side of [-1, 1]) {
    // Short transverse bars break into individual photons along the arcs.
    for (let j = 0; j < 280; j++) {
      const a = (TAU * j) / 280;
      const wave = sin(a * 1.5 - 0.5) ** 2;
      const energy = (0.08 + random() ** 3 * 1.74) * (0.32 + 0.78 * wave);
      const ink = spectrumInk((side < 0 ? 0.04 : 0.52) + random() * 0.44);
      const len = (14 + 54 * wave) * (0.35 + 0.65 * random());
      for (let i = 0; i < len; i++) {
        const h = i - len * 0.5;
        const x = (258 + h) * cos(a),
          y = (146 + h * 0.69) * sin(a);
        point(539 + side * (201 - x), 686 + side * (96 - y + 0.097 * x), 0, 2.35, energy, ink, a, h, side);
      }
    }
    for (let j = 0; j < 76; j++) {
      const f = j / 75,
        ink = spectrumInk(side < 0 ? 0.02 + 0.4 * f : 0.48 + 0.52 * f);
      for (let i = 0; i < 780; i++) {
        const t = (i + random() * 0.55) / 780,
          a = TAU * t + 0.91;
        const flare = sin(2 * a + f * 2.7);
        const width = (f - 0.5) * (14 + 54 * sin(1.5 * a - 0.5) ** 2);
        const dust = random() ** 8,
          h = width + (random() - 0.5) * (3 + 114 * dust);
        const x = (258 + h) * cos(a),
          y = (146 + h * 0.69) * sin(a);
        const u = 539 + side * (201 - x),
          v = 686 + side * (96 - y + 0.097 * x);
        const line = j % 6 === 0;
        const energy = (0.09 + random() ** 5 * 0.95) * (line ? 4 : 0.69) * (0.34 + 0.66 * flare ** 2);
        point(u, v, 0, line ? 2.45 : 1.35 + 3 * random() ** 5, energy, ink, a, h, side);
      }
    }
  }
}

// 13. Two complementary currents around one axis.
function polarity() {
  stars(8500);
  renderer.userData = { liveAnim: 'polarity', animStart: dots.length / 3 };
  field(`
    vec2 q=p-vec2(827.,259.);
    float core=length(vec2(abs(q.x)-64.,abs(q.y)-44.));
    if(q.x*q.y<0.) c+=mix(ice,vec3(1.,.65,.22),step(0.,q.x))*(2.2*bell(core/11.)+.48*bell(core/28.));
    c+=mix(blue,fire,smoothstep(-40.,40.,q.x))*.19*bell(length(q)/153.)*clouds(p*.023);
  `);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 92; j++) {
      const f = j / 91;
      const ink = spectrumInk(side < 0 ? 0.06 + 0.23 * f : 0.69 + 0.29 * f);
      for (let i = 0; i < 415; i++) {
        const t = (i + random()) / 415;
        // Half-turn around each pole, then wrap around the common centre.
        const inner = t < 0.42;
        const u = inner ? t / 0.42 : (t - 0.42) / 0.58;
        const a = inner ? (u - 1) * PI : u * PI;
        const jitter = (random() - 0.5) * (3 + 92 * random() ** 6);
        const spread = (f - 0.5) * (26 + 53 * sin(t * PI)) + jitter;
        const r = inner ? 78 + u * spread : 156 + spread;
        const x = (inner ? 78 : 0) + r * cos(a),
          y = r * sin(a);
        // Keep (1 - t^3) in the GPU shader so wrapped particles never carry a dark tail band.
        const power = (0.14 + random() ** 4 * 0.91) * (j % 7 === 0 ? 3.8 : 0.87);
        point(
          827 + side * (x * 0.82 + y * 0.57),
          259 + side * (y * 0.82 - x * 0.57),
          0,
          1.3 + 3 * random() ** 5,
          power,
          ink,
          t,
          f - 0.5,
          side,
          jitter,
        );
      }
    }
  }
}

// 14. Scan lines peel away from a profile into the surrounding star field.
function likeness() {
  stars(11500);
  renderer.userData = { liveAnim: 'likeness', animStart: dots.length / 3 };
  const profile = new THREE.SplineCurve(
    [
      [1110, 558],
      [994, 480],
      [868, 463],
      [742, 504],
      [664, 582],
      [628, 695],
      [633, 725],
      [631, 753],
      [599, 811],
      [570, 849],
      [574, 863],
      [615, 878],
      [616, 897],
      [600, 922],
      [624, 934],
      [607, 951],
      [630, 970],
      [636, 985],
      [631, 1027],
      [650, 1047],
      [686, 1049],
      [773, 1031],
      [796, 1071],
      [784, 1160],
      [737, 1245],
      [661, 1299],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  field(`
    vec2 q=p-vec2(851.,800.);
    c+=mix(blue,vec3(.44,.11,.69),sat(q.x/312.+.36))*.21*bell(length(q)/241.)*clouds(p*.019);
  `);
  // Fade the filaments in gradually so their shared origin stays dark.
  for (let k = 0; k < 144; k++) {
    const f = k / 143;
    const ink = spectrumInk(0.15 + 0.83 * f);
    for (let i = 0; i < 540; i++) {
      const t = i / 539,
        x = 701 + t * 404;
      const y = 751 - 76 * t + sin(PI * t) * sin(5 * f + 3 * t) * 64 + (f - 0.5) * 260 * t;
      point(
        x,
        y + (random() - 0.5) * (1 + 68 * random() ** 6),
        0,
        k % 7 ? 1.4 : 2.7,
        (0.17 + random() ** 4 * 1.3) * (0.22 + 0.78 * t) * min(1, t * 6) ** 2 * (k % 7 ? 0.45 : 1.36),
        ink,
        t,
        f,
        0,
      );
    }
  }
  for (let i = 0; i < 630; i++) {
    const { x, y } = profile.getPointAt(i / 630);
    const fade = min(1, (630 - i) / 112);
    for (let j = 0; j < 285; j++) {
      const s = j / 285;
      const t = s ** 1.67,
        d = t * 580;
      const u = x + d;
      if (u > 1090) continue;
      const curl = sin(t * 3.4) * sin(y * 0.018 + 4 * t) * 43;
      const randK = (random() - 0.5) * random() ** 4;
      const drift = (random() - 0.5) * 3 + randK * (30 + 210 * t);
      const v = y + curl - t * t * 150 + drift;
      const ink = spectrumInk(0.24 + 0.5 * t + 0.11 * sin(y * 0.019) + 0.12 * cos(t * 10));
      const line = i % 6 === 0;
      // Keep (1 - t) fade in the GPU shader so wrapped particles form one continuous stream with zero dark bands.
      const energy =
        (0.18 + random() ** 4 * 1.43) *
        fade *
        (line ? 3.65 : 0.51) *
        (0.65 + 0.35 * cos(i * 0.046));
      point(u + drift * 0.34, v, 0, line ? 2.8 : 1.6 + random() ** 4 * 4, energy, ink, s, y, 1, randK);
    }
  }
}
