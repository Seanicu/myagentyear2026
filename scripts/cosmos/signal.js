// An accretion disk sampled as a twisted sheet of luminous keys.
function well() {
  stars();
  field(`
 vec2 q=p-vec2(557.,1102.);
 q.y+=.133*q.x;
 vec2 plane=vec2(q.x,q.y*2.76);
 float r=length(plane),a=atan(plane.y,plane.x);
 float phase=a+.00095*r+.45*log(1.+r*.004);
 vec2 uv=vec2(phase/tau*124.,sqrt(r)*1.34);
 // Offset the polar seam by an integral number of symbols.
 vec2 id=floor(uv);
 float h=hash(id),k=hash(id+921.);
 float haze=bell((r-346.)/356.);
 float neon=bell((r-254.)/89.)+.54*bell((r-476.)/109.);
 float arcs=pow(noise(vec2(id.y*1.3,cos(phase)*2.)),3.);
 float wet=noise(plane/133.)+.24*noise(plane/42.);
 float power=(.016+.22*h+.52*wet*wet+arcs+.9*pow(k,14.))*haze;
 float focus=bell((q.y-22.)/298.);
 float mark=tile(uv,h);
 float blur=smoothstep(150.,360.,abs(q.y));
 mark=mix(mark,.18+.44*stroke(max(abs(fract(uv.x)-.5),abs(fract(uv.y)-.5)),.30),blur);
 vec3 ink=mix(vec3(.065,.23,1.),vec3(.025,1.,.75),smoothstep(-295.,326.,q.x-q.y*.72));
 ink+=vec3(.33,.55,.34)*pow(h,19.);
 float f=smoothstep(115.,174.,r);
 float path=bell((r-188.)/18.);
 c+=ink*f*(mark*power*(.42+neon*2.98+3.3*path+pow(k,23.)*3.)*focus+.04*neon+.14*path);
 c+=ink*bell((r-162.)/8.)*(.12+.38*mark);
 c+=ink*(.024+.21*pow(k,19.))*haze*f*tile(uv*2.+.37,k)*wet;
 c+=ink*pow(k,45.)*mark*f*haze*(.64+neon);
 // Dim smoothly towards the text, leaving individual flecks in the gap.
 float falloff=smoothstep(681.,1085.,y+77.*(wet-.55));
 c*=falloff*falloff;
 c+=ink*.15*pow(hash(floor(uv*1.63)),46.)*bell((y-948.)/134.)*tile(uv*1.63,h);
 `);
}
// Typeset on a single long sheet before projecting it towards the horizon.
// Every run has its own start, end and colour. The glyph tops point left
// when the reader is looking along the text into the distance.
function archiveFloor() {
  const canvas = document.createElement('canvas');
  canvas.width = 3072;
  canvas.height = 4096;
  const ctx = canvas.getContext('2d');
  const alphabet = '0101  0123456789λπ→∑Ω〈〉{}[]+ ×  /?= ∞ ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const fragments = [
    'return ',
    'agent.',
    'next()',
    'hello',
    'user_',
    'await ',
    'read()',
    '{ ... }',
    '//  ',
    'idea.',
    '+1 ',
    '01 ',
    'prompt',
    '<> ',
    ' / ',
    '>> ',
  ];
  const palette = ['#78deea', '#86a8ec', '#ffa46b', '#d6afff', '#65efc5', '#e5edff', '#fdc68f', '#a993ff'];
  const pick = (a) => a[Math.floor(random() * a.length)];
  function run(x, y, size, length, ink, across) {
    let str = '';
    while (str.length < length) str += random() < 0.14 ? pick(fragments) : pick(alphabet);
    ctx.save();
    ctx.translate(x, y);
    if (!across) ctx.rotate(-PI / 2);
    ctx.scale(across ? 1 : 1.64, across ? 1.8 : 1);
    ctx.font = 'bold ' + size + 'px monospace';
    ctx.fillStyle = ink;
    ctx.fillText(str.slice(0, length), 0, 0);
    ctx.restore();
  }
  // Irregular islands of large symbols and luminous small print, with no panels.
  for (let band = 0; band < 3; band++) {
    for (let i = 0; i < [150, 40, 18][band]; i++) {
      const across = random() < 0.26;
      const x = random() * 3060,
        y = random() * 5100;
      const size = [15, 32, 56][band] * (0.8 + random() * 0.6);
      const ink = pick(palette);
      const rows = 1 + Math.floor(random() * [11, 6, 3][band]);
      for (let j = 0; j < rows; j++) {
        const rag = (random() - 0.5) * size * 7,
          delta = j * size * 1.26;
        ctx.globalAlpha = (0.29 + random() * 0.7) * [0.55, 0.89, 1][band];
        run(
          x + (across ? rag : delta),
          y + (across ? delta * 1.8 : rag),
          size,
          Math.floor((0.24 + 0.76 * random()) * [39, 24, 13][band]),
          ink,
          across,
        );
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}
function dawnGate() {
  const flowers = paint((layer) => garden(layer, layer, true, true));
  arrival(flowers);
}

function arrival(flowers) {
  stars(13800);
  field(
    `
 vec2 q=p-vec2(540.,962.);
 float u=q.x,h=-q.y;
 vec3 gold=vec3(1.,.67,.38),frost=vec3(.37,.66,.83),opal=vec3(.92,.91,1.);
 float n=clouds(p/194.),dust=clouds(p/77.+n*3.);

 float mist=bell(u/487.)*bell((h-173.)/362.)*smoothstep(308.,576.,y);
 c+=mix(frost,gold,.28+.26*n)*mist*pow(n+.11,3.)*.65;
 // Oblique morning light through the opening. The lintel recedes in perspective.

 float height=433.-u*.29;
 float top=h-height;
 float right=u-104.,left=-u-102.;
 float d=max(top,max(left,right));
 vec2 axis=vec2(u+.63*h,h);
 float rays=pow(noise(axis*vec2(.074,.0015)),6.)+.9*noise(axis*vec2(.017,.0008));
 float rayMask=smoothstep(289.,624.,y)*bell((axis.x-159.)/152.)*bell((h-325.)/294.);
 c+=gold*rays*rayMask*.42;
 float fleck=pow(noise(vec2(u*.071,h*.004)),7.);
 float smoke=clouds(p/vec2(169.,88.)+n*1.7);
 float sun=bell((u+40.)/79.)*bell((h-118.)/136.);
 vec3 sky=mix(vec3(.21,.41,.62),vec3(1.,.73,.4),smoothstep(-.18,.64,1.-h/390.));
 vec3 entry=sky*(.36+.26*rays+1.24*pow(smoke,2.))+sun*vec3(1.6,1.27,.87);
 entry+=vec3(.98,.94,.75)*smoothstep(.31,.72,dust)*bell((h-87.)/115.)*.59;
 // Floating ridges of cloud inside the bright opening.
 for(int j=0;j<4;j++){
 float k=float(j);
 float profile=pow(abs(u/132.),1.2)*65.+(clouds(vec2(u/92.,3.31*k))-.3)*66.+42.-k*16.;
 entry*=1.-(.19+k*.063)*(1.-smoothstep(profile-1.,profile+2.,h));
 }
 ${flowers ? `
 // The same blue nebula and sunlit ridges that appeared inside the CRT.
 vec2 st=p/vec2(240.,145.);
 float gas=clouds(st+2.8*clouds(st+4.));
 float fog=clouds(st*2.3+gas*3.);
 float band=bell((y+.38*x-703.+75.*gas)/109.);
 vec3 dusk=vec3(.001,.003,.008)+mix(vec3(.035,.095,.42),vec3(.25,.45,.87),fog)
       *pow(gas,3.)*(.04+1.9*band)*smoothstep(265.,470.,y);
 dusk+=vec3(.06,.26,.68)*bell((y-681.)/117.)*(.14+sq(fog));
 float horizon=805.-abs(u)*.30+42.*(clouds(vec2(x/125.,1.))-.5);
 c=dusk*(1.-smoothstep(horizon-2.,horizon,y))+.13*c;
 float radius=length(vec2(u,h-149.));
 entry=dusk+.55*vec3(.13,.24,.55)*bell((h-229.)/130.);
 entry+=vec3(.91,.42,.23)*exp(-abs(h-137.)/65.);
 entry+=vec3(1.,.72,.42)*(4.*(1.-smoothstep(40.,41.,radius))+.75*bell(radius/82.)+.5*bell((h-149.)/1.9));
 for(int j=0;j<5;j++){
   float k=float(j);
   float ridge=129.-k*24.+abs(u)*(.22+.19*float(j%2))+36.*(clouds(vec2(x/67.,k+3.))-.5);
   if(h<ridge)entry=mix(vec3(.004,.012,.054),vec3(.91,.39,.25),exp(-k*.94)*bell(u/104.))*(.58+fog)
      +vec3(.43,.5,.92)*exp((h-ridge)/3.)*pow(hash(floor(p)),9.);
 }
 entry+=vec3(.18,.32,.66)*exp(-abs(d)/12.);
 ` : ''}
 c=mix(c,entry,1.-smoothstep(-1.,1.,d));
 c+=mix(gold,opal,.52)*(bell(d/2.1)*1.49+.34*exp(-abs(d)/26.));
 // Luminous glass jambs split the light into fine, uneven vertical traces.
 for(int j=0;j<19;j++){
 float k=float(j),offset=hash(vec2(k,3.));
 float span=112.+k*6.+k*k*.63;
 float height2=(365.+offset*191.)*(1.-k*.024)-u*.29;
 float tip=smoothstep(-42.,8.,height2-h);
 float w=abs(u)-span;
 vec3 pigment=mix(frost,gold,offset);
 float shine=(.06+.53*pow(offset,4.))*(.47+noise(vec2(h*.012,k)));
 c+=pigment*shine*tip*(bell(w/(.57+offset))+.128*bell(w/9.));
 c+=pigment*.45*tip*bell(w/2.)*pow(noise(vec2(floor(h/4.),k)),9.);
 }
 float v=abs(u)-103.;
 float glow=exp(-max(0.,v)/112.)*smoothstep(-12.,11.,v)*smoothstep(280.,570.,y);
 c+=frost*glow*(.18+fleck)*(.22+.55*n);
 c+=gold*bell(length(vec2(u+102.,top))/17.)*2.;
 c+=ice*bell(length(vec2(u-103.,top))/12.)*1.46;
 vec2 beam=vec2(u+102.,h-463.);
 float flutes=pow(noise(vec2(atan(beam.y,beam.x)*54.,length(beam)*.003)),5.);
 c+=gold*flutes*bell(length(beam)/173.)*bell((beam.x-.48*beam.y)/69.)*.9;
 c+=ice*.15*bell(top/1.3)*bell(u/232.);
 // The floor starts in the mist. No horizontal luminous line.
 float z=123./max(1.,q.y+27.);
 vec2 uv=vec2(.5+u*z/1090.,1.-z);
 vec3 words=texture2D(archive,uv).rgb;
 words=mix(vec3(dot(words,vec3(.25,.53,.22))),words,1.53);
 words=max(words,0.);
 float lane=smoothstep(.18,.83,noise(vec2(uv.x*38.,uv.y*5.)));
 float stripes=noise(vec2(uv.x*316.,uv.y*5.));
 vec3 reflection=mix(frost,gold,.33+lane*.63)*(.26+stripes*.61)*bell(u/(133.+max(q.y,0.)*.26))*bell(q.y/165.);
 vec3 ground=words*(.24+lane*1.32)*smoothstep(24.,126.,q.y)
    +reflection+frost*(.025+.07*n);
 float shadow=bell((u+q.y*.055-10.)/(18.+.052*max(q.y,0.)))*smoothstep(168.,199.,q.y);
 c=mix(c,ground*(1.-shadow*.97),smoothstep(-10.,58.,q.y));
 ${flowers ? `
 vec4 bank=texture2D(meadow,coord);
 vec3 petals=pow(bank.rgb,vec3(2.35))*(.72+.45*smoothstep(927.,1180.,y));
 float lit=smoothstep(.32,.76,max(bank.r,bank.b));
 petals*=.77+lit*(.23+.65*pow(hash(floor(p*.71)),18.));
 c=mix(c,petals,bank.a*smoothstep(678.,809.,y));
 c*=1.-.88*smoothstep(1130.,1310.,y);
 ` : ''}
 `,
    -10,
    { archive: { value: archiveFloor() }, ...(flowers ? { meadow: flowers } : {}) },
  );
  for (let i = 0; i < 19000; i++) {
    const a = random() * 2 - 1,
      r = 107 + pow(random(), 1.7) * 431;
    const x = (a > 0 ? 1 : -1) * r,
      y = 959 - random() * (438 + random() * 249);
    const b = random() ** 5 * min(1, max(0, (y - 340) / 213)) * exp(-r / 296);
    const c = random() < 0.45 ? [1, 0.67, 0.36] : [0.42, 0.7, 1];
    const size = 1.28 + random() ** 8 * 4.2;
    for (let j = 0, n = 1 + Math.floor(random() ** 14 * 28); j < n; j++)
      point(540 + x, y - j * 0.9, 0, size, b * (1 - j / n) * (flowers ? 0.52 : 1), c);
  }
}
// Unsealed letter. The flap behind the note, the tucked sheet and the two
// front folds each have a separate material, edge light and occlusion.
function letter() {
  stars(8200);
  field(`
 vec2 q=p-vec2(540.,969.);
 vec3 jade=vec3(.12,.67,.59), pearl=vec3(.88,1.,.94);
 float n=clouds(p/190.);
 float mist=clouds(q/vec2(216.,106.)+n*1.83);
 float light=bell(length(q/vec2(424.,244.)));
 c+=mix(vec3(.08,.23,.32),jade,mist)*light*(.14+sq(mist)*.81);
 float drift=atan(q.y,q.x);
 c+=jade*pow(noise(vec2(193.*drift,length(q)*.006)),6.)*light*.24;
 // A narrow pool of reflected light.
 float h=y-1246.+sq(q.x)*.000055;
 c+=jade*bell(q.x/247.)*bell(h/25.)*(.19+.19*noise(vec2(x*.004,h*.74)));
 c+=pearl*bell(q.x/165.)*bell(h/3.)*.19;
 // Fine bands of luminous dust drift away behind the open flap.
 float lift=(y-968.+q.x*.29+63.*sin(x*.008))/(1.+.002*abs(q.x));
 float haze=bell(lift/59.)*(.37+.63*mist);
 float threads=pow(noise(vec2(.003*x,lift*.48)),6.);
 c+=jade*haze*(.064+.47*threads+.14*pow(noise(vec2(x*.65,lift*.41)),6.));
 `);
  // A slight bank exposes the luminous edges of the stationery.
  sheet(
    62,
    58,
    (u, v) => {
      const x = (u - 0.5) * 662,
        y = (v - 0.5) * 608;
      return [528 + x + 0.115 * y, 956 + y - 0.105 * x, 30 + x * 0.31 - y * 0.074];
    },
    `
 vec2 q=(coord-.5)*vec2(662.,608.);
 float x=abs(q.x), y=q.y;
 vec3 paper=vec3(.81,.99,.94), mint=vec3(.33,1.,.77);
 vec3 deep=vec3(.017,.079,.093);
 float grain=hash(p);
 float shimmer=noise(vec2(q.x*.82,q.y*.008));
 float fibre=noise(vec2(q.y*.91,q.x*.025));
 float edge=box(q-vec2(0.,69.),vec2(274.,147.))-9.;
 float flap=-y-266.+.702*x;

 float a=max(max(flap,x-282.),y+80.);
 float letter=box(q+vec2(0.,61.),vec2(232.,132.))-5.;
 float fold=y-76.+x*.58;
 float lower=86.+.53*(length(vec2(x,39.))-39.)-y;
 if(min(edge,min(a,letter))>.8)discard;
 // The inside of the rear flap is lined with luminous microtype.
 vec2 uv=vec2(q.x*.146,q.y*.104);
 float digits=bit(uv,hash(floor(uv)));
 c=deep*(.72+fibre)+mint*(.27*exp(-abs(flap)/18.)+.21*digits);
 c+=paper*(1.3*bell(flap/1.65)+.27*bell((flap+6.)/1.));
 if(letter<0.){
    float shine=exp(-abs(fold)/39.);
    float v=fract((y+158.)/11.);
    float lines=stroke(v-.5,.065)*smoothstep(-157.,-146.,y)*step(x,191.-78.*hash(vec2(floor((y+158.)/11.),0.)));
    float edgeGlow=exp(letter/14.);
    c=paper*(.056+.074*shimmer+.034*grain+.36*edgeGlow+.36*shine);
    c+=paper*(bell(letter/1.4)+.31*lines+.11*digits);
    c+=mint*(.32*shine+.056);
    c+=paper*bell((y+169.)/1.)*step(x,196.)*.38;
 }
 if(edge<=0. && fold>0.){
    float dist=min(abs(edge),fold);
    float f=clamp(fold/180.,0.,1.);
    float left=step(0.,q.x);
    vec3 tint=mix(vec3(.18,.5,.49),vec3(.27,.49,.55),left);
    c=tint*(.09+.28*f+.17*shimmer+.12*grain);
    c+=mint*(.08*digits+.31*exp(-dist/26.));
    c*=1.-.72*exp(-abs(lower)/14.);
    if(lower<0.){
       float flank=1.-x/280.;
       float filigree=pow(.5+.5*cos((y+sq(x)*.00084)*1.5),7.);
       c=deep*(.48+.8*flank+.48*fibre+.26*grain);
       c+=mint*(.16*exp(lower/22.)+.093*filigree*flank+.085*digits);
       c+=paper*(.57*bell(lower/1.42)+.12*bell((lower+6.)/1.1));
    }
    c+=paper*(1.68*bell(fold/2.1)+.74*bell(edge/1.7)+.16*bell((edge+5.)/.8));
    c+=mint*(.35*exp(-fold/17.)+.28*exp(edge/12.));
 }
 // Light pours out of the mouth of the envelope.
 float shine=bell((fold+1.)/14.)*bell(x/251.);
 c+=mint*shine*.36+paper*shine*bell(x/86.)*.94;
 `,
    1,
  );
  // Fine grains rising from the open fold, carried up in a fan.
  renderer.userData = { liveAnim: 'letter', animStart: dots.length / 3 };
  for (let j = 0; j < 27000; j++) {
    const s = random() * 2 - 1,
      u = random(),
      h = u ** 1.65;
    const rise = 257 + random() * 124;
    const x = s * (171 + h * 331) + sin(h * 4 + s) * 21;
    const y = 958 - 95 * abs(s) - h * rise;
    // Keep (1 - h)^1.3 fade in the GPU shader so wrapped particles never create dark gaps.
    const bright = random() ** 6;
    point(540 + x, y - 0.105 * x, 0, 1.2 + random() ** 6 * 5, bright * 3.3, [0.64, 1, 0.88], u, s, rise);
  }
}
