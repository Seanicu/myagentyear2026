// The foreground is painted at the resolution of the HDR stage. Keep alpha
// separate so the ocean can sample the desk a second time in reflection.
function paint(drawLayer) {
  const canvas = document.createElement('canvas');
  canvas.width = W * SS;
  canvas.height = H * SS;
  const g = canvas.getContext('2d');
  g.scale(SS, SS);
  g.translate(0, skyTop);
  function gradient(x, y, X, Y, ...colors) {
    const ink = g.createLinearGradient(x, y, X, Y);
    colors.forEach((color, i) => ink.addColorStop(i / (colors.length - 1), color));
    return ink;
  }
  function shape(d, fill, stroke, width = 1) {
    const path = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) {
      g.fillStyle = fill;
      g.fill(path);
    }
    if (stroke) {
      g.lineWidth = width;
      g.strokeStyle = stroke;
      g.stroke(path);
    }
  }
  function rect(x, y, w, h, r, ...ink) {
    const path = new Path2D();
    path.roundRect(x, y, w, h, r);
    shape(path, ...ink);
  }
  function oval(x, y, w, h, fill, a = 0) {
    const path = new Path2D();
    path.ellipse(x, y, w, h, a, 0, TAU);
    shape(path, fill);
  }
  drawLayer({ g, gradient, shape, rect, oval });
  return { value: new THREE.CanvasTexture(canvas) };
}
function desk({ g, gradient, shape, rect, oval }) {
  const night = '#051025',
    gold = '#ffcca2',
    rim = '#90dfff';
  // Walnut desk, brass drawer pulls, reflected light on its right edge.
  g.translate(0, 34);
  g.transform(1, 0.064, 0, 1, 0, -34);
  for (const x of [301, 669]) {
    shape(`M${x} 938h104v158h-104Z`, gradient(x, 938, x, 1096, night, '#243657', night));
    shape(
      `M${x + 104} 938l61 -47v154l-61 51Z`,
      gradient(x + 104, 960, x + 165, 969, '#522c43', '#a85348', '#ffb27e'),
      gold,
      0.7,
    );
    for (let j = 0; j < 3; j++) {
      const y = 952 + 46 * j;
      rect(
        x + 4,
        y,
        95,
        43,
        2,
        gradient(x, y, x + 9, y + 42, '#091223', '#26213a', '#0f122b'),
        '#56516a',
        0.7,
      );
      rect(x + 33, y + 13, 35, 4, 2, gradient(x, y + 13, x, y + 17, gold, '#462947'));
    }
  }
  shape(
    'M284 925L774 925L848 873L357 873Z',
    gradient(284, 921, 842, 880, '#386587', '#af6473', '#ffbf8e'),
    gold,
    1.6,
  );
  shape(
    'M284 925H774L848 873V885L774 940H284Z',
    gradient(284, 920, 842, 930, '#1b2748', '#311b2f', '#7a3842'),
    gold,
    1,
  );
  // CRT with a chamfered case, louvres, drive and a live prompt.
  g.save();
  g.translate(384, 760);
  g.transform(1, -0.12, 0, 1, 0, 0);
  shape('M0 0l-65 15v101l65 23Z', gradient(-65, 0, 0, 0, '#15244c', '#4861a1', '#233055'), rim);
  for (let i = 0; i < 12; i++) rect(-57 + i * 3.5, 43, 1.6, 36, 1, night);
  rect(-4, 0, 155, 142, 6, gradient(0, 0, 150, 139, '#fff7dc', '#839ed1', '#f6b893'), gold, 2);
  rect(7, 10, 131, 107, 7, gradient(0, 10, 0, 117, night, '#687490', '#fce4bf'));
  rect(12, 16, 121, 95, 11, gradient(0, 16, 26, 111, '#032044', '#145591', '#048faf'), night, 3);
  for (let i = 0; i < 45; i++) rect(18, 19 + i * 2, 110, 0.6, 0, '#69dfff55');
  shape('M28 41l8 6 -8 6 M41 54h10', null, '#e0ffff', 3);
  rect(83, 127, 49, 3, 1, night);
  oval(12, 128, 2, 2, '#65ffdc');
  g.restore();
  shape('M390 904L536 886L574 903L424 921Z', '#b0cfe8', gold, 1);
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 4; j++) rect(401 + 10 * i + 7 * j, 904 - 1.21 * i + 3.7 * j, 8, 2.7, 0, '#304164');
  shape('M691 895l66 -8 32 9 -67 10Z', '#ffe2ce');
  shape('M656 880q22 -6 10 12l-11 2', null, gold, 3);
  rect(626, 875, 33, 28, 6, gradient(626, 875, 659, 875, night, '#745064', gold));
  oval(642, 875, 17, 4, gold);
  oval(642, 875, 15, 3, night);
  shape('M705 901l49 -7', null, night, 2.4);
  shape('M705 900l49 -7', null, gold, 0.65);
  // Empty chair turned slightly toward the terminal.
  shape('M574 1020v91m0 -13l-69 18m69 -18l69 14m-69 -14l10 38', null, night, 10);
  shape('M578 1020v80l63 10M571 1102l-61 14', null, gold, 1.6);
  for (const [x, y] of [
    [505, 1118],
    [643, 1114],
    [584, 1138],
  ])
    oval(x, y, 7, 6, night);
  shape(
    'M483 1000L604 986Q660 990 658 1012L532 1037Q483 1032 483 1000Z',
    gradient(500, 1000, 650, 1018, '#414471', '#a25b57', '#ffa476'),
    gold,
  );
  shape('M530 1034l128 -24v10l-128 26Z', night);
  shape('M638 1023Q661 1026 657 942', null, night, 9);
  shape('M642 1024Q665 1026 661 942', null, gold, 2);
  shape(
    'M553 911Q557 902 665 887Q689 885 675 976Q671 989 579 1002Q555 1004 553 911Z',
    gradient(549, 920, 681, 912, '#6e4455', '#2a2139', '#110f23', '#955250'),
    gold,
    2,
  );
  shape('M564 915Q584 906 666 895', null, '#ee9d7e', 1.5);
}
function tide() {
  field(
    `
  float depth=max(0.,y-692.);
  float z=depth/748.;
  vec2 uv=vec2(x/(55.+z*260.),12.*log(.05+z));
  float wave=clouds(uv*3.+clouds(uv*4.))-.5;
  float ripple=clouds(uv*vec2(13.,29.)+wave*3.)-.5;
  vec2 q=vec2(x,692.-abs(y-692.));
  if(depth>0.)q+=vec2(50.*wave, (wave*390.+ripple*210.)*(.16+z));
  float h=692.-q.y;
  float mist=clouds(q/vec2(245.,110.)+clouds(q/237.)*2.);
  c=vec3(.002,.006,.027)+blue*.21*exp(-abs(h)/245.);
  c+=vec3(.21,.43,.95)*sq(mist)*bell((q.y+.33*x-684.)/113.)*.67;
  c+=vec3(.12,.27,.55)*sq(mist)*bell((q.y+.33*x-684.)/320.);
  // Backlit planet. Atmosphere on the day limb, shadow merging into night.
  vec2 a=q-vec2(786.,696.);
  float r=length(a)-333.;
  float light=sat(.55-dot(normalize(a),vec2(.88,.19)));
  if(r<0.){
    c*=.09;
    c+=vec3(.05,.11,.32)*sq(light)*exp(r/87.)*(.6+mist);
  }
  c+=mix(blue,vec3(1.,.65,.44),light)*(.09+light*light)*(1.9*bell(r/1.4)+.4*exp(-abs(r)/8.)+.12*exp(-abs(r)/36.));
  float sun=x-449.;
  c+=vec3(.38,.23,.42)*exp(-abs(h)/56.);
  c+=vec3(1.,.34,.12)*bell(sun/280.)*exp(-abs(h)/58.)*(1.+.8*mist);
  c+=vec3(1.,.77,.4)*(4.*bell(length(vec2(sun,h))/19.)+bell(h/2.5)*bell(sun/410.));
  vec2 uvDesk=p;
  if(depth>0.){
    c*=mix(vec3(.69,.78,.94),vec3(.025,.054,.14),smoothstep(0.,.94,z));
    c+=blue*(.07+wave*.17)*(1.-z);
    c+=vec3(1.,.65,.38)*bell(sun/(42.+z*340.))*pow(sat(.35+wave+ripple),8.)*4.;
    float foot=1130.+.064*(x-540.)-min(51.,max(0.,x-(x<520.?405.:773.))*.83);
    if(x>475.&&x<665.)foot=1170.;
    uvDesk.y=min(y,2.*foot-y);
    if(y>foot)uvDesk+=vec2(wave*49.,wave*98.+ripple*59.)*smoothstep(foot,foot+100.,y);
    float shadow=bell((x-540.)/303.)*bell((y-1140.)/47.);
    c*=1.-.93*shadow;
  }
  vec4 obj=texture2D(layer,vec2(uvDesk.x/1080.,1.-uvDesk.y/1440.));
  vec3 ink=pow(obj.rgb,vec3(2.2))*.61;
  if(y>uvDesk.y)ink*=.29;
  c=mix(c,ink,obj.a*(1.-smoothstep(1160.,1390.,y)));
  // Broken rings around the two drawer units and the chair wheels.
  for(int i=0;i<3;i++){
    vec2 center=i==0?vec2(374.,1102.):i==1?vec2(752.,1127.):vec2(576.,1161.);
    vec2 dist=(p-center)*vec2(1.,4.3);
    float radius=length(dist)+wave*22.+ripple*10.;
    float glint=bell((radius-122.)/2.)+.45*bell((radius-142.)/2.8)+.3*bell((radius-167.)/4.);
    if(y>uvDesk.y||obj.a<.1)c+=mix(ice,fire,smoothstep(-86.,86.,dist.x))*glint*sq(sat(.43+wave+ripple*2.))*.77;
  }
  c+=vec3(.11,.63,1.)*bell(length(p-vec2(451.,844.))/51.)*.52;
  c+=vec3(.06,.54,1.)*bell(length((p-vec2(432.,941.))*vec2(.55,2.8))/38.)*.45;
  `,
    -10,
    { layer: paint(desk) },
  );
  for (let i = 0; i < 13500; i++) {
    const x = random() * 1080,
      y = random() * 690;
    if ((x - 786) ** 2 + (y - 696) ** 2 < 333 ** 2) continue;
    const k = random() ** 16;
    point(x, y, 0, 1 + 3 * k, 0.12 + k, [0.52, 0.73, 1]);
  }
}

// Wild cosmos. Individual curved petals, stamens and fine stems at varying
// depths, with a second bank in front of the monitor's plinth.
// Keep the same seed and geometry when comparing lighting studies.
function bloomDawn() {
  bloom();
}
function bloomIce() {
  bloom();
}
function bloomFlux() {
  bloom();
}
function bloomFluxDawn() {
  bloom();
}

// Use an independent stream so the light samples never move a flower.
function starlight(dawn) {
  let state = 12107;
  const sample = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  function petal(g, r, hue) {
    const m = g.getTransform();
    const tint = dawn
      ? hue < 0.35
        ? [0.18, 0.52, 1]
        : hue < 0.7
          ? [0.82, 0.89, 1]
          : hue < 0.91
            ? [0.13, 0.27, 1]
            : [1, 0.62, 0.24]
      : hue < 0.35
        ? [1, 0.14, 0.38]
        : hue < 0.7
          ? [0.42, 0.77, 1]
          : hue < 0.91
            ? [0.36, 0.24, 1]
            : [1, 0.44, 0.07];
    // The same affine frame as the painted petal, including its foreshortening.
    for (let j = -9; j <= 9; j++) {
      const u = j / 9;
      const end = 0.99 - 0.07 * u * u + 0.04 * sample();
      const bend = 0.06 * (sample() - 0.5);
      for (let n = 0; n < r * 0.42; n++) {
        const t = 0.16 + (end - 0.16) * sample();
        const x = u * t * (0.64 - 0.44 * t) + bend * sin(t * PI);
        const spark = sample() ** 9;
        // Keep the shadow around the stamens. Only the outer fibres catch dawn light.
        const exposure = dawn ? max(0, (t - 0.35) / 0.65) ** 2 * (0.28 + 0.48 * u * u) : 1;
        if (!exposure) continue;
        point(
          (m.e + m.a * x - m.c * t) / SS,
          (m.f + m.b * x - m.d * t) / SS - skyTop,
          0,
          1.1 + 1.6 * spark,
          (0.24 + 0.58 * t + 2 * spark) * exposure,
          tint,
        );
      }
    }
  }
  function sky() {
    // A ribbon of drifting dust follows the diagonal of the original nebula.
    for (let i = 0; i < 33000; i++) {
      const x = sample() * 1080,
        u = x / 1080;
      const spread = sample() ** 2;
      const y = 620 - 0.39 * x + 37 * sin(13 * u) + 13 * sin(31 * u) + (sample() - 0.5) * (12 + spread * 185);
      if (x > 220 && x < 860 && y > 470) continue;
      const k = sample() ** 10;
      point(
        x,
        y,
        0,
        1 + 2 * k,
        (0.12 + 0.76 * k) * min(1, max(0, (y - 352) / 100) + max(0, abs(x - 540) - 250) / 130),
        sample() < u ? (dawn ? [0.48, 0.64, 1] : [1, 0.34, 0.52]) : [0.25, 0.58, 1],
      );
    }
  }
  return { petal, sky };
}
function garden({ g, shape, rect, gradient, oval }, foreground, dawn, path = false) {
  const flux = foreground && starlight(dawn);
  if (flux) flux.sky();
  const ice = variant === 'bloomIce';
  const petals = ice
    ? [
        ['#071532', '#235d99'],
        ['#155d9b', '#62e7ff'],
        ['#467dc2', '#deffff'],
        ['#142f85', '#729aff'],
        ['#496dbe', '#ffefdc'],
      ]
    : dawn
      ? [
          ['#101936', '#434f78'],
          ['#315d9c', '#a2ceff'],
          ['#6a85b2', '#fff3db'],
          ['#243471', '#6789dc'],
          ['#c47c59', '#ffd698'],
        ]
      : null;
  function flower(x, y, r, h, shade, close = false, tint) {
    g.save();
    g.translate(x, y);
    const lean = (random() - 0.35) * h * 0.48;
    shape(
      `M0 0 Q${lean} ${h * 0.39} ${lean * 0.7} ${h}`,
      null,
      shade ? '#28365a' : '#519093',
      max(1, r * 0.044),
    );
    for (let i = 0; i < 5; i++) {
      const t = random() * 0.7 + 0.2,
        dx = r * (random() + 0.5) * (i % 2 ? 1 : -1);
      const u = lean * t * (2 - 1.3 * t),
        v = t * h;
      shape(
        `M${u} ${v}q${dx * 0.3} ${-r} ${dx} ${-1.4 * r}q${-dx * 0.35} ${r} ${-dx} ${r * 1.4}`,
        shade ? '#142441' : '#266574',
      );
    }
    g.rotate((random() - 0.5) * 1.6);
    g.scale(1, 0.32 + random() * 0.66);
    const hue = tint ?? random();
    const [root, tip] = petals
      ? petals[shade ? 0 : hue < 0.35 ? 1 : hue < 0.7 ? 2 : hue < 0.91 ? 3 : 4]
      : shade
        ? ['#201743', '#7653a6']
        : hue < 0.35
          ? ['#9d2c70', '#ff99b5']
          : hue < 0.7
            ? ['#5c55ae', '#ffedee']
            : hue < 0.91
              ? ['#372284', '#a896ff']
              : ['#f34838', '#ffbe63'];
    const count = 8 + Math.floor(random() * 4);
    g.scale(r, r);
    for (let j = 0; j < count; j++) {
      g.rotate(TAU / count);
      g.save();
      g.scale(0.8 + random() * 0.4, 0.8 + random() * 0.36);
      const color = flux && !dawn
        ? gradient(0, 0, 0, -1, '#0a1235', root + '88', tip + '88')
        : gradient(0, 0, 0, -1, root, tip);
      if (flux && dawn && close) {
        // Stamens end at .23. Confine their contact shadow to the petal base.
        color.addColorStop(.21, '#303952');
        color.addColorStop(.32, root);
        color.addColorStop(.63, tip + 'db');
      }
      shape(
        'M0 0 Q-.34 -.52 -.26 -.89 Q-.22 -1.06 -.11 -.97 Q-.01 -1.1 .05 -.99 Q.29 -1.08 .27 -.79 Q.31 -.39 0 0',
        color,
        flux
          ? dawn
            ? gradient(0, 0, 0, -1, root + '00', root + '55', tip)
            : tip
          : petals
            ? shade
              ? '#254166'
              : ice
                ? '#b1faff'
                : '#e2eeff'
            : shade
              ? '#61428c'
              : '#ffdaa9',
        0.014,
      );
      if (flux && close) flux.petal(g, r, hue);
      if (r > 15)
        for (let k = -2; k <= 2; k++)
          shape(`M0 0 Q${k * 0.1} -.5 ${k * 0.08} -.91`, null, '#fff4eb49', 0.012);
      g.restore();
    }
    oval(0, 0, 0.23, 0.24, petals ? '#17254b' : '#661641');
    for (let j = 0; j < 26; j++)
      oval(
        0.2 * cos(j * 2.4) * sqrt(j / 26),
        0.2 * sin(j * 2.4) * sqrt(j / 26),
        0.038,
        0.044,
        petals
          ? shade
            ? '#5c709f'
            : ice && hue < 0.91
              ? '#bafaff'
              : j % 3
                ? '#ffb76d'
                : '#fff3c9'
          : shade
            ? '#ae678a'
            : j % 3
              ? '#ffad26'
              : '#fff9a7',
      );
    g.restore();
  }
  function bank(n, start, end) {
    for (let i = 0; i < n; i++) {
      const x = random() * 1080,
        t = start + ((end - start) * i) / n;
      if (path && abs(x - 540) < 112 + t * t * 254) continue;
      const y = 805 + 620 * t * t - 129 * (x / 540 - 1) ** 2;
      const r = 2 + 50 * t * t;
      const h = r * (2 + 7 * random());
      const dark = random() < 0.47;
      if (i % 5 === 0) {
        const size = r * (0.22 + 0.78 * random());
        // Keep distant petals legible without lighting up the surrounding blades.
        flower(x, y - h * 0.51, flux && dawn && t < 0.52 ? size * 1.18 : size, h, dark);
      } else {
        const dx = h * (random() - 0.5);
        shape(
          `M${x} ${y + 50}q${-dx * 0.12} ${-h * 0.6} ${dx} ${-h} q${-dx * 0.92 + r * 0.4} ${h * 0.42} ${-dx} ${h}`,
          gradient(
            x,
            y + 50,
            x,
            y + 50 - h,
            '#050920',
            petals
              ? dark
                ? '#0c1832'
                : random() < 0.5
                  ? ice
                    ? '#21617a'
                    : '#284a66'
                  : '#263f72'
              : dark
                ? '#1a1a46'
                : random() < 0.5
                  ? '#347688'
                  : '#4c4181',
          ),
        );
      }
    }
  }
  if (path) {
    // Leave a widening path between two banks of the cover's flowers.
    bank(3800, 0.18, 1.15);
    for (const [x, y, r, tint] of [
      [305, 888, 19], [774, 907, 22], [85, 845, 34], [985, 886, 30],
      [221, 986, 45, .55], [868, 1024, 48, .2], [62, 1093, 67, .25], [975, 1160, 79, .96],
      [170, 1230, 58, .49], [50, 1342, 85, .78], [1042, 1320, 63, .25],
    ]) flower(x, y, r, 310, false, true, tint);
    return;
  }
  rect(0, 800, 1080, 640, 0, '#07152b');
  bank(4800, 0, 0.94);
  if (variant === 'porthole') {
    rect(393, 947, 294, 181, 38, gradient(393, 0, 687, 0, '#32244e', '#ababda', '#221e45'));
    rect(286, 1084, 508, 45, 21, gradient(0, 1084, 0, 1129, '#eecfff', '#312460'));
    for (const [r, colors] of [
      [311, ['#ffdfed', '#8375ae', '#302d57']],
      [300, ['#716794', '#393462', '#16152e']],
      [259, ['#1a142d', '#baa7ed']],
      [248, ['#130f27', '#18142e']],
    ]) {
      oval(540, 752, r, r, gradient(415, 455, 665, 1049, ...colors));
    }
    for (let i = -7; i <= 7; i++) oval(540 + i * 9, 1031 - i * i * 0.14, 2, 4, '#100d25');
  } else {
    // Recessed glass and injection-moulded shell.
    rect(318, 1025, 444, 167, 24, '#13172d');
    rect(254, 990, 572, 118, 13, gradient(0, 1020, 0, 1108, '#070922', '#9794ad', '#423363'), '#e4a6cb', 2);
    rect(
      224,
      476,
      632,
      587,
      31,
      gradient(
        226,
        555,
        803,
        1063,
        ...(petals
          ? ['#d9ecff', '#748ec7', '#4b6c9a', '#193466']
          : ['#ffdfcf', '#a6ade4', '#cf91b5', '#635894']),
      ),
      petals ? '#a1ceff' : '#ffd5c5',
      3,
    );
    rect(
      231,
      481,
      618,
      570,
      25,
      gradient(
        430,
        481,
        451,
        1051,
        ...(ice
          ? ['#afd9fc', '#7296bd', '#304c78']
          : dawn
            ? ['#fff8ea', '#bdcde7', '#596991']
            : ['#faf1de', '#e9c6ce', '#b49ab6']),
      ),
      petals ? '#d8eaff' : '#ffebd8',
      2,
    );
    rect(
      268,
      536,
      544,
      434,
      31,
      gradient(
        540,
        536,
        540,
        970,
        ...(petals ? ['#091630', '#34517b', '#afdeff'] : ['#261937', '#856988', '#fff1cf']),
      ),
      petals ? '#bad6fa' : '#ffe3da',
      3,
    );
    rect(284, 552, 512, 401, 32, '#090a26');
    for (let j = 0; j < 18; j++) rect(274 + j * 7, 998, 3, 24, 1.5, '#43304c');
    rect(717, 993, 79, 34, 5, '#584269', '#ffdcdb', 2);
    rect(720, 995, 73, 28, 4, gradient(0, 995, 0, 1023, '#ffd8c5', '#9985a2'));
    oval(693, 1010, 5, 5, '#87ffe8');
  }
  // Composite the near bank after lighting the case, so blades interrupt the rim.
  if (foreground) ({ g, shape, rect, gradient, oval } = foreground);
  bank(1100, 0.91, 1.21);
  for (const args of [
    [93, 914, 49],
    [160, 1119, 59],
    [269, 1072, 37],
    [411, 1205, 69],
    [674, 1141, 43],
    [854, 974, 54],
    [982, 891, 34],
    [949, 1190, 78],
    [108, 1272, 97],
    [762, 1299, 66],
  ])
    flower(...args, 316, false, true);
}
function bloom() {
  const flux = variant === 'bloomFlux' || variant === 'bloomFluxDawn';
  const dawn = variant === 'bloomDawn' || variant === 'bloomFluxDawn';
  const layers = {};
  if (flux) {
    layers.nearBank = paint((front) => {
      layers.layer = paint((back) => garden(back, front, dawn));
    });
  } else layers.layer = paint((back) => garden(back, null, dawn));
  field(
    `
    vec2 v=p-vec2(540.,752.);
    vec2 lens=v*(1.+.055*dot(v/250.,v/250.));
    float edge=${variant === 'porthole' ? 'length(v)-239.' : 'box(lens,vec2(231.,177.))-30.'};
    bool inside=edge<0.;
    vec2 q=inside?lens+vec2(540.,752.):p;
    float h=805.-q.y;
    vec3 pink=vec3(1.,.22,.32),purple=vec3(.38,.13,1.);
    vec2 st=q/vec2(240.,145.);
    float gas=clouds(st+2.8*clouds(st+4.));
    float fog=clouds(st*2.3+gas*3.);
    float band=bell((q.y+.38*q.x-703.+75.*gas)/116.);
    c=vec3(.008,.005,.036)+purple*.12*exp(-abs(h)/323.);
    c+=mix(purple,pink,fog)*pow(gas,3.)*(.16+2.5*band);
    c+=vec3(.09,.49,.75)*bell((h-158.)/170.)*(.21+sq(fog));
    c+=pink*.46*exp(-abs(h)/69.);
    ${
      variant === 'bloomIce' || dawn
        ? `
    c=vec3(.001,.003,.008);
    c+=mix(vec3(.035,.095,.42),${variant === 'bloomIce' ? 'vec3(.04,.68,.95)' : 'vec3(.25,.45,.87)'},fog)
       *pow(gas,3.)*(.04+1.9*band)*smoothstep(195.,460.,q.y);
    c+=vec3(.06,.26,.68)*bell((h-143.)/125.)*(.14+sq(fog));
    c+=${variant === 'bloomIce' ? 'vec3(.12,.52,.85)' : 'vec3(.67,.38,.32)'}*exp(-abs(h)/79.);
    if(inside){
      float sun=length(q-vec2(540.,770.));
      vec3 light=${variant === 'bloomIce' ? 'vec3(.48,.93,1.)' : 'vec3(1.,.69,.4)'};
      c+=light*(.74*bell(sun/130.)+2.8*(1.-smoothstep(58.,60.,sun)));
      c+=light*.63*bell((h-33.)/3.)*bell((q.x-540.)/221.);
    }`
        : `if(inside){
      c+=vec3(.97,.26,.09)*bell((q.x-542.)/173.)*exp(-abs(h)/126.);
      c+=vec3(1.,.69,.23)*(2.2*(1.-smoothstep(60.,61.,length(q-vec2(540.,770.))))+.4*bell((h-33.)/35.));
    }`
    }
    ${
      flux
        ? `
    float dust=hash(floor(p*.71));
    c*=${dawn ? 'vec3(.85,.91,1.)' : 'vec3(.45,.55,.72)'};
    if(inside){
      float sun=length(q-vec2(540.,770.));
      c+=${dawn ? 'vec3(.38,.28,.16)' : 'vec3(1.,.35,.09)'}*(bell(sun/116.)+.85*bell((sun-60.)/4.)+2.1*pow(dust,6.)*bell((sun-60.)/17.));
      c+=fire*.38*bell((q.y-773.)/2.)*bell(v.x/179.);
    }`
        : ''
    }
    for(int j=0;j<4;j++){
      float k=float(j);
      float ridge=799.+k*27.-abs(q.x-540.)*(.16+.13*float(j%2))+75.*(clouds(vec2(q.x/152.,k+2.))-.5);
      if(q.y>ridge)c=mix(${variant === 'bloomIce' ? 'vec3(.002,.012,.047),vec3(.05,.35,.59)' : dawn ? 'vec3(.006,.013,.063),vec3(.55,.28,.23)' : 'vec3(.016,.014,.109),vec3(.51,.13,.23)'},exp(-.95*k)*bell((q.x-540.)/174.))*(.55+fog);
      ${
        flux
          ? `
      float d=q.y-ridge;
      if(d>0.){
        float wave=d*.23+1.4*noise(vec2(q.x*.013,k))+d*.007*sin(q.x*.033);
        vec3 glow=mix(${dawn ? 'vec3(.10,.29,.72),vec3(1.,.55,.27)' : 'vec3(.12,.54,1.),vec3(1.,.32,.23)'},bell(v.x/170.)*exp(-k*.37));
        ${
          dawn
            ? `
        // A broken line of backlight on the crest, falling off before the next ridge.
        float crest=.16*pow(abs(cos(wave)),16.)+1.65*pow(dust,20.)+.12*exp(-d/1.4);
        c+=glow*crest*exp(-d/5.)*(.35+.85*fog);`
            : `
        c+=glow*(.38*pow(abs(cos(wave)),16.)+2.7*pow(dust,8.)+.6*exp(-d/2.))*exp(-d/18.);`
        }
      }`
          : ''
      }
    }
    if(inside){
      c*=.94+.06*sin(q.y*3.14);
      c+=vec3(.22,.39,.64)*exp(edge/19.)*(.52+.47*sin(v.x*.016));
      c+=vec3(.17,.12,.22)*bell((v.x+.6*v.y+252.)/54.);
    }else{
      vec4 obj=texture2D(layer,coord);
      c=mix(c,pow(obj.rgb,vec3(2.35))*(.65+.52*smoothstep(1020.,1190.,y)),obj.a);
      ${
        flux
          ? `
      float shell=box(p-vec2(540.,769.5),vec2(285.,262.5))-31.;
      float bezel=box(p-vec2(540.,753.),vec2(241.,186.))-31.;
      // Soft moulded face, recessed glass and a narrow reflection from the sky.
      if(shell<0.){
        float lip=exp(shell/6.);
        float inset=exp(-abs(bezel)/8.);
        vec3 skyLight=mix(vec3(.15,.48,1.),vec3(1.,.63,.32),bell((p.x-355.)/185.));
        c*=1.-.22*inset-.13*lip;
        c+=skyLight*(.32*bell((shell+3.)/1.6)+.12*lip);
        c+=ice*(.19+.13*cos(p.x*.023))*bell((bezel+1.)/1.4);
        c+=fire*.085*bell(v.x/155.)*bell((bezel-7.)/26.);
      }else{
        c+=c*obj.a*${dawn ? '(-.14+.46*smoothstep(.36,.75,obj.b))' : '(.24+2.*pow(dust,9.))'};
      }
      vec4 front=texture2D(nearBank,coord);
      vec3 meadow=pow(front.rgb,vec3(2.35))*(.65+.52*smoothstep(1020.,1190.,y));
      ${
        dawn
          ? `
      float lit=smoothstep(.32,.76,max(front.r,front.b));
      meadow*=.77+lit*(.23+.65*pow(dust,18.));`
          : 'meadow*=1.22+3.*pow(dust,9.);'
      }
      c=mix(c,meadow,front.a);`
          : ''
      }
    }
    c+=vec3(.06,1.,.76)*bell(length(p-${variant === 'porthole' ? 'vec2(636.,1014.)' : 'vec2(693.,1010.)'})/6.);
    c*=1.-.88*smoothstep(1220.,1410.,y);
  `,
    -10,
    layers,
  );
  for (let i = 0; i < 17000; i++) {
    const x = random() * 1080,
      y = random() * 1360;
    const screen = x > 321 && x < 759 && y > 588 && y < 724;
    if (!screen && x > 215 && x < 865 && y > 465 && y < 1055) continue;
    const k = random() ** 14;
    if (y > 680 && !screen && k < 0.47) continue;
    point(
      x,
      y,
      0,
      y > 780 ? 2 + random() * 9 : 1 + k * 3,
      0.09 + 1.36 * k,
      random() < 0.5
        ? variant === 'bloomIce'
          ? [0.2, 0.84, 1]
          : dawn
            ? [1, 0.69, 0.41]
            : [1, 0.48, 0.21]
        : [0.55, 0.69, 1],
    );
  }
  // Sample the extra sky last so every original flower and star keeps its seed.
  for (let i = 0; i < Math.round(17000 * skyTop / 1360); i++) {
    const x = random() * W, y = -random() * skyTop;
    const k = random() ** 14;
    point(x, y, 0, 1 + k * 3, 0.09 + 1.36 * k,
      random() < 0.5 ? [1, 0.69, 0.41] : [0.55, 0.69, 1]);
  }
}

function porthole() {
  bloom();
}
