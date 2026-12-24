// Scenes 10–16. All numbers, axis marks and labels are added later by the SVG renderer.
function motor() {
  stars();
  field(`
  vec2 q=p-vec2(540.,638.);
  float r=length(q), a=atan(q.y,q.x)/tau+.5;
  vec3 tint=mix(vec3(.13,.95,.85),blue,.5+.5*sin(a*tau+.5));
  c+=tint*(.21*bell((r-156.)/66.)*clouds(p*.023)+.058*bell(q.y/80.)*bell(q.x/366.));
  for(int i=0;i<5;i++){
    float j=float(i), h=53.+j*34., t=a*(16.+j*8.)+j*.39;
    float v=abs(fract(t+.006*r)-.5);
    float edge=h+9.*smoothstep(.23,.28,v);
    float d=abs(r-edge);
    c+=tint*(.94*stroke(d,1.1)+.2*bell(d/4.)+.28*stroke(r-h+12.,.7));
    c+=mix(ice,fire,step(.94,hash(vec2(floor(t),j))))*stroke(v-.25,.043)*bell((r-h)/11.);
  }
  vec2 g=abs(q);float lineY=mod(g.y,17.);
  float mask=smoothstep(206.,215.,r)*bell(g.y/95.)*bell((g.x-192.)/186.);
  c+=tint*mask*(stroke(lineY-8.,.7)+.7*stroke(lineY-4.,.45))*noise(p*.048);
  c+=ice*(3.*bell(r/19.)+.65*stroke(r-33.,1.)+.32*bell(q.y/1.3)*bell(q.x/356.));
  `);
}
// A single flat sheet. The camera projects the glyphs as well as the grid.
function asciiPlane() {
  stars();
  const canvas = document.createElement('canvas');
  const cols = 78, rows = 24;
  canvas.width = cols * 32;
  canvas.height = rows * 48;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const ramp = ' .:;-=+*xX%#@';
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = (i + 0.5) / cols - 0.5, y = (j + 0.5) / rows - 0.5;
      const r = Math.hypot(2 * x, y), theta = Math.atan2(y, 2 * x);
      const arms = 0.5 + 0.5 * cos(3 * theta + 21 * r);
      const core = exp(-r * r * 75);
      const light = min(1, core + pow(arms, 3) * exp(-r * r * 6) + 0.24 * random());
      const rim = !j || !i || i === cols - 1 || j === rows - 1;
      const glyph = rim ? (i % 7 === 0 || j % 6 === 0 ? '+' : !j || j === rows - 1 ? '-' : '|')
        : light < 0.21 && random() < 0.24 ? '01/<>:;{}[]'[Math.floor(random() * 11)]
        : ramp[Math.round(1 + light * (ramp.length - 2))];
      const t = x + 0.5;
      ctx.fillStyle = 'rgb(' + (52 + 225 * t + core * 148) + ',' +
        (238 - 107 * t + core * 145) + ',255)';
      ctx.globalAlpha = rim ? 0.93 : min(1, 0.38 + light);
      ctx.fillText(glyph, (i + 0.5) * 32, (j + 0.5) * 48);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 8;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(928, 442),
    new THREE.MeshBasicMaterial({ map, transparent: true, color: new THREE.Color(2.1, 2.1, 2.1) }));
  plane.rotation.set(-0.96, -0.23, 0.14, 'ZYX');
  plane.position.set(-30, 115, 0);
  scene.add(plane);
}
function orbit() {
  stars(13500);
  field(`
  vec2 q=p-vec2(540.,694.);
  float r=length(q),a=atan(q.y,q.x);
  vec3 tint=mix(blue,vec3(1.,.46,.18),pow(.5+.5*cos(a+2.51),7.));
  float n=clouds(p*.032);
  c+=tint*(.38*bell((r-304.)/56.)*n+.14*bell((r-322.)/140.)*n*n);
  for(int i=0;i<16;i++){
   float t=float(i),d=r-315.+t*2.6+9.*sin(a+t*.27);
   c+=tint*stroke(d,.52)*pow(.5+.5*cos(a*4.+t*.84),2.)*.47;
  }
  c+=ice*stroke(r-310.,.9)*.9;
  vec2 g=q+vec2(255.,176.);
  c+=vec3(1.,.66,.32)*(3.*bell(length(g)/13.)+.78*bell(g.y/1.2)*bell(g.x/171.));
  `);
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
