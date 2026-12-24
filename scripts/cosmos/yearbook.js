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
function ribbon() {
  stars();
  for (let k = 0; k < 3; k++)
    sheet(
      320,
      40,
      (u, v) => {
        const a = TAU * u + 1.2 + k * 0.46,
          w = (v - 0.5) * 150;
        return [
          u * 1370 - 145,
          605 + sin(a) * 86 + w * cos(a + 0.8) + 45 * (k - 1),
          -130 + 105 * cos(a) + w * sin(a + 0.8) - k * 45,
        ];
      },
      `
    vec2 g=vec2(u*102.,v*12.);
    float h=hash(floor(g));
    vec3 tint=mix(vec3(.14,.78,1.),vec3(.96,.38,.72),u);
    c=tint*(.11+.75*pow(rim,3.)+1.55*stroke(abs(v-.5)-.492,.004));
    c+=mix(ice,tint,h)*bit(g,h)*(.68+1.9*pow(h,6.));
    c*=smoothstep(.01,.24,u)*smoothstep(.01,.22,1.-u);
    c+=ice*(stroke(fract(v*12.),.021)*.085+.32*pow(noise(g*4.),5.));
    c*=1.7;
    alpha=.86;
  `,
      3 - k,
    );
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
  stars();
  field(`
  for(int i=0;i<2;i++){
    float k=float(i), signX=1.-2.*k;
    vec2 q=p-vec2(407.+k*285.,610.+k*110.);
    q.x*=signX;
    vec3 tint=mix(vec3(.19,.82,1.),vec3(1.,.43,.53),k);
    float r=length(q*vec2(.79,1.));
    float d=r-165.+k*27.;
    float tail=max(max(q.y-209.+k*29.,90.-q.y),abs(q.x+85.+(q.y-128.)*.65)-.46*(209.-k*29.-q.y));
    d=min(d,tail);
    float n=clouds(p*.026);
    c+=tint*(.25*n*bell(d/68.)+.39*bell(d/9.)+1.2*stroke(d,1.2));
    if(d<0.)c+=tint*(.35*exp(d/51.)*n+.16*bell((d+15.)/22.)*pow(.5+.5*sin(d*1.84),3.));
    for(int j=-1;j<2;j++){
      float b=length(q-vec2(float(j)*51.,0.));
      c+=tint*(1.4*bell(b/13.)+.35*bell(b/29.))+ice*stroke(b-10.,.8);
    }
  }
  `);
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
