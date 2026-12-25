// Metres, Y up. Both cameras share the same lens. The second pass looks up
// from beneath sea level, so reflections touch the furniture at y = 0.
function shore() {
  const T = THREE,
    room = new T.Scene(),
    cam = new T.PerspectiveCamera(43, W / H, 0.05, 60);
  cam.position.set(2.6, 2.12, 5.2);
  cam.lookAt(0, 1.15, 0);
  cam.updateMatrixWorld();
  const modern = variant === 'loft';
  const materials = new Map();
  function mat(color, roughness = 0.55, metalness = 0) {
    const key = [color, roughness, metalness].join();
    if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({ color, roughness, metalness }));
    return materials.get(key);
  }
  function group(parent, x, y, z, angle = 0) {
    const o = new T.Group();
    parent.add(o);
    o.position.set(x, y, z);
    o.rotation.y = angle;
    return o;
  }
  function add(parent, geo, m, x, y, z) {
    const obj = new T.Mesh(geo, typeof m === 'string' ? mat(m) : m);
    obj.position.set(x, y, z);
    obj.castShadow = obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  // A rounded cuboid with tessellation confined to its bevels.
  function block(parent, m, x, y, z, w, h, d, r = 0) {
    const box = new T.BoxGeometry(w, h, d, r ? 5 : 1, r ? 5 : 1, r ? 5 : 1);
    if (r) {
      const { position, normal } = box.attributes;
      const v = new T.Vector3(),
        core = new T.Vector3(),
        half = new T.Vector3(w, h, d).multiplyScalar(0.5);
      r = min(r, w / 2, h / 2, d / 2);
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i);
        for (const axis of ['x', 'y', 'z']) {
          core[axis] = Math.sign(v[axis]) * (half[axis] - r);
          v[axis] = Math.sign(v[axis]) * max(0, abs(v[axis]) / half[axis] - 0.201);
        }
        v.normalize();
        normal.setXYZ(i, v.x, v.y, v.z);
        v.multiplyScalar(r).add(core);
        position.setXYZ(i, v.x, v.y, v.z);
      }
    }
    return add(parent, box, m, x, y, z);
  }
  const cream = mat('#efe4cd', 0.92),
    shadow = '#272629';
  const wood = mat('#c78b54', 0.76);
  wood.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 localPos;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalPos=position;');
    s.fragmentShader =
      'varying vec3 localPos;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
   float grain=(localPos.y+localPos.z)*510.+sin(localPos.x*14.+localPos.z*71.)*1.6;
   diffuseColor.rgb*=.94+.065*sin(grain)+.07*sin(grain*3.32)+.05*sin(grain*.22);`,
      );
  };
  // Thin worktop with a shallow apron. The legs continue 19 cm below the water.
  const desk = group(room, 0, -0.19, 0, 0.19);
  const submerged = group(room, 0, 0, 0, desk.rotation.y);
  const feet = [];
  block(desk, wood, 0, 0.76, 0, 1.47, 0.04, 0.74, 0.006);
  for (const side of [-1, 1]) {
    block(desk, wood, 0, 0.692, side * 0.288, 1.25, 0.059, 0.032, 0.003);
    block(desk, wood, side * 0.632, 0.692, 0, 0.033, 0.059, 0.579, 0.003);
    for (const end of [-1, 1]) {
      const x = side * 0.632,
        z = end * 0.288;
      const width = 0.046;
      block(desk, wood, x, 0.465, z, width, 0.55, width, 0.003);
      block(submerged, wood, x, -0.095, z, width, 0.19, width, 0.003);
      const hit = new T.Vector3(x, 0, z).applyEuler(desk.rotation).project(cam);
      feet.push(
        'vec2(' + (((hit.x + 1) * W) / 2).toFixed(3) + ',' + (((1 - hit.y) * H) / 2).toFixed(3) + ')',
      );
    }
  }
  // Screen and keyboard inherit only the tabletop yaw.
  const mac = group(desk, 0, 0.78, -0.105);
  const w = modern ? 0.583 : 0.432,
    h = modern ? 0.335 : 0.345,
    cy = modern ? 0.282 : 0.292;
  if (modern) {
    block(mac, cream, 0, 0.012, 0, 0.26, 0.023, 0.194, 0.012);
    block(mac, cream, 0, 0.143, -0.066, 0.102, 0.27, 0.022, 0.01);
  } else {
    block(mac, cream, 0, 0.049, 0, 0.419, 0.098, 0.374, 0.011);
    block(mac, shadow, 0.071, 0.064, 0.188, 0.199, 0.011, 0.005);
    block(mac, shadow, -0.157, 0.05, 0.189, 0.044, 0.026, 0.004);
    block(mac, shadow, 0, 0.105, 0, 0.376, 0.019, 0.31);
    block(mac, cream, 0, cy, -0.038, 0.39, 0.316, 0.3, 0.04);
    for (let i = 0; i < 18; i++)
      for (const s of [-1, 1])
        block(mac, shadow, s * 0.195, cy + 0.015, -0.128 + i * 0.011, 0.002, 0.115, 0.004);
  }
  const monitor = group(mac, 0, cy, modern ? 0 : 0.141);

  block(monitor, cream, 0, 0, 0, w, h, modern ? 0.034 : 0.125, 0.016);
  const front = modern ? 0.018 : 0.063;
  block(monitor, shadow, 0, 0.007, front, w - 0.035, h - 0.049, 0.012, 0.006);
  // Project the actual glass centre for the cover-to-calendar camera move.
  const anchor = monitor.localToWorld(new T.Vector3(0, 0.007, front + 0.0065)).project(cam);
  renderer.domElement.dataset.screen = [(anchor.x + 1) / 2, (1 - anchor.y) / 2].join(',');
  // Low-contrast phosphor behind a curved, smoked glass face.
  const screen = new T.ShaderMaterial({
    vertexShader: vert,
    fragmentShader:
      base +
      `
    void main(){
      vec2 a=coord*2.-1.;
      float edge=box(a,vec2(.89,.86))-.105;
      vec3 c=vec3(.013,.033,.035)+vec3(.028,.049,.044)*bell(length(a)*.88);
      c+=vec3(.035,.045,.049)*smoothstep(.1,1.55,a.y-.4*a.x);
      vec2 t=vec2(a.x+.75,.59-a.y);
      float caret=min(line(t,vec2(0.,0.),vec2(.09,.073)),line(t,vec2(.09,.073),vec2(0.,.146)));
      c+=vec3(.41,.76,.52)*(stroke(caret,.014)+stroke(line(t,vec2(.14,.15),vec2(.26,.15)),.015));
      c*=1.-.1*cos(coord.y*359.);
      gl_FragColor=vec4(mix(c,vec3(.012),smoothstep(-.12,.01,edge)),1.);
    }`,
  });
  add(monitor, new T.PlaneGeometry(w - 0.058, h - 0.071), screen, 0, 0.007, front + 0.0065);
  block(
    monitor,
    new T.MeshBasicMaterial({ color: '#42ffbc' }),
    0.15,
    -0.145,
    front + 0.002,
    0.011,
    0.004,
    0.004,
  );
  const keys = group(desk, 0, 0.78, 0.233);
  block(keys, cream, 0, 0.013, 0, 0.435, 0.026, 0.141, 0.008);
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < 15; k++) {
      if (j === 4 && k > 3 && k < 10) continue;
      block(
        keys,
        j === 0 && k === 0 ? '#dc7549' : j === 0 || k > 12 ? '#a49c8f' : cream,
        (k === 3 && j === 4 ? -1 : k - 7) * 0.027,
        0.031,
        -0.052 + j * 0.026,
        j === 4 && k === 3 ? 0.184 : 0.024,
        0.013,
        0.022,
        0.002,
      );
    }
  let triangles = 0;
  room.traverse((obj) => {
    if (obj.isMesh) triangles += (obj.geometry.index?.count ?? obj.geometry.attributes.position.count) / 3;
  });
  renderer.domElement.dataset.geometry = String(triangles);
  const sun = new T.DirectionalLight(0xffedcb, 3.75);
  sun.position.set(4, 5, -2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.1, far: 12 });
  sun.shadow.bias = -0.00011;
  sun.shadow.normalBias = 0.002;
  sun.shadow.radius = 4;
  room.add(sun, new T.HemisphereLight(0xfff4ef, 0x879abb, 1.39));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setClearColor(0, 0);
  const below = renderTarget(W * SS, H * SS);
  desk.visible = false;
  renderer.setRenderTarget(below);
  renderer.render(room, cam);
  desk.visible = true;
  submerged.visible = false;
  const mirror = renderTarget(W * SS, H * SS);
  const reflected = cam.clone();
  reflected.position.y *= -1;
  reflected.lookAt(0, -1.15, 0);
  renderer.setRenderTarget(mirror);
  renderer.render(room, reflected);
  const floor = add(
    room,
    new T.PlaneGeometry(20, 20),
    new T.ShadowMaterial({ color: 0x183646, opacity: 0.55 }),
    0,
    -0.19,
    0,
  );
  floor.rotation.x = -PI / 2;
  floor.castShadow = false;
  const beauty = renderTarget(W * SS, H * SS);
  beauty.samples = 4;
  renderer.setRenderTarget(beauty);
  renderer.render(room, cam);
  const horizon =
    (0.5 - (((2.12 - 1.15) / Math.hypot(2.6, 5.2)) * cam.projectionMatrix.elements[5]) / 2) * 1440;
  water(beauty, mirror, horizon, below, feet);
}
function loft() {
  shore();
}
function water(beauty, mirror, horizon, below, feet) {
  pass(
    null,
    `
 vec2 p=pixel();
 float h=${horizon.toFixed(4)};
 float d=p.y-h;
 float x=p.x/1080.;
 float grain=hash(p)-.5;
 vec3 sky=mix(vec3(.18,.50,.74),vec3(.93,.88,.83),pow(sat(p.y/h),1.45));
 vec2 st=vec2(p.x/214.,p.y/114.);
 float n=clouds(st+clouds(st*1.9)*.84);
 float bank=smoothstep(.44,.69,n+.093*sin(7.1*x+.9)-.027)*smoothstep(.27,.79,p.y/h);
 sky=mix(sky,mix(vec3(.78,.78,.88),vec3(1.,.985,.93),sat(n*2.-.6)),bank);
 sky+=vec3(.11,.064,.026)*x;
 c=sky;
 if(d>0.){
   float z=d/(1440.-h);
   vec2 q=vec2((p.x-540.)/d*3.7,17./z);
   float w=clouds(q+clouds(q*1.5))-.5;
   float w2=clouds(q*vec2(4.3,6.1)+w*2.5)-.5;
   float slope=w*.56+w2*.45;
   vec3 aqua=mix(vec3(.55,.75,.80),vec3(.27,.61,.65),smoothstep(.03,.76,z));
   aqua=mix(aqua,vec3(1.,.85,.73),smoothstep(.46,1.37,z+.14*x));
   c=mix(vec3(.79,.85,.88),aqua,smoothstep(0.,.28,z));
   c+=slope*vec3(.62,.42,.35)*smoothstep(0.,.21,z);
   c+=vec3(.17,.12,.10)*x*x;
   vec2 cell=q*2.5+vec2(w,w2)*.61;
   float a=noise(cell+noise(cell*2.));
   float b=noise(cell*1.73+9.+a);
   float caustic=bell((a-.5+.23*b)*29.)+.45*bell((b-.5+.15*a)*34.);
   c+=vec3(.27,.21,.15)*caustic*smoothstep(.13,.91,z);
   float glint=smoothstep(.16,.31,slope+.09*noise(q*8.))*smoothstep(0.,.19,z);
   c+=vec3(.8,.69,.59)*glint*(.35+bell((x-.78)/.23));
   vec2 offset=vec2(.046*w2,.146*slope)*z;
   vec4 reflection=texture2D(tex1,vec2(uv.x,1.-uv.y)+offset);
   c=mix(c,pow(max(vec3(0.),reflection.rgb),vec3(.4545)),reflection.a*(.64-.36*z));
   c+=.21*glint;
   vec2 id=floor(p/60.);
   vec2 spark=mod(p,60.)-12.-36.*vec2(hash(id),hash(id.yx+3.));
   if(hash(id+31.)>.954)c+=smoothstep(.1,.64,z)*(.4*bell(length(spark)/5.)+bell(spark.x/.86)*bell(spark.y/10.)+bell(spark.y/.86)*bell(spark.x/8.));
 }
 // Surface ripples are anchored to the four projected leg intersections.
 vec2 feet[4]=vec2[4](${feet.join(',')});
 vec2 local=vec2(900.);
 float rings=0.;
 for(int i=0;i<4;i++){
   vec2 delta=p-feet[i];
   vec2 plane=delta*vec2(1.,2.86);
   if(length(plane)<length(local*vec2(1.,2.86)))local=delta;
   float radius=length(plane)*(.91+.18*hash(feet[i]))+5.2*(noise(p/vec2(15.,6.))-.5);
   float flicker=.065+.86*noise(p/vec2(21.,3.));
   rings+=flicker*(.79*bell((radius-14.)/1.8)+.53*bell((radius-27.)/1.45)+.29*bell((radius-46.)/1.16)+.15*bell((radius-72.)/1.25));
 }
 float wave=noise(p/vec2(10.,3.))-.5;
 float level=local.y-3.7*wave;
 vec2 bent=vec2((wave*19.+4.*sin(p.y*.58))*smoothstep(0.,23.,level),-.32*local.y+wave*6.);
 vec4 leg=texture2D(tex2,uv-bent/vec2(1080.,-1440.));
 vec3 under=mix(vec3(.05,.21,.19),c,.12+.74*smoothstep(0.,52.,level));
 c=mix(c,under,leg.a*smoothstep(-2.,2.,level));
 c+=rings*vec3(.84,.99,1.);
 vec4 item=texture2D(tex0,uv);
 // Disturb the shadow on the seabed, keeping the objects above it sharp.
 if(d>0. && item.a<.7){
   vec2 st=p/vec2(22.,5.);
   vec2 shift=vec2(noise(st),noise(st+17.))-.5;
   vec4 shade=vec4(0.);
   for(int i=0;i<12;i++){
     float angle=float(i)*2.4;
     vec2 tap=vec2(cos(angle),sin(angle))*sqrt(float(i))*.00094;
     vec4 sampleColor=texture2D(tex0,uv+tap+shift*.005);
     shade+=sampleColor.a<.7?sampleColor:item;
   }
   item=shade/12.;
 }

 vec3 lit=pow(max(vec3(0.),item.rgb/max(.001,item.a)),vec3(.4545));
 float nearLeg=1.-smoothstep(8.,14.,abs(local.x));
 float waterline=level+1.28*sin(p.x*.28)+1.5;
 if(item.a>.7 && nearLeg>0.){
   lit*=1.-.48*exp(-abs(waterline)/7.);
   item.a*=1.-nearLeg*smoothstep(-2.,0.,waterline);
 }
 c=mix(c,lit,item.a);
 c+=nearLeg*bell(waterline/1.1)*vec3(.38,.52,.5);
 c=mix(c,vec3(.84,.82,.78),.035);
 c+=.032*grain;
 `,
    [beauty, mirror, below],
  );
}
