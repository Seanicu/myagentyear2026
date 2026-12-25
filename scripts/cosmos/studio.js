// 2x supersampled HDR light stage. World units at z=0 coincide with the poster.
// Open the camera above the original garden without rescaling the field of view.
const skyTop = page === 1 && variant === 'bloomFluxDawn' ? 240 : 0;
const W = 1080,
  H = 1440 + skyTop,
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
if (skyTop) camera.setViewOffset(W, 1440, 0, -skyTop, W, H);
camera.position.z = 1400;
const scene = new THREE.Scene();
const timeUniform = { value: 0 };
const ageUniform = { value: -1 };
const pixelScaleUniform = { value: 0.5 };
const targetHeightUniform = { value: H * SS };
const pointScaleUniform = { value: 2800 };
const base = `
uniform float uTime;
uniform float uPixelScale;
uniform float uTargetHeight;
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
vec2 pixel(){return vec2(gl_FragCoord.x,uTargetHeight-gl_FragCoord.y)*uPixelScale;}
`;
const vert = `varying vec2 coord;varying vec3 world;
void main(){coord=uv;world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const flat = `varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const plane = new THREE.PlaneGeometry(2, 2);
function field(code, order = -10, uniforms = {}) {
  const allUniforms = {
    uTime: timeUniform,
    uPixelScale: pixelScaleUniform,
    uTargetHeight: targetHeightUniform,
    ...uniforms,
  };
  const mesh = new THREE.Mesh(
    plane,
    new THREE.ShaderMaterial({
      vertexShader: flat,
      uniforms: allUniforms,
      fragmentShader:
        Object.keys(uniforms)
          .map((name) => `uniform sampler2D ${name};`)
          .join('\n') +
        base +
        `void main(){vec2 p=pixel()-vec2(0.,${skyTop}.);float x=p.x,y=p.y;vec3 c=vec3(0.); ${code}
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
      uniforms: {
        uTime: timeUniform,
        uPixelScale: pixelScaleUniform,
        uTargetHeight: targetHeightUniform,
      },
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
  radii = [],
  metas = [];
function point(x, y, z, r, light, color, m0 = 0, m1 = 0, m2 = 0, m3 = 0) {
  dots.push(x - 540, 720 - y, z);
  colors.push(...color.map((v) => v * light));
  radii.push(r);
  metas.push(m0, m1, m2, m3);
}
function particles() {
  const geo = new THREE.BufferGeometry();
  const data = renderer.userData || {};
  const count = dots.length / 3;
  const dyn = new Float32Array(count);
  if (data.animStart != null) {
    for (let i = data.animStart; i < count; i++) dyn[i] = 1;
  }
  for (const [key, arr, n] of [
    ['position', dots, 3],
    ['flux', colors, 3],
    ['radius', radii, 1],
    ['aMeta', metas, 4],
  ])
    geo.setAttribute(key, new THREE.Float32BufferAttribute(arr, n));
  geo.setAttribute('dynamic', new THREE.BufferAttribute(dyn, 1));
  let moveHook = '';
  if (data.liveAnim === 'braid') {
    // Independently wave each of the 228 strands via its own (u, v) phase!
    moveHook = `
      if(dynamic > 0.5 && uTime > 0.0){
        float u = aMeta.x, v = aMeta.y;
        float baseY = sin(u * 8. + v * 0.9) * (26. + 51. * u)
                    + 26. * sin(u * 12. - v * 1.04)
                    + 14. * cos(u * 14. - v * 2.);
        float liveY = sin(u * 8. + v * 0.9 - uTime * 0.58) * (26. + 51. * u)
                    + 26. * sin(u * 12. - v * 1.04 + uTime * 0.82)
                    + 14. * cos(u * 14. - v * 2. - uTime * 1.08);
        p3.y -= (liveY - baseY);
      }`;
  } else if (data.liveAnim === 'motor') {
    // Continuous unbroken particle beam from chip core -> 6 outer nodes (zero periodic clumps!).
    moveHook = `
      if(dynamic > 0.5 && uAge >= 0.0){
        float t0 = aMeta.x, side = aMeta.y, lane = aMeta.z, ph = aMeta.w;
        float endX = abs(lane) > 0.5 ? 320. : 394.;
        float h = lane * 143.;
        vec2 nc = vec2(side * endX, 720. - (607. + h));
        if(t0 >= 0.0){
          float spd = 0.22 + 0.08 * fract(sin(ph * 17.3 + t0 * 91.7) * 43758.5);
          float flow = uAge * spd - t0;
          if(flow <= 0.0){
            eMul = 0.0;
          } else {
            float t1 = fract(flow);
            float s0 = t0 * t0 * (3. - 2. * t0);
            float s1 = t1 * t1 * (3. - 2. * t1);
            float x0 = 106. + (endX - 106.) * t0;
            float x1 = 106. + (endX - 106.) * t1;
            float y0 = h * (0.47 + 0.53 * s0) + (18. + 9. * sin(3.14159 * t0)) * sin(6. * t0 + ph);
            float y1 = h * (0.47 + 0.53 * s1) + (18. + 9. * sin(3.14159 * t1)) * sin(6. * t1 + ph);
            p3.x += side * (x1 - x0);
            p3.y -= (y1 - y0);
            float keepChip = smoothstep(91., 98., abs(p3.x));
            float keepNode = smoothstep(37., 43., length(p3.xy - nc));
            eMul *= smoothstep(0.0, 0.04, t1) * (1. - smoothstep(0.94, 1.0, t1)) * keepChip * keepNode;
          }
        } else {
          vec2 d0 = p3.xy - nc;
          float rot = side * uAge * 0.18;
          float cs = cos(rot), sn = sin(rot);
          p3.xy = nc + mat2(cs, -sn, sn, cs) * d0;
          eMul *= smoothstep(0.55, 1.45, uAge);
        }
      }`;
  } else if (data.liveAnim === 'swarm') {
    moveHook = `
      if(dynamic > 0.5 && uAge >= 0.0){
        float t0 = aMeta.x, side = aMeta.y, lane = aMeta.z, ph = aMeta.w;
        float endX = abs(lane) > 0.5 ? 329. : 408.;
        float h = lane * 141.;
        vec2 nc = vec2(side * endX, 720. - (607. + h));
        if(t0 >= 0.0){
          float spd = 0.2 + 0.07 * fract(sin(ph * 17.3 + t0 * 91.7) * 43758.5);
          float flow = uAge * spd - t0;
          if(flow <= 0.0){
            eMul = 0.0;
          } else {
            float t1 = fract(flow);
            float f0 = sin(3.14159 * t0), f1 = sin(3.14159 * t1);
            float x0 = 36. + t0 * (endX - 36.) + f0 * 13. * sin(ph + t0 * 6.);
            float x1 = 36. + t1 * (endX - 36.) + f1 * 13. * sin(ph + t1 * 6.);
            float s0 = t0 * t0 * (3. - 2. * t0), s1 = t1 * t1 * (3. - 2. * t1);
            float y0 = h * (0.25 + 0.75 * s0) + f0 * 39. * sin(t0 * 6. + ph);
            float y1 = h * (0.25 + 0.75 * s1) + f1 * 39. * sin(t1 * 6. + ph);
            p3.x += side * (x1 - x0);
            p3.y -= (y1 - y0);
            eMul *= smoothstep(0.0, 0.04, t1) * (1. - smoothstep(0.94, 1.0, t1));
          }
        } else {
          vec2 d0 = p3.xy - nc;
          float rot = side * uAge * 0.18;
          float cs = cos(rot), sn = sin(rot);
          p3.xy = nc + mat2(cs, -sn, sn, cs) * d0;
          eMul *= smoothstep(0.55, 1.45, uAge);
        }
      }`;
  } else if (data.liveAnim === 'orbit') {
    // Slow, majestic astronomical motion for the sun corona and orbital dust.
    moveHook = `
      if(dynamic > 0.5 && uTime > 0.0){
        vec2 c0 = vec2(0., -6.);
        vec2 d0 = p3.xy - c0;
        float r0 = length(d0);
        if(r0 < 78.){
          float a0 = atan(d0.y, d0.x);
          float flare = 1. + 0.075 * sin(uTime * 1.05 + a0 * 5. + r0 * 0.08) * smoothstep(14., 65., r0);
          float rot = uTime * 0.085;
          float cs = cos(rot), sn = sin(rot);
          p3.xy = c0 + mat2(cs, -sn, sn, cs) * (d0 * flare);
        } else {
          float rot = -uTime * 0.042 * (190. / max(r0, 95.));
          float cs = cos(rot), sn = sin(rot);
          p3.xy = c0 + mat2(cs, -sn, sn, cs) * d0;
        }
      }`;
  } else if (data.liveAnim === 'galaxy') {
    moveHook = `
      if(dynamic > 0.5 && uTime > 0.0){
        vec2 gc = vec2(293., 454.);
        vec2 d0 = p3.xy - gc;
        float lx = 0.85 * d0.x + 0.527 * d0.y;
        float ly = (0.527 * d0.x - 0.85 * d0.y) / 0.536;
        // Rigid-body rotation preserves the 5 open spiral arms at any playback timestamp.
        float rot = uTime * 0.24;
        float cs = cos(rot), sn = sin(rot);
        float rx = lx * cs - ly * sn;
        float ry = (lx * sn + ly * cs) * 0.536;
        p3.xy = gc + vec2(0.85 * rx + 0.527 * ry, 0.527 * rx - 0.85 * ry);
      }`;
  } else if (data.liveAnim === 'relay') {
    // All 120,000+ native comet photons counter-rotate smoothly along both elliptical loops!
    moveHook = `
      if(dynamic > 0.5 && uTime > 0.0){
        float a0 = aMeta.x, h = aMeta.y, side = aMeta.z;
        float a1 = a0 + side * uTime * 0.22;
        float x0 = (258. + h) * cos(a0), y0 = (146. + h * 0.69) * sin(a0);
        float x1 = (258. + h) * cos(a1), y1 = (146. + h * 0.69) * sin(a1);
        float u0 = side * (201. - x0), v0 = side * (96. - y0 + 0.097 * x0);
        float u1 = side * (201. - x1), v1 = side * (96. - y1 + 0.097 * x1);
        p3.x += (u1 - u0);
        p3.y -= (v1 - v0);
      }`;
  } else if (data.liveAnim === 'polarity') {
    // Continuous unbroken twin streams (exact (1 - t^3) fade computed live in shader).
    moveHook = `
      if(dynamic > 0.5){
        float t0 = aMeta.x, fc = aMeta.y, side = aMeta.z, jit = aMeta.w;
        if(uAge < 0.0){
          eMul *= (1. - pow(t0, 3.));
        } else {
          float flow = uAge * 0.24 - t0;
          if(flow <= 0.0){
            eMul = 0.0;
          } else {
            float t1 = fract(flow);
            float sp0 = fc * (26. + 53. * sin(t0 * 3.14159265)) + jit;
            float sp1 = fc * (26. + 53. * sin(t1 * 3.14159265)) + jit;
            bool in0 = t0 < 0.42;
            float u0 = in0 ? t0 / 0.42 : (t0 - 0.42) / 0.58;
            float a0 = in0 ? (u0 - 1.) * 3.14159265 : u0 * 3.14159265;
            float r0 = in0 ? 78. + u0 * sp0 : 156. + sp0;
            float x0 = (in0 ? 78. : 0.) + r0 * cos(a0), y0 = r0 * sin(a0);
            bool in1 = t1 < 0.42;
            float u1 = in1 ? t1 / 0.42 : (t1 - 0.42) / 0.58;
            float a1 = in1 ? (u1 - 1.) * 3.14159265 : u1 * 3.14159265;
            float r1 = in1 ? 78. + u1 * sp1 : 156. + sp1;
            float x1 = (in1 ? 78. : 0.) + r1 * cos(a1), y1 = r1 * sin(a1);
            float px0 = side * (x0 * 0.82 + y0 * 0.57), py0 = side * (y0 * 0.82 - x0 * 0.57);
            float px1 = side * (x1 * 0.82 + y1 * 0.57), py1 = side * (y1 * 0.82 - x1 * 0.57);
            p3.x += (px1 - px0);
            p3.y -= (py1 - py0);
            eMul *= smoothstep(0.0, 0.05, t1) * (1. - pow(t1, 3.));
          }
        }
      }`;
  } else if (data.liveAnim === 'likeness') {
    // Slow, continuous, unbroken stardust peel from the silhouette (exact (1 - t) fade computed live in shader).
    moveHook = `
      if(dynamic > 0.5){
        float s0 = aMeta.x, param = aMeta.y, kind = aMeta.z, rk = aMeta.w;
        if(uAge < 0.0){
          if(kind > 0.5) eMul *= (1. - pow(s0, 1.67));
        } else if(kind > 0.5){
          float spd = 0.16 + 0.04 * fract(sin(param * 12.9 + rk * 78.2) * 43758.5);
          float flow = uAge * spd - s0;
          if(flow <= 0.0){
            eMul = 0.0;
          } else {
            float s1 = fract(flow);
            float t0 = pow(s0, 1.67), t1 = pow(s1, 1.67);
            float d0 = rk * (30. + 210. * t0), d1 = rk * (30. + 210. * t1);
            float dx0 = t0 * 580. + d0 * 0.34, dx1 = t1 * 580. + d1 * 0.34;
            float dy0 = sin(t0 * 3.4) * sin(param * 0.018 + 4. * t0) * 43. - t0 * t0 * 150. + d0;
            float dy1 = sin(t1 * 3.4) * sin(param * 0.018 + 4. * t1) * 43. - t1 * t1 * 150. + d1;
            p3.x += (dx1 - dx0);
            p3.y -= (dy1 - dy0);
            eMul *= smoothstep(0.0, 0.03, s1) * (1. - t1);
          }
        } else {
          float t0 = s0;
          float reveal = smoothstep(0.0, 0.14, uAge * 0.42 - t0);
          float dy0 = sin(3.14159 * t0) * sin(5. * param + 3. * t0) * 64.;
          float dy1 = sin(3.14159 * t0) * sin(5. * param + 3. * t0 - uAge * 1.15) * 64.;
          p3.y -= (dy1 - dy0);
          eMul *= reveal;
        }
      }`;
  } else if (data.liveAnim === 'letter') {
    // Continuous unbroken jade dust rising from the envelope mouth (exact (1 - h)^1.3 fade computed live in shader).
    moveHook = `
      if(dynamic > 0.5){
        float u0 = aMeta.x, s = aMeta.y, rise = aMeta.z;
        if(uAge < 0.0){
          eMul *= pow(1. - pow(u0, 1.65), 1.3);
        } else {
          float flow = uAge * 0.22 - u0;
          if(flow <= 0.0){
            eMul = 0.0;
          } else {
            float u1 = fract(flow);
            float h0 = pow(u0, 1.65), h1 = pow(u1, 1.65);
            float x0 = s * (171. + h0 * 331.) + sin(h0 * 4. + s) * 21.;
            float x1 = s * (171. + h1 * 331.) + sin(h1 * 4. + s) * 21.;
            float y0 = -h0 * rise - 0.105 * x0;
            float y1 = -h1 * rise - 0.105 * x1;
            p3.x += (x1 - x0);
            p3.y -= (y1 - y0);
            eMul *= smoothstep(0.0, 0.05, u1) * pow(1. - h1, 1.3);
          }
        }
      }`;
  }
  const mesh = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { uTime: timeUniform, uAge: ageUniform, uPointScale: pointScaleUniform },
      vertexShader: `
 uniform float uTime;uniform float uAge;uniform float uPointScale;
 attribute vec3 flux;attribute float radius;attribute float dynamic;attribute vec4 aMeta;varying vec3 energy;
 void main(){vec3 p3=position;float eMul=1.;${moveHook}vec4 pos=modelViewMatrix*vec4(p3,1.);energy=flux*eMul;gl_PointSize=max(1.,radius*uPointScale/-pos.z);gl_Position=projectionMatrix*pos;}`,
      fragmentShader: `varying vec3 energy;void main(){vec2 p=gl_PointCoord*2.-1.;float a=max(0.,1.-dot(p,p));gl_FragColor=vec4(energy*a*a,1.);}`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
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
  if (renderer.userData?.liveAnim) {
    let fastTargets = null;
    let fastRunners = null;
    function ensureFast() {
      if (fastRunners) return;
      const fm = renderTarget(W, H);
      fastTargets = [fm];
      fastRunners = [];
      for (let i = 1; i <= 5; i++) {
        const src = fastTargets.at(-1),
          rt = renderTarget(Math.ceil(src.width / 2), Math.ceil(src.height / 2));
        const q = new THREE.Mesh(
          plane,
          new THREE.ShaderMaterial({
            vertexShader: flat,
            uniforms: { tex0: { value: src.texture }, uTime: timeUniform, uPixelScale: pixelScaleUniform, uTargetHeight: targetHeightUniform },
            fragmentShader:
              'uniform sampler2D tex0;\n' +
              base +
              `void main(){vec2 uv=coord;vec3 c=vec3(0.);vec2 px=1./vec2(textureSize(tex0,0));
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 vec3 v=texture2D(tex0,uv+vec2(i,j)*px*1.45).rgb;
 c+=v*float((2-abs(i))*(2-abs(j)))/16.;}
 ${i === 1 ? 'c*=smoothstep(.055,.38,max(c.r,max(c.g,c.b)));' : ''} gl_FragColor=vec4(c,1.);}`,
          }),
        );
        q.frustumCulled = false;
        fastRunners.push(() => {
          renderer.setRenderTarget(rt);
          renderer.render(q, camera);
        });
        fastTargets.push(rt);
      }
      const comp = new THREE.Mesh(
        plane,
        new THREE.ShaderMaterial({
          vertexShader: flat,
          uniforms: {
            ...Object.fromEntries(fastTargets.map((t, i) => ['tex' + i, { value: t.texture }])),
            uTime: timeUniform,
            uPixelScale: pixelScaleUniform,
            uTargetHeight: targetHeightUniform,
          },
          fragmentShader:
            fastTargets.map((_, i) => 'uniform sampler2D tex' + i + ';').join('\n') +
            base +
            `void main(){vec2 uv=coord;vec3 c=texture2D(tex0,uv).rgb;
 vec2 d=uv-.5,delta=d*vec2(.0017,.0013)*${page === 7 ? '0.' : page === 1 ? '.32' : '1.'};
 c.r=mix(c.r,texture2D(tex0,uv+delta).r,.5);
 c.b=mix(c.b,texture2D(tex0,uv-delta).b,.5);
 ${[0.16, 0.24, 0.3, 0.36, 0.38].map((a, i) => 'c+=' + (page === 7 ? a * 0.52 : a) + '*texture2D(tex' + (i + 1) + ',uv).rgb;').join('')}
 ${page === 1 ? '' : 'c*=1.-.68*dot(d,d);'}
 float y=1440.*(1.-uv.y);
 ${page === 1 ? '' : page === 9 ? 'c*=1.-smoothstep(1175.,1350.,y)*.94;' : 'c*=1.-smoothstep(1270.,1380.,y)*.94;'}
 c=vec3(.009,.016,.038)+1.-exp(-c);
 c+=${fine ? '.002' : '.024'}*(hash(gl_FragCoord.xy)+hash(gl_FragCoord.yx+3.)-1.);
 gl_FragColor=vec4(c,1.);}`,
        }),
      );
      comp.frustumCulled = false;
      fastRunners.push(() => {
        renderer.setRenderTarget(null);
        renderer.render(comp, camera);
      });
    }
    const origDispose = renderer.dispose.bind(renderer);
    renderer.dispose = () => {
      if (fastTargets) fastTargets.forEach((rt) => rt.dispose());
      levels.forEach((rt) => rt.dispose());
      origDispose();
    };
    renderer.setTime = (sec, age = sec) => {
      ensureFast();
      timeUniform.value = sec;
      ageUniform.value = age;
      pixelScaleUniform.value = 1;
      targetHeightUniform.value = H;
      pointScaleUniform.value = 1400;
      renderer.setRenderTarget(fastTargets[0]);
      renderer.render(scene, camera);
      for (const run of fastRunners) run();
    };
  }
}
