// 2x supersampled HDR light stage. World units at z=0 coincide with the poster.
const W = 1080,
  H = 1440,
  SS = 2;
const { sin, cos, pow, sqrt, PI, abs, exp, max, min } = Math,
  TAU = PI * 2;
let seed = 12107 * page;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
// Keep fine type and subpixel nerve fibres at the native render resolution.
const fine = page === 1 || page === 7;
const outputScale = fine ? SS : 1;
renderer.setSize(W * outputScale, H * outputScale, false);
if (!renderer.extensions.has('EXT_color_buffer_float'))
  throw Error('Floating point WebGL2 render target required');
renderer.debug.onShaderError = (gl, p, v, f) => {
  throw Error(gl.getProgramInfoLog(p) + gl.getShaderInfoLog(v) + gl.getShaderInfoLog(f));
};
const camera = new THREE.PerspectiveCamera((2 * Math.atan(720 / 1400) * 180) / PI, W / H, 5, 9000);
camera.position.z = 1400;
const scene = new THREE.Scene();
const base = `
varying vec2 coord;
varying vec3 world;
const float tau=6.283185307;
const vec3 blue=vec3(.18,.41,1.),ice=vec3(.59,.81,1.),fire=vec3(1.,.44,.21);
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
float bell(float x){return exp(-x*x);}
float hash(vec2 p){
 vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float clouds(vec2 p){
 float v=0.;for(int i=0;i<6;i++){v+=exp2(-float(i)-1.)*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;}return v;
}
vec3 spectral(float u){return .51+.49*cos(u+vec3(0,-2.1,-4.2));}
float stroke(float d,float w){float aa=max(.001,fwidth(d)*.65);return 1.-smoothstep(w-aa,w+aa,abs(d));}
float box(vec2 p,vec2 size){vec2 q=abs(p)-size;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float line(vec2 p,vec2 a,vec2 b){vec2 ab=b-a;return length(p-a-ab*sat(dot(p-a,ab)/dot(ab,ab)));}
float bit(vec2 p,float h){
 p=(fract(p)-.5)*vec2(1.,1.2);
 float zero=abs(length(p*vec2(1.56,1.))-.36);
 float one=min(line(p,vec2(.032,-.35),vec2(.032,.35)),line(p,vec2(.032,-.35),vec2(-.095,-.24)));
 return stroke(mix(zero,one,step(.5,h)),.052);
}
// A square, four terminal cross, tiny register and checkerboard.
float tile(vec2 p,float h){
 vec2 q=abs(fract(p)-.5);
 float d=max(q.x,q.y);
 float r=h<.28?abs(q.x-q.y):h<.49?min(q.x,q.y):h<.76?abs(d-.29):h<.91?min(abs(d-.3),q.y):0.;
 return stroke(r,.068)*stroke(d,.365);
}
vec2 pixel(){return vec2(gl_FragCoord.x,2880.-gl_FragCoord.y)*.5;}
`;
const vert = `varying vec2 coord;varying vec3 world;
void main(){coord=uv;world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const flat = `varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const plane = new THREE.PlaneGeometry(2, 2);
function field(code, order = -10, uniforms = {}) {
  const mesh = new THREE.Mesh(
    plane,
    new THREE.ShaderMaterial({
      vertexShader: flat,
      uniforms,
      fragmentShader:
        Object.keys(uniforms)
          .map((name) => `uniform sampler2D ${name};`)
          .join('\n') +
        base +
        `void main(){vec2 p=pixel();float x=p.x,y=p.y;vec3 c=vec3(0.); ${code}
 gl_FragColor=vec4(c,1.);}`,
      depthTest: false,
      depthWrite: false,
      transparent: order > 0,
      blending: order > 0 ? THREE.AdditiveBlending : THREE.NoBlending,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  scene.add(mesh);
}
function sheet(nx, ny, fn, code, order = 0) {
  const geo = new THREE.PlaneGeometry(1, 1, nx, ny),
    pos = geo.attributes.position;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const [x, y, z] = fn(i / nx, j / ny);
      pos.setXYZ(j * (nx + 1) + i, x - 540, 720 - y, z);
      geo.attributes.uv.setXY(j * (nx + 1) + i, i / nx, j / ny);
    }
  const mesh = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader: vert,
      fragmentShader:
        base +
        `void main(){vec2 p=pixel();float u=coord.x,v=coord.y;
 vec3 normal=normalize(cross(dFdx(world),dFdy(world))),eye=normalize(cameraPosition-world);
 float rim=1.-abs(dot(normal,eye));vec3 c=vec3(0.);float alpha=1.;${code}
 gl_FragColor=vec4(c,alpha);}`,
      transparent: order > 0,
      depthWrite: order <= 0,
    }),
  );
  mesh.renderOrder = order;
  scene.add(mesh);
  return mesh;
}
const dots = [],
  colors = [],
  radii = [];
function point(x, y, z, r, light, color) {
  dots.push(x - 540, 720 - y, z);
  colors.push(...color.map((v) => v * light));
  radii.push(r);
}
function particles() {
  const geo = new THREE.BufferGeometry();
  for (const [key, arr, n] of [
    ['position', dots, 3],
    ['flux', colors, 3],
    ['radius', radii, 1],
  ])
    geo.setAttribute(key, new THREE.Float32BufferAttribute(arr, n));
  const mesh = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      vertexShader: `
 attribute vec3 flux;attribute float radius;varying vec3 energy;
 void main(){vec4 pos=modelViewMatrix*vec4(position,1.);energy=flux;gl_PointSize=max(1.,radius*2800./-pos.z);gl_Position=projectionMatrix*pos;}`,
      fragmentShader: `varying vec3 energy;void main(){vec2 p=gl_PointCoord*2.-1.;float a=max(0.,1.-dot(p,p));gl_FragColor=vec4(energy*a*a,1.);}`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const data = renderer.userData;
  if (data?.cloudStart) {
    const cloud = mesh.clone();
    cloud.geometry = geo.clone();
    geo.setDrawRange(0, data.cloudStart);
    cloud.geometry.setDrawRange(data.cloudStart, dots.length / 3 - data.cloudStart);
    cloud.geometry.translate(-data.pivot.x, -data.pivot.y, 0);
    cloud.position.copy(data.pivot);
    cloud.name = 'dendrites';
    cloud.renderOrder = 31;
    scene.add(cloud);
    data.rig = cloud;
  }
  mesh.renderOrder = 30;
  scene.add(mesh);
}
function stars(count = 6800) {
  for (let i = 0; i < count; i++) {
    let h = random() ** 9;
    point(
      random() * 1600 - 260,
      random() * 2000 - 280,
      -620,
      1.6 + 3 * h,
      (0.075 + h * 0.76) * (page === 1 || page === 9 ? 1 : 0.46),
      random() < 0.18 ? [1, 0.54, 0.3] : [0.38, 0.64, 1],
    );
  }
}
function renderTarget(w, h) {
  return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: true });
}
const repeatPasses = [];
function pass(target, code, tex) {
  const quad = new THREE.Mesh(
    plane,
    new THREE.ShaderMaterial({
      vertexShader: flat,
      uniforms: Object.fromEntries(tex.map((t, i) => ['tex' + i, { value: t.texture }])),
      fragmentShader:
        tex.map((_, i) => 'uniform sampler2D tex' + i + ';').join('\n') +
        base +
        `
 void main(){vec2 uv=coord;vec3 c=vec3(0.);${code} gl_FragColor=vec4(c,1.);}`,
    }),
  );
  quad.frustumCulled = false;
  const run = () => {
    renderer.setRenderTarget(target);
    renderer.render(quad, camera);
  };
  if (renderer.userData?.rig) repeatPasses.push(run);
  run();
}
function draw(study) {
  const compose =
    study ||
    [
      send,
      sunrise,
      book,
      braid,
      instrument,
      voiceprint,
      portrait,
      letter,
      arrival,
      motor,
      asciiPlane,
      orbit,
      prism,
      checklist,
      dialogue,
      twins,
    ][page - 1];
  compose();
  particles();
  const main = renderTarget(W * SS, H * SS);
  renderer.setRenderTarget(main);
  renderer.render(scene, camera);
  // Mip pyramid for wide veiling glare, separate from the sharp downsample.
  const levels = [main];
  for (let i = 1; i <= 8; i++) {
    const src = levels.at(-1),
      rt = renderTarget(Math.ceil(src.width / 2), Math.ceil(src.height / 2));
    pass(
      rt,
      `vec2 px=1./vec2(textureSize(tex0,0));
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 vec3 v=texture2D(tex0,uv+vec2(i,j)*px*1.3).rgb;
 c+=v*float((2-abs(i))*(2-abs(j)))/16.;}
 ${i === 1 ? 'c*=smoothstep(.055,.38,max(c.r,max(c.g,c.b)));' : ''}`,
      [src],
    );
    levels.push(rt);
  }
  pass(
    null,
    `
 vec2 d=uv-.5,delta=d*vec2(.0017,.0013)*${page === 7 ? '0.' : page === 1 ? '.32' : '1.'};
 c=texture2D(tex0,uv).rgb;
 c.r=mix(c.r,texture2D(tex0,uv+delta).r,.5);
 c.b=mix(c.b,texture2D(tex0,uv-delta).b,.5);
 ${[0.12, 0.18, 0.22, 0.25, 0.28, 0.31, 0.31, 0.24].map((a, i) => 'c+=' + (page === 7 ? a * 0.52 : a) + '*texture2D(tex' + (i + 1) + ',uv).rgb;').join('')}
 ${page === 1 ? '' : 'c*=1.-.68*dot(d,d);'}
 float y=1440.*(1.-uv.y);
 ${page === 1 ? '' : page === 9 ? 'c*=1.-smoothstep(1175.,1350.,y)*.94;' : 'c*=1.-smoothstep(1270.,1380.,y)*.94;'}
 c=vec3(.009,.016,.038)+1.-exp(-c);
 c+=${fine ? '.002' : '.024'}*(hash(gl_FragCoord.xy)+hash(gl_FragCoord.yx+3.)-1.);
 `,
    levels,
  );
  const rig = renderer.userData?.rig;
  if (rig) {
    const yaw = rig.rotation.y;
    renderer.setYaw = (angle) => {
      rig.rotation.y = yaw + angle;
      renderer.setRenderTarget(main);
      renderer.render(scene, camera);
      repeatPasses.forEach((run) => run());
    };
  }
}
