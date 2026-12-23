// A message folded into a paper plane. UVs follow the paper through each
// crease so the type narrows and picks up different colours as it turns.
function send() {
  const tip = [933, 323, 20];
  const nose = `vec2(${tip[0]}.,${tip[1]}.)`;
  stars(15200);
  field(`
 vec2 q=p-${nose};
 vec2 axis=vec2(.74,-.673);
 float along=-dot(q,axis), across=dot(q,vec2(-axis.y,axis.x));
 vec2 sky=vec2(along,across);
 float n=clouds(sky/286.);
 float m=clouds(sky/vec2(275.,93.)+2.4*n);
 float dust=clouds(sky/vec2(122.,47.)+2.4*m);
 vec3 dusk=mix(vec3(.091,.21,.58),vec3(.55,.31,.22),smoothstep(.58,.91,m));
 float veil=.11+1.9*sq(m)*n+sq(dust)*.09;
 c+=dusk*veil*(.72*bell((across+115.)/277.)+.65*bell((across-320.)/187.));
 c+=ice*bell(length(q)/138.)*.32;
 float radial=atan(across,along);
 c+=ice*pow(noise(vec2(radial*191.,length(q)*.002)),6.)*bell(across/386.)*.12;
 c+=vec3(.17,.30,.53)*sq(dust)*bell((y-1088.+x*.33)/300.);
 `);
  const folds = [
    [122, 611, -215],
    [409, 715, 4],
    [408, 892, -102],
    [492, 766, 136],
    [733, 969, 285],
  ];
  // Anchor both rails to the midpoint of the visible centre fold.
  const tail = new THREE.Vector2(...folds[1]).lerp(new THREE.Vector2(...folds[2]), 0.5);
  const tangent = tail
    .clone()
    .sub(new THREE.Vector2(...tip))
    .normalize();
  // Two cubics share a tangent at the inflection. Offset their control
  // polygons rather than their normals, so the inside bends never bunch up.
  function rail(k) {
    const start = tail.clone().add(new THREE.Vector2(0, -21 * k));
    const joint = new THREE.Vector2(496, 1115 + 93 * k);
    const slope = new THREE.Vector2(395, 72 + 15 * k);
    const path = new THREE.CurvePath();
    path.add(
      new THREE.CubicBezierCurve(
        start,
        start
          .clone()
          .addScaledVector(tangent, 340)
          .add(new THREE.Vector2(-145 * k, 18 * k)),
        joint.clone().sub(slope),
        joint,
      ),
    );
    path.add(
      new THREE.CubicBezierCurve(
        joint,
        joint.clone().add(slope),
        new THREE.Vector2(1165 - 233 * k, 1310 + 86 * k),
        new THREE.Vector2(528 - 289 * k, 1605),
      ),
    );
    return path;
  }
  const outside = rail(-1),
    inside = rail(1),
    center = rail(0);
  function stream(u, v) {
    const distance = u * center.getLength();
    const gap = distance - center.curves[0].getLength();
    const i = gap < 0 ? 0 : 1;
    const t0 = center.curves[i].getUtoTmapping((i ? gap : distance) / center.curves[i].getLength());
    const a = outside.curves[i].getPoint(t0),
      b = inside.curves[i].getPoint(t0);
    const t = a.lerp(b, (1 + v) * 0.5);
    return [t.x, t.y, 0];
  }
  const trail = sheet(
    640,
    2,
    (u, v) => stream(u, v * 2 - 1),
    `
 float a=v-.5;
 float arc=log(1.+u*2.);
 vec3 gold=vec3(1.,.59,.33);
 // Five banks of light fibres. Each fans out and folds back as a ribbon,
 // while adjacent fibres within a bank keep their order.
 for(int i=0;i<5;i++){
   float k=float(i);
   float phase=u*8.4+k*1.36;
   float mid=.075*(k-2.)+.167*sin(phase)+.036*sin(u*13.+k);
   float span=.026+.102*sq(cos(phase*.74));
   vec3 tone=i==1?gold:i==2?ice:i==4?vec3(.56,.62,1.):blue;
   float d=a-mid;
   float light=(.45+.48*sq(cos(phase*.94)))*smoothstep(0.,.055+.011*k,u);
   float pixel=max(.0001,fwidth(d));
   c+=tone*light*(.123*bell(d/span)+.28*bell(d*45.));
   c+=tone*light*(i==2?3.2:1.75)*stroke(d,.005)*min(1.,.029/pixel);
   for(int j=-6;j<=6;j++){
     float lane=float(j)/6.;
     float h=hash(vec2(k,float(j)));
     float offset=lane*span*(1.+.12*sin(phase+lane*3.));
     float pulse=.26+.74*sq(sin(u*9.+h*8.));
     float width=.0013+.0025*h*h;
     c+=tone*light*pulse*(.33+.67*h)*stroke(d-offset,width)*min(1.,2.*width/pixel);
   }
 }
 c+=ice*smoothstep(0.,.106,u)*(1.-smoothstep(.08,.24,u))*(.44*bell(a*4.)+1.8*bell(a*24.));
 vec2 grid=vec2(arc*101.,v*13.);
 float glyph=bit(grid,hash(floor(grid)+16.));
 c+=ice*glyph*sq(hash(floor(grid)))*.62*smoothstep(.1,.31,u);
 alpha=smoothstep(0.,.13,v)*(1.-smoothstep(.87,1.,v));
 `,
    1,
  );
  trail.material.blending = THREE.AdditiveBlending;
  for (let i = 0; i < 9100; i++) {
    const u = random(),
      v = (random() - 0.5) * (1.5 + random() ** 3 * 4);
    const [x, y, z] = stream(u, v);
    point(
      x,
      y,
      z,
      1 + 4 * random() ** 7,
      random() ** 6 * 1.76 * THREE.MathUtils.smoothstep(u, 0, 0.06),
      random() < 0.17 ? [1, 0.61, 0.31] : [0.46, 0.69, 1],
    );
  }
  const vertices = [...folds, tip].map(
    ([x, y, z]) => new THREE.Vector3(540 + (x - 540) * (1 - z / 1400), 720 + (y - 720) * (1 - z / 1400), z),
  );
  for (let j = 0; j < 4; j++) {
    function facet(u, v) {
      const tail = vertices[j].clone().lerp(vertices[j + 1], v);
      return vertices.at(-1).clone().lerp(tail, u).toArray();
    }
    // Measure radius and angle in the plane of the paper. A printed row
    // follows a ray from the nose, even across a sharply foreshortened face.
    const apex = vertices.at(-1);
    const edgeA = vertices[j].clone().sub(apex).normalize();
    const edgeB = vertices[j + 1].clone().sub(apex).normalize();
    const across = edgeB.clone().addScaledVector(edgeA, -edgeB.dot(edgeA)).normalize();
    const origin = apex.clone().sub(new THREE.Vector3(540, 720, 0));
    sheet(
      64,
      48,
      facet,
      `
 float panel=${j}.;
 bool wing=panel==0. || panel==3.;
 vec2 tip=${nose};
 vec2 a=vec2(${folds[j][0]}.,${folds[j][1]}.);
 vec2 b=vec2(${folds[j + 1][0]}.,${folds[j + 1][1]}.);
 vec3 ray=world*vec3(1.,-1.,1.)-vec3(${origin.toArray()});
 float radius=length(ray);
 float angle=atan(dot(ray,vec3(${across.toArray()})),dot(ray,vec3(${edgeA.toArray()})));
 float row=angle/${edgeA.angleTo(edgeB)};
 if(panel==2.) row=1.-row;
 vec2 uv=vec2(-log(1.+radius*.002)*(wing?91.:118.),row*${[13, 8, 5, 16][j]}.+panel*71.);
 float h=hash(floor(uv)),r=hash(floor(uv)+42.);
 float glyph=bit(uv,h)*smoothstep(48.,205.,radius);
 float left=line(p,a,tip),right=line(p,b,tip),back=line(p,a,b);
 float edge=min(left,right);
 float fibre=noise(uv*vec2(.08,9.));
 float map=clouds(uv*vec2(.032,.16));
 float caustic=sin(v*5.+u*4.+panel*2.1+map*1.3);
 float gloss=pow(abs(caustic),16.);
 vec3 baseColor=panel==0.?vec3(.18,.47,.95):panel==3.?vec3(.15,.29,.76):vec3(.09,.13,.37);
 vec3 rose=vec3(1.,.47,.25);
 vec3 accent=mix(ice,rose,smoothstep(.37,.89,caustic));
 float fresnel=.26+.57*rim;
 float ink=(.1+1.46*r*r+2.8*pow(h,15.))*(.42+map);
 float scatter=.14+.21*map+.18*fibre+.42*gloss;
 c=baseColor*scatter*fresnel+mix(baseColor,accent,.58)*(ink*glyph+.21*gloss);
 c+=accent*(.56*pow(fibre,8.)+.12*gloss+.05)*sat(2.*map);
 if(!wing) c*=panel==1.?.26:.62;
 c+=mix(ice,rose,gloss)*(.49*exp(-edge/14.)+.25*exp(-back/6.));
 c+=accent*(1.75*bell(edge/1.38)+.78*bell(back/1.2));
 c+=ice*pow(1.-u,5.)*1.1;
 alpha=.96;
 `,
      10 + j,
    );
    for (let i = 0; i < 3400; i++) {
      const v = random(),
        u = 1 - random() ** 3;
      const [x, y, z] = facet(u, v);
      const d = random() ** 6 * 222;
      point(
        x - d,
        y + d * (0.72 + (random() - 0.5) * 0.7),
        z + 2,
        1.1 + 4 * random() ** 6,
        random() ** 6 * 2.6,
        random() < 0.25 ? [1, 0.52, 0.23] : [0.53, 0.76, 1],
      );
    }
  }
  field(
    `
 vec2 d=p-${nose};
 float r=length(d);
 float a=atan(d.y,d.x);
 float flash=.34*pow(abs(cos(a*3.+.6)),48.)+.7*pow(abs(cos(a*2.-.3)),160.);
 c+=vec3(1.,.79,.53)*(flash*exp(-r/78.)+4.7*bell(r/8.)+.95*bell(r/36.));
 `,
    23,
  );
}
