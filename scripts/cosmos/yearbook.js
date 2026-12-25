// Scenes 10–16. All numbers, axis marks and labels are added later by the SVG renderer.
function motor() {
  chip(true);
}
function silicon() {
  chip(false);
}
function chip(dissolve) {
  stars();
  field(`
  vec2 q=p-vec2(540.,607.),g=abs(q);
  float r=length(q),a=atan(q.y,q.x);
  vec3 ink=mix(vec3(.035,.29,1.),vec3(.02,.98,.83),.5+.5*cos(a+.8));
  c+=ink*(.11*bell(r/198.)+.075*clouds(p*.026)*bell((r-150.)/90.));
  float ticks=abs(fract(a/tau*120.+.5)-.5);
  c+=ink*(.29*stroke(r-165.,.75)+.27*stroke(r-173.,.6));
  c+=ice*stroke(ticks,.07)*stroke(r-183.,mix(3.,8.,step(.94,cos(24.*a))))*.55;
  float lane=floor(g.y/6.+.5);
  for(int i=-2;i<=2;i++){
    float j=float(i),h=12.*j;
    float f=clamp((g.x-140.-h*.42)/109.,0.,1.);
    float cable=g.y-(68.+h*.7+f*(75.+h*.3));
    float pulse=pow(sat(.5+.5*sin(g.x*.041+j*1.48+sign(q.y))),16.);
    float signal=stroke(cable, .8)+.5*bell(cable/2.);
    c+=ink*signal*(.18+.68*pulse)*step(107.,g.x)*(1.-smoothstep(258.,328.,g.x));
  }
  float bus=mod(q.y+6.,12.)-6.;
  c+=ink*stroke(bus,.72)*step(g.y,54.)*step(102.,g.x)*(1.-smoothstep(172.,378.,g.x))*(.42+.41*sin(.035*g.x+lane));
  vec2 pins=g.x>g.y?g:g.yx;
  float pin=box(vec2(pins.x-111.,mod(pins.y+6.,12.)-6.),vec2(12.,1.22));
  c+=ink*(stroke(pin,.8)+.22*bell(pin/3.))*step(pins.y,78.);
  float body=box(q,vec2(85.))-14.;
  if(body<0.)c=ink*(.06+.16*bell((body+6.)/4.)+.022*noise(floor(p/4.)));
  c+=ink*(.88*stroke(body,1.3)+.32*stroke(body+10.,.75)+.16*bell(body/9.));
  float core=box(q,vec2(57.))-9.;
  c+=ice*.37*stroke(core,.8)+ink*.16*bell(core/4.);
  float d=min(line(q,vec2(-37.,-25.),vec2(-6.,0.)),line(q,vec2(-6.,0.),vec2(-37.,25.)));
  d=min(d,line(q,vec2(6.,26.),vec2(40.,26.)));
  c+=ice*(1.7*stroke(d,4.)+.37*bell(d/10.));
  float row=round(q.y/143.);
  vec2 v=vec2(q.x-sign(q.x)*(abs(row)<.5?394.:320.),q.y-143.*row);
  if(${dissolve ? 'true' : 'false'}){
    float grain=hash(floor(p/2.));
    c*=.12+grain*grain*2.2;
    if(g.x>126.||g.y>126.)c*=.24;
    float dist=abs(body);
    c+=ink*bell(dist/14.)*pow(grain,6.)*2.8;
    // A and I share the pin pitch of the surrounding processor.
    float ai=min(line(vec2(abs(q.x+14.),q.y),vec2(0.,-29.),vec2(21.,29.)),
      line(q,vec2(-26.,9.),vec2(-2.,9.)));
    ai=min(ai,line(q,vec2(29.,-29.),vec2(29.,29.)));
    if(core<-4.)c=mix(ice,ink,.44)*(.04+1.45*bell(ai/4.)+.23*bell(ai/11.))*(.4+1.6*grain);
  }
  if(abs(row)<1.5){
    float rad=length(v);
    if(rad<42.)c=ink*(.07+.07*bell(rad/20.));
    if(!${dissolve ? 'true' : 'false'})c+=ink*(.9*stroke(rad-42.,1.)+.21*bell((rad-42.)/5.)+.29*stroke(rad-48.,.65)*step(.25,sin(atan(v.y,v.x)*3.)));
    else v*=.75;
    float icon;
    if(q.x<0.){
      if(row<-.5)icon=min(abs(length(v+5.)-13.),line(v,vec2(5.),vec2(19.)));
      else if(row<.5)icon=min(abs(box(v,vec2(13.,18.))-2.),line(vec2(v.x,abs(v.y)-5.),vec2(-7.,0.),vec2(7.,0.)));
      else{
        icon=line(abs(v),vec2(20.,0.),vec2(10.,12.));
        icon=min(icon,line(v,vec2(4.,-16.),vec2(-4.,16.)));
      }
    }else{
      if(row<-.5){
        vec2 b=mat2(.707,.707,-.707,.707)*v;
        icon=min(abs(box(b,vec2(19.,5.))),line(v,vec2(0.,17.),vec2(18.,17.)));
      }else if(row<.5)icon=min(abs(rad*${dissolve ? '.75' : '1.'}-19.),min(abs(length(v*vec2(2.1,1.))-19.),line(v,vec2(-18.,0.),vec2(18.,0.))));
      else{
        vec2 b=vec2(abs(v.x+11.),abs(v.y)-14.);
        icon=min(abs(length(b)-4.),min(abs(length(v-vec2(12.,-13.))-4.),line(v,vec2(-11.,-10.),vec2(-11.,10.))));
        icon=min(icon,min(line(v,vec2(-11.,4.),vec2(12.,-4.)),line(v,vec2(12.,-4.),vec2(12.,-9.))));
      }
    }
    c+=ice*(stroke(icon,1.7)+.12*bell(icon/4.));
    if(${dissolve ? 'true' : 'false'})c*=.48+hash(floor(p/2.))*1.65;
  }
  `);
  for (let i = 0; i < 2800; i++) {
    const x = random() * 890 - 445,
      y = (random() - 0.5) * 380;
    if (abs(x) < 120) continue;
    point(540 + x, 607 + y, 0, 1 + random() ** 5 * 4, random() ** 6 * 0.73, [0.2, 0.72, 1]);
  }
  if (!dissolve) return;
  renderer.userData = { liveAnim: 'motor', animStart: dots.length / 3 };
  for (const side of [-1, 1])
    for (const lane of [-1, 0, 1]) {
      const end = lane ? 320 : 394,
        h = lane * 143;
      for (let i = 0; i < 6600; i++) {
        const t = random(),
          w = random() - 0.5,
          phase = w * 4 + lane + side * 0.5;
        const fuzz = (random() - 0.5) * random() ** 4 * 118;
        let x = 106 + (end - 106) * t,
          y =
            h * (0.47 + 0.53 * t * t * (3 - 2 * t)) +
            (18 + 9 * sin(PI * t)) * (sin(6 * t + phase) + 0.75 * w);
        const isHalo = i < 2150;
        if (isHalo) {
          const r = 42 + random() ** 3 * 42,
            a = TAU * t;
          x = end + r * cos(a);
          y = h + r * sin(a);
        }
        x += fuzz;
        y += fuzz * (random() - 0.5);
        if (x < 94 || Math.hypot(x - end, y - h) < 39) continue;
        point(
          540 + side * x,
          607 + y,
          0,
          1.2 + random() ** 3 * 4.3,
          (0.1 + random() ** 4 * 1.8) * (0.26 + cos(phase + t * 7) ** 2),
          side < 0 ? [0.13, 0.53, 1] : [0.05, 1, 0.84],
          isHalo ? -1 : t,
          side,
          lane,
          phase,
        );
      }
    }
}
function swarm() {
  stars(9200);
  field(`
    vec2 q=p-vec2(540.,607.);
    float fog=clouds(q*.017);
    c+=mix(vec3(.025,.27,1.),vec3(.015,1.,.8),sat(.5+q.x/510.))*
       (.24*bell(length(q)/151.)+.105*bell(length(q*vec2(.45,1.))/196.))*fog;
    c+=ice*.55*bell(length(q)/22.);
  `);
  // A lattice breaking up at its edges. All six streams sample the same field.
  const jitter = () => random() + random() - 1;
  for (let i = 0; i < 35000; i++) {
    let x = jitter() * 150,
      y = jitter() * 150,
      z = jitter() * 150;
    const edge = max(abs(x), abs(y), abs(z));
    if (edge > 108) continue;
    const diffuse = random() ** 5 * 42;
    const snap = (v) => Math.round(v / 7) * 7 + jitter() * (0.8 + diffuse);
    x = snap(x);
    y = snap(y);
    z = snap(z);
    const u = x * 0.9 + z * 0.435,
      v = y * 0.94 + 0.34 * (z * 0.9 - x * 0.435);
    const light = (0.11 + random() ** 5 * 1.7) * (0.35 + 0.65 * sqWave(0.045 * x + 0.027 * y + 0.032 * z));
    point(540 + u, 607 + v, z * 0.5, 1.3 + random() ** 3 * 3.6, light, [0.11, 0.66 + u * 0.002, 1]);
  }
  renderer.userData = { liveAnim: 'swarm', animStart: dots.length / 3 };
  function sqWave(v) {
    return cos(v) ** 2;
  }
  for (const side of [-1, 1])
    for (const lane of [-1, 0, 1]) {
      const end = lane ? 329 : 408,
        h = lane * 141;
      const color = side < 0 ? [0.09, 0.45, 1] : [0.07, 1, 0.82];
      for (let j = 0; j < 32; j++) {
        const f = j / 31 - 0.5,
          phase = f * 5 + side * 0.55 + lane;
        for (let i = 0; i < 164; i++) {
          const t = (i + random()) / 164;
          const fan = sin(PI * t),
            noise = jitter() * random() ** 5 * 68;
          const x = side * (36 + t * (end - 36) + fan * 13 * sin(phase + t * 6) + noise);
          const y =
            h * (0.25 + 0.75 * t * t * (3 - 2 * t)) +
            fan * (39 * sin(t * 6 + phase) + 32 * f) +
            noise * jitter();
          point(
            540 + x,
            607 + y,
            0,
            1.5 + random() ** 4 * 3.4,
            (0.16 + random() ** 3 * 1.65) * (0.25 + sqWave(phase + t * 7)),
            color,
            t,
            side,
            lane,
            phase,
          );
        }
      }
      for (let i = 0; i < 2700; i++) {
        const t = random(),
          r = 49 * t ** 1.7,
          a = r * 0.108 + PI * (i % 2) + jitter() * 0.42;
        const drift = jitter() * random() ** 3 * 43;
        point(
          540 + side * (end + r * cos(a) + drift),
          607 + h + r * sin(a) + drift * jitter(),
          0,
          1 + 3 * random(),
          0.08 + random() ** 4 * 0.94,
          color,
          -1,
          side,
          lane,
          a,
        );
      }
    }
}
// A single flat sheet. The camera projects the glyphs as well as the grid.
// GPU glyph-atlas shader keeps uTime = 0 crisp while spinning the 3-arm spiral
// and floating each individual character vertically during playback.
function asciiPlane() {
  stars();
  const cols = 78,
    rows = 24;
  const glyphs = ' .:;-=+*xX%#@01/<>:;{}[]+-|';
  const cw = 48,
    ch = 72;
  const atlas = document.createElement('canvas');
  atlas.width = glyphs.length * cw;
  atlas.height = ch;
  const actx = atlas.getContext('2d');
  actx.font = 'bold 52px monospace';
  actx.textAlign = 'center';
  actx.textBaseline = 'middle';
  actx.fillStyle = '#ffffff';
  for (let k = 0; k < glyphs.length; k++) actx.fillText(glyphs[k], (k + 0.5) * cw, ch * 0.52);
  const atlasTex = new THREE.CanvasTexture(atlas);
  atlasTex.minFilter = THREE.LinearMipmapLinearFilter;
  atlasTex.magFilter = THREE.LinearFilter;
  atlasTex.anisotropy = 8;
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uAtlas: { value: atlasTex },
      uTime: timeUniform,
      uCount: { value: glyphs.length },
    },
    vertexShader: vert,
    fragmentShader:
      base +
      `
      uniform sampler2D uAtlas;
      uniform float uCount;
      void main(){
        vec2 grid = vec2(78., 24.);
        vec2 cell = floor(coord * grid);
        vec2 local = fract(coord * grid);
        float i = cell.x;
        float j = 23. - cell.y;
        float x = (i + 0.5) / 78. - 0.5;
        float y = (j + 0.5) / 24. - 0.5;
        float r = length(vec2(2. * x, y));
        float theta = atan(y, 2. * x);
        // Keep each cell's glyph fixed from uTime = 0 so characters never snap or jitter.
        float arms0 = 0.5 + 0.5 * cos(3. * theta + 21. * r);
        float armsLive = 0.5 + 0.5 * cos(3. * theta + 21. * r - uTime * 1.45);
        float core = exp(-r * r * 75.);
        float rnd = hash(vec2(i + 1.3, j + 7.1));
        float light0 = min(1., core + pow(arms0, 3.) * exp(-r * r * 6.) + 0.24 * rnd);
        float lightLive = min(1., core + pow(armsLive, 3.) * exp(-r * r * 6.) + 0.24 * rnd);
        bool rim = j < 0.5 || i < 0.5 || i > 76.5 || j > 22.5;
        float idx = 0.;
        if (rim) {
          bool corner = mod(i, 7.) < 0.5 || mod(j, 6.) < 0.5;
          idx = corner ? 24. : (j < 0.5 || j > 22.5 ? 25. : 26.);
        } else if (light0 < 0.21 && hash(vec2(i * 3.1, j * 5.7)) < 0.24) {
          idx = 13. + floor(hash(vec2(i + 19., j + 3.)) * 11.);
        } else {
          idx = floor(1. + light0 * 11. + 0.5);
        }
        // Individual character vertical float (zero offset at uTime = 0).
        float phase = i * 0.43 + j * 0.67 + rnd * 6.28;
        float bob = rim ? 0. : 0.14 * (sin(uTime * 2.1 + phase) - sin(phase));
        vec2 sampleUV = vec2((idx + clamp(local.x, 0.04, 0.96)) / uCount, clamp(local.y + bob, 0.0, 1.0));
        float mask = (local.y + bob < 0. || local.y + bob > 1.) ? 0. : texture2D(uAtlas, sampleUV).a;
        float t = x + 0.5;
        vec3 col = vec3(
          min(1., (52. + 225. * t + core * 148.) / 255.),
          min(1., (238. - 107. * t + core * 145.) / 255.),
          1.
        ) * (1.75 + 0.7 * lightLive);
        float alpha = (rim ? 0.93 : min(1., 0.34 + lightLive)) * mask;
        gl_FragColor = vec4(col, alpha);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(928, 442), mat);
  mesh.rotation.set(-0.96, -0.23, 0.14, 'ZYX');
  mesh.position.set(-30, 115, 0);
  scene.add(mesh);
  renderer.userData = { liveAnim: 'asciiPlane' };
}
function orbit() {
  stars(10200);
  renderer.userData = { liveAnim: 'orbit', animStart: dots.length / 3 };
  const gold = [1, 0.51, 0.2],
    frost = [0.22, 0.63, 1];
  field(`
    vec2 q=p-vec2(540.,726.);
    float r=length(q), a=atan(q.y,q.x);
    float spin=uTime*.11;
    vec2 wind=vec2(cos(a-r*.008-spin),sin(a-r*.008-spin));
    float gas=clouds(wind*(1.3+r*.028)+q*.008-vec2(uTime*.08,-uTime*.05));
    float flame=1.+.13*sin(a*6.-uTime*.85+r*.06)*smoothstep(18.,72.,r);
    c+=vec3(1.,.36,.07)*(bell(r/54.)*gas*1.42*flame+bell(r/112.)*gas*gas*.45*flame);
    c+=vec3(1.,.79,.54)*(1.48*bell(r/13.)+.28*bell(q.y/1.25)*bell(q.x/96.));
    c+=vec3(1.,.65,.24)*(1.-smoothstep(23.,29.,r))*(1.2+.7*gas);
    c+=vec3(1.,.64,.26)*bell((r-27.)/5.)*(.4+.6*noise(wind*24.+uTime*.42));
    c+=blue*.15*bell((r-324.)/42.)*clouds(q*.021+vec2(uTime*.025,-uTime*.018));
  `);
  for (let i = 0; i < 23000; i++) {
    const t = random(),
      r = t * 60,
      a = t * 0.6 + (TAU * (i % 9)) / 9 + (random() - 0.5) * (0.42 + random() ** 3 * 3);
    point(
      540 + r * cos(a),
      726 + r * sin(a),
      0,
      1 + random() ** 3 * 4.5,
      (1 - t) ** 2 * (0.13 + random() ** 4 * 2.9),
      gold,
    );
  }
  // Inner orbits dissolve into fine dust. The annual interval stays in SVG.
  for (const radius of [131, 230, 324]) {
    for (let i = 0; i < 14000; i++) {
      const a = TAU * random(),
        width = radius === 324 ? 5 : 13;
      const r =
        radius +
        (random() - 0.5) * (2 + width * (1 + sin(a * 3 + radius)) * random() ** 2 + random() ** 6 * 66);
      point(
        540 + r * cos(a),
        726 + r * sin(a),
        0,
        1 + random() ** 4 * 4,
        (0.04 + random() ** 6 * 1.14) * (0.22 + 0.78 * cos(a * 2 + radius) ** 2),
        radius === 131 ? [0.76, 0.61, 0.7] : frost,
      );
    }
  }
}
function prism() {
  stars();
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    sheet(
      6,
      2,
      (u, v) => {
        let b = u * TAU + a,
          r = sin(v * PI) * 42,
          d = 18 + v * (i % 2 ? 117 : 160);
        return [826 + d * cos(a) + r * cos(b) * sin(a), 265 + d * sin(a) - r * cos(b) * cos(a), r * sin(b)];
      },
      `
      vec3 tint=mix(vec3(.24,.95,.84),vec3(.71,.36,1.),sat((p.x-683.)/270.));
      c=tint*(.095+.9*rim*rim+1.75*stroke(abs(fract(u*6.)-.5)-.477,.02)+1.26*stroke(v-.5,.003));
      c+=ice*pow(noise(coord*64.),8.)*.42;
      c+=mix(ice,vec3(.55,.2,1.),u)*.48*pow(noise(vec2(u*52.,v*5.)),3.);
      c*=2.2;
      alpha=.92;
    `,
      2 + i,
    );
  }
}
function compass() {
  stars();
  field(`
  vec2 q=p-vec2(540.,583.);
  float r=length(q),a=atan(q.y,q.x);
  vec3 tint=mix(blue,fire,.5+.5*cos(a+.74));
  c+=tint*(.14*clouds(p*.03)*bell((r-161.)/70.)+.69*stroke(r-176.,.95)+.43*stroke(r-128.,.65));
  c+=ice*stroke(sin(a*60.),.22)*stroke(r-156.,mix(5.,13.,stroke(sin(a*12.),.12)));
  vec2 t=mat2(.71,.704,-.704,.71)*q;
  float edge=abs(t.y)+.22*abs(t.x)-46.;
  c+=tint*(stroke(edge,1.2)*1.8+bell(edge/12.)*.2);
  if(edge<0.)c+=tint*(.13+.33*step(0.,t.x*t.y)+.46*pow(noise(p*.4),3.));
  c+=ice*(bell(t.y/1.1)*bell(t.x/244.)+stroke(r-20.,1.)+1.6*bell(r/10.));
  `);
}
function dialogue() {
  // The contour lines and localized dialogue are composed as vectors in light.cjs.
  stars();
}
function twins() {
  stars();
  field(`
  for(int i=0;i<2;i++){
    float k=float(i);
    vec2 q=p-vec2(760.+k*125.,230.+k*47.);
    float r=length(q),d=r-107.,a=atan(q.y,q.x);
    vec3 tint=mix(vec3(.09,.64,1.),vec3(1.,.34,.21),k);
    c+=tint*(.14*bell(d/41.)+.63*bell(d/6.)+.75*stroke(d,1.));
    if(d<0.){
      vec2 m=vec2(a*6.,sqrt(-d)*4.);
      c+=tint*(.04+.32*clouds(m*.7)*exp(d/55.)+.31*stroke(sin(m.y),.26)*exp(d/42.));
    }
  }
  `);
}

// Two independent light guides. Preset keys are kept for existing drafts.
// No reminder text or ranking is assumed by either sculpture.
function partnership(linked) {
  stars();
  const T = THREE,
    rig = new T.Group();
  rig.position.y = 110;
  rig.rotation.z = linked ? 0.21 : 0.1;
  rig.name = linked ? 'linked-orbits' : 'duet';
  scene.add(rig);
  renderer.userData = { rig, liveAnim: 'partnership' };
  field(`vec2 q=p-vec2(540.,610.);
    c+=mix(blue,vec3(.9,.18,.39),sat(.5+q.x/520.))*.085*bell(length(q*vec2(.53,1.))/128.)*clouds(q*.016);`);
  for (const sign of [-1, 1]) {
    const group = new T.Group();
    group.name = sign < 0 ? 'partner-a' : 'partner-b';
    rig.add(group);
    // Closed links lie in transverse planes. For the duet, both arcs
    // wind around one shared axis and taper into fine filaments at the ends.
    function spine(t) {
      if (linked) {
        const a = t * TAU;
        return new T.Vector3(sign * 126 + 167 * cos(a), 121 * sin(a), sign * 115 * sin(a));
      }
      const a = TAU * (t * 1.61 - 0.054),
        env = sin(PI * t) ** 0.69;
      return new T.Vector3((t - 0.5) * 816, sign * env * 126 * cos(a), sign * env * 127 * sin(a));
    }
    const path = new T.CatmullRomCurve3(
      Array.from({ length: linked ? 192 : 193 }, (_, i) => spine(i / 192)),
      linked,
    );
    const geom = path.computeFrenetFrames(480, linked);
    // Use the parallel transport frame to braid open particle filaments.
    // Both partners remain independent children of the playback rig.
    const grains = [],
      colors = [],
      pMeta = [];
    for (let i = 0; i < 73000; i++) {
      const t = random(),
        p = path.getPointAt(t),
        j = Math.floor(t * 480);
      const lane = i % 73,
        phase = (TAU * lane) / 73;
      const v = phase + TAU * t * (linked ? 2 : 1.55) + 0.53 * sin(phase * 3 + t * TAU * 2);
      const scale = linked ? 1 : sin(PI * t) ** 0.72;
      const r =
        scale * (31 + 11 * sin(phase * 7 + t * TAU * 3) + 6 * cos(phase * 13 - t * TAU)) +
        (random() - 0.5) * (3 + random() ** 5 * 143);
      p.addScaledVector(geom.normals[j], r * cos(v)).addScaledVector(geom.binormals[j], r * sin(v));
      grains.push(p.x, p.y, p.z);
      pMeta.push(t, sign, linked ? 1 : 0, phase);
      const k = (0.115 + random() ** 6 * 2.35) * (0.22 + 0.78 * cos(phase * 2 + t * TAU * 2) ** 2);
      const hue = 0.5 + 0.5 * sin(phase + TAU * t);
      colors.push(
        ...(sign < 0
          ? [0.1 * k, (0.4 + 0.57 * hue) * k, k]
          : [k, (0.21 + 0.37 * hue) * k, (0.65 - 0.46 * hue) * k]),
      );
    }
    const dust = new T.BufferGeometry();
    dust.setAttribute('position', new T.Float32BufferAttribute(grains, 3));
    dust.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    dust.setAttribute('aMeta', new T.Float32BufferAttribute(pMeta, 4));
    group.add(
      new T.Points(
        dust,
        new T.ShaderMaterial({
          uniforms: { uTime: timeUniform, uPointScale: pointScaleUniform },
          vertexShader: `
            uniform float uTime; uniform float uPointScale;
            attribute vec3 color; attribute vec4 aMeta;
            varying vec3 vColor;
            vec3 spineAt(float t, float sg, float lnk) {
              if (lnk > 0.5) {
                float a = t * 6.2831853;
                return vec3(sg * 126. + 167. * cos(a), 121. * sin(a), sg * 115. * sin(a));
              }
              float a = 6.2831853 * (t * 1.61 - 0.054);
              float env = pow(max(0.0, sin(3.14159265 * t)), 0.69);
              return vec3((t - 0.5) * 816., sg * env * 126. * cos(a), sg * env * 127. * sin(a));
            }
            void main() {
              vec3 p3 = position;
              float alpha = 0.76;
              if (uTime > 0.0) {
                float t0 = aMeta.x, sg = aMeta.y, lnk = aMeta.z;
                float t1 = fract(t0 + (lnk > 0.5 ? sg * 0.11 : 0.12) * uTime);
                vec3 s0 = spineAt(t0, sg, lnk);
                vec3 s1 = spineAt(t1, sg, lnk);
                p3 += (s1 - s0);
                if (lnk < 0.5) alpha *= smoothstep(0.0, 0.09, t1) * (1. - smoothstep(0.91, 1.0, t1));
              }
              vec4 mv = modelViewMatrix * vec4(p3, 1.0);
              vColor = color * alpha;
              gl_PointSize = max(1.0, 2.35 * uPointScale / -mv.z);
              gl_Position = projectionMatrix * mv;
            }`,
          fragmentShader: `
            varying vec3 vColor;
            void main() {
              vec2 d = gl_PointCoord * 2. - 1.;
              if (dot(d, d) > 1.) discard;
              gl_FragColor = vec4(vColor, 1.0);
            }`,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    // A set of free strands peels off the particle stream, then rejoins the other end.
    for (let j = 0; j < 9; j++) {
      const nodes = [];
      for (let i = 0; i <= 240; i++) {
        const t = i / 240,
          p = path.getPointAt(t),
          a = TAU * (j / 9 + 2 * t);
        const r = (36 + j * 2.6) * (linked ? 1 : sin(PI * t) ** 0.82);
        nodes.push(
          p
            .addScaledVector(geom.normals[i * 2], r * cos(a))
            .addScaledVector(geom.binormals[i * 2], r * sin(a)),
        );
      }
      group.add(
        new T.Line(
          new T.BufferGeometry().setFromPoints(nodes),
          new T.LineBasicMaterial({
            color: sign < 0 ? 0x76dfff : 0xffb689,
            transparent: true,
            opacity: 0.43,
          }),
        ),
      );
    }
  }
}
function faders() {
  partnership(true);
}
function checklist() {
  partnership(false);
}
// Page 11. Microphone suspended in a spectral sound wave below the phrase list.
function voiceprint() {
  stars();
  field(`
  vec2 q=p-vec2(540.,1124.);
  // Let a flowing sheet of sound fold into the capsule. The open crescent
  // and a single diffraction star suggest a stand without drawing hardware.
  vec2 m=q+vec2(0.,27.);
  float d=box(m,vec2(0.,42.))-59.;
  vec3 cyan=vec3(.09,.48,1.), pearl=vec3(.58,.89,1.);
  vec3 tint=mix(cyan,pearl,sat(.5+m.x/135.-m.y*.002));
  c+=tint*(.115*bell(d/16.)+.065*bell(d/52.));
  if(d<4.){
    float width=sqrt(max(0.,sq(59.)-sq(max(0.,abs(m.y)-42.))));
    for(int i=0;i<42;i++){
      float t=float(i)/41.;
      float a=m.y*.024+3.8*t+.62*sin(m.y*.037+t*4.);
      float x=width*sin(a);
      float light=.06+.36*sq(cos(t*4.+m.y*.009))+.28*bell((t-.46)/.07);
      c+=mix(cyan,pearl,t)*light*bell((m.x-x)/1.06)*(1.-smoothstep(-2.,4.,d));
    }
  }
  float arc=length(vec2(m.x,max(0.,m.y-34.)))-88.;
  float end=smoothstep(-28.,58.,m.y);
  c+=tint*end*(1.12*bell(arc/3.1)+.32*bell((arc+8.)/1.15)+.23*bell(arc/14.));
  vec2 star=q-vec2(0.,96.);
  c+=vec3(.68,.94,1.)*(2.8*bell(length(star)/5.)+.45*bell(length(star)/18.)
    +1.42*bell(star.x/1.6)*bell(star.y/33.)+bell(star.y/1.25)*bell(star.x/25.));
  `);
  for (let i = 0; i < 9700; i++) {
    const t = random(),
      a = TAU * random();
    const y = 204 * t - 102;
    const r = sqrt(max(0, 59 ** 2 - max(0, abs(y) - 42) ** 2)) + random() ** 6 * 42;
    const x = cos(a) * r;
    point(
      540 + x,
      1097 + y + sin(a) * random() ** 4 * 35,
      0,
      1 + random() ** 4 * 5,
      random() ** 6 * 0.96,
      [0.42, 0.8, 1],
    );
  }
  for (let i = 0; i < 760; i++) {
    const t = random() ** 1.65;
    point(
      540 + (i % 2 ? 1 : -1) * (104 + t * 318),
      1112 + (random() + random() - 1) * (115 + 72 * t),
      0,
      1.3 + random() ** 3 * 3.5,
      (1 - t) * (0.12 + random() ** 4 * 1.16),
      [0.31, 0.6, 1],
    );
  }
}
