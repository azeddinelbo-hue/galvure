/* Post-processing: ordered effect stack, GLSL passes, and a pipeline that avoids GPU->CPU transfers.
   The only CPU round trip is the optional Lab effect adapter ('labfx'), which is skipped in economy preview. */
import * as THREE from 'three';
import { clamp, uid, hexToRgb } from './util.js';

const N = (k, label, min, max, step, def) => ({ k, label, min, max, step, def });
const C = (k, label, def) => ({ k, label, type: 'color', def });

/* cost: 1 cheap, 2 medium, 3 expensive. Economy preview skips cost 3 and caps the pass count. */
export const POST_EFFECTS = {
  bloom: { label: 'Bloom', cost: 3, params: [N('threshold', 'Threshold', 0, 1, 0.01, 0.75), N('strength', 'Strength', 0, 3, 0.01, 0.8), N('radius', 'Radius', 0, 1, 0.01, 0.5)] },
  vignette: { label: 'Vignette', cost: 1, params: [N('amount', 'Amount', 0, 1, 0.01, 0.5), N('softness', 'Softness', 0, 1, 0.01, 0.5)],
    body: 'float d=distance(vUv,vec2(.5))*1.41; c.rgb*=1.-uAmount*smoothstep(.9-uSoftness*.8,1.05,d);' },
  chroma: { label: 'Chromatic aberration', cost: 1, params: [N('amount', 'Amount', 0, 0.03, 0.0005, 0.006)],
    body: 'vec2 dir=(vUv-.5)*uAmount; c.r=T(vUv+dir).r; c.b=T(vUv-dir).b;' },
  rgbsplit: { label: 'RGB split', cost: 1, params: [N('amount', 'Amount', 0, 0.06, 0.001, 0.012), N('angle', 'Angle (°)', 0, 360, 1, 0)],
    body: 'float a=radians(uAngle); vec2 o=vec2(cos(a),sin(a))*uAmount; c.r=T(vUv+o).r; c.b=T(vUv-o).b;' },
  pixelate: { label: 'Pixelation', cost: 1, params: [N('size', 'Pixel size', 2, 64, 1, 8)],
    body: 'vec2 cells=uRes/uSize; c=T((floor(vUv*cells)+.5)/cells);' },
  ascii: { label: 'ASCII', cost: 3, atlas: true, params: [N('size', 'Cell size', 6, 24, 1, 10), N('color', 'Color mix', 0, 1, 0.01, 0.0), C('ink', 'Ink', '#d4fd4f'), C('paper', 'Paper', '#0b0d10')],
    body: 'vec2 cell=vec2(uSize); vec2 g=floor(gl_FragCoord.xy/cell); vec2 f=fract(gl_FragCoord.xy/cell); vec4 s=T((g+.5)*cell/uRes); float l=dot(s.rgb,vec3(.299,.587,.114)); float gi=floor(clamp(l,0.,.999)*10.); float a=texture2D(uAtlas,vec2((gi+f.x)/10.,f.y)).r; vec3 base=mix(uInk,s.rgb,uColor); c.rgb=mix(uPaper,base,a); c.a=max(s.a,c.a);' },
  dither: { label: 'Dithering', cost: 2, params: [N('levels', 'Levels', 2, 16, 1, 4), N('scale', 'Dot scale', 1, 8, 1, 2), N('amount', 'Strength', 0, 1, 0.01, 1)],
    helpers: 'const float BM[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);',
    body: 'vec2 p=floor(gl_FragCoord.xy/uScale); int bx=int(mod(p.x,4.)); int by=int(mod(p.y,4.)); float th=(BM[bx+by*4]+.5)/16.-.5; vec3 q=c.rgb+th*uAmount/(uLevels-1.); c.rgb=floor(clamp(q,0.,1.)*(uLevels-1.)+.5)/(uLevels-1.);' },
  halftone: { label: 'Halftone', cost: 3, params: [N('size', 'Dot size', 4, 40, 1, 10), N('angle', 'Angle (°)', 0, 90, 1, 45), C('ink', 'Ink', '#0b0d10'), C('paper', 'Paper', '#f4f1ea'), N('amount', 'Mix', 0, 1, 0.01, 1)],
    body: 'float a=radians(uAngle); mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a)); vec2 p=R*gl_FragCoord.xy/uSize; vec2 cp=(floor(p)+.5); vec2 sp=transpose(R)*(cp*uSize)/uRes; float l=dot(T(clamp(sp,0.,1.)).rgb,vec3(.299,.587,.114)); float r=sqrt(1.-l)*.72; float m=smoothstep(r+.08,r-.08,length(fract(p)-.5)); vec3 h=mix(uPaper,uInk,m); c.rgb=mix(c.rgb,h,uAmount);' },
  posterize: { label: 'Posterization', cost: 1, params: [N('levels', 'Levels', 2, 16, 1, 5)], body: 'c.rgb=floor(c.rgb*uLevels+.5)/uLevels;' },
  grain: { label: 'Grain', cost: 1, params: [N('amount', 'Amount', 0, 1, 0.01, 0.2), N('size', 'Size', 1, 4, 0.5, 1)],
    body: 'float n=hash(floor(gl_FragCoord.xy/uSize)+uTime*7.3)-.5; float l=dot(c.rgb,vec3(.299,.587,.114)); c.rgb+=n*uAmount*(1.-abs(l-.5)*1.4);' },
  noise: { label: 'Noise', cost: 1, params: [N('amount', 'Amount', 0, 1, 0.01, 0.15)],
    body: 'vec2 q=gl_FragCoord.xy+uTime*13.1; c.rgb+=(vec3(hash(q),hash(q+17.),hash(q+31.))-.5)*uAmount;' },
  glitch: { label: 'Glitch', cost: 2, params: [N('amount', 'Amount', 0, 1, 0.01, 0.4), N('blocks', 'Block count', 4, 60, 1, 18), N('split', 'RGB split', 0, 0.05, 0.001, 0.012)],
    body: 'float t=floor(uTime*12.); float row=floor(vUv.y*uBlocks); float h=hash(vec2(row,t)); float on=step(1.-uAmount*.6,h); vec2 off=vec2((hash(vec2(row,t+9.))-.5)*.2*on*uAmount*2.,0.); c.r=T(vUv+off+vec2(uSplit*on,0.)).r; c.g=T(vUv+off).g; c.b=T(vUv+off-vec2(uSplit*on,0.)).b;' },
  duotone: { label: 'Duotone', cost: 1, params: [C('shadow', 'Shadows', '#1a0b3b'), C('highlight', 'Highlights', '#ff9a5c'), N('amount', 'Mix', 0, 1, 0.01, 1)],
    body: 'float l=dot(c.rgb,vec3(.299,.587,.114)); c.rgb=mix(c.rgb,mix(uShadow,uHighlight,l),uAmount);' },
  mono: { label: 'Monochrome', cost: 1, params: [C('tint', 'Tint', '#ffffff'), N('amount', 'Amount', 0, 1, 0.01, 1)],
    body: 'float l=dot(c.rgb,vec3(.299,.587,.114)); c.rgb=mix(c.rgb,vec3(l)*uTint,uAmount);' },
  gradmap: { label: 'Gradient map', cost: 1, params: [C('c1', 'Shadows', '#0b0d10'), C('c2', 'Midtones', '#a10700'), C('c3', 'Highlights', '#d4fd4f'), N('amount', 'Mix', 0, 1, 0.01, 1)],
    body: 'float l=dot(c.rgb,vec3(.299,.587,.114)); vec3 g=l<.5?mix(uC1,uC2,l*2.):mix(uC2,uC3,l*2.-1.); c.rgb=mix(c.rgb,g,uAmount);' },
  edges: { label: 'Edge detection', cost: 2, params: [N('threshold', 'Sensitivity', 0, 1, 0.01, 0.35), N('thickness', 'Thickness', 1, 4, 0.5, 1), C('ink', 'Line color', '#ffffff'), C('paper', 'Background', '#000000')],
    helpers: 'float Lm(vec2 u){return dot(T(u).rgb,vec3(.299,.587,.114));}',
    body: 'vec2 px=uThickness/uRes; float gx=-Lm(vUv+px*vec2(-1,-1))-2.*Lm(vUv+px*vec2(-1,0))-Lm(vUv+px*vec2(-1,1))+Lm(vUv+px*vec2(1,-1))+2.*Lm(vUv+px*vec2(1,0))+Lm(vUv+px*vec2(1,1)); float gy=-Lm(vUv+px*vec2(-1,-1))-2.*Lm(vUv+px*vec2(0,-1))-Lm(vUv+px*vec2(1,-1))+Lm(vUv+px*vec2(-1,1))+2.*Lm(vUv+px*vec2(0,1))+Lm(vUv+px*vec2(1,1)); float e=smoothstep(uThreshold*.5,uThreshold*.5+.15,length(vec2(gx,gy))); c.rgb=mix(uPaper,uInk,e);' },
  outline: { label: 'Outlines', cost: 2, params: [N('strength', 'Strength', 0, 1, 0.01, 0.8), N('thickness', 'Thickness', 1, 4, 0.5, 1.5), C('ink', 'Ink', '#0b0d10')],
    helpers: 'float Lm(vec2 u){return dot(T(u).rgb,vec3(.299,.587,.114));}',
    body: 'vec2 px=uThickness/uRes; float gx=Lm(vUv+px*vec2(1,0))-Lm(vUv-px*vec2(1,0)); float gy=Lm(vUv+px*vec2(0,1))-Lm(vUv-px*vec2(0,1)); float e=smoothstep(.04,.2,length(vec2(gx,gy))); c.rgb=mix(c.rgb,uInk,e*uStrength);' },
  brightness: { label: 'Brightness', cost: 1, params: [N('amount', 'Amount', -1, 1, 0.01, 0.1)], body: 'c.rgb+=uAmount;' },
  contrast: { label: 'Contrast', cost: 1, params: [N('amount', 'Amount', 0, 2, 0.01, 1.2)], body: 'c.rgb=(c.rgb-.5)*uAmount+.5;' },
  saturation: { label: 'Saturation', cost: 1, params: [N('amount', 'Amount', 0, 2, 0.01, 1.3)], body: 'float l=dot(c.rgb,vec3(.299,.587,.114)); c.rgb=mix(vec3(l),c.rgb,uAmount);' },
  exposure: { label: 'Exposure', cost: 1, params: [N('stops', 'Stops', -3, 3, 0.05, 0.5)], body: 'c.rgb*=exp2(uStops);' },
  grade: { label: 'Color grading', cost: 1, params: [N('temperature', 'Temperature', -1, 1, 0.01, 0.1), N('tint', 'Tint', -1, 1, 0.01, 0), C('shadows', 'Shadow tint', '#2a3a6a'), C('highlights', 'Highlight tint', '#ffd9a0'), N('amount', 'Tint strength', 0, 1, 0.01, 0.25)],
    body: 'c.rgb*=vec3(1.+uTemperature*.25,1.+uTint*.15,1.-uTemperature*.25); float l=dot(c.rgb,vec3(.299,.587,.114)); c.rgb=mix(c.rgb,c.rgb*mix(uShadows*2.,uHighlights,smoothstep(.1,.9,l)),uAmount);' },
  labfx: { label: 'Lab effect', cost: 3, cpu: true, params: [{ k: 'look', label: 'Look', type: 'lab-look', def: '' }, N('scale', 'Scale', 0, 1, 0.01, 0.5), N('mix', 'Mix', 0, 1, 0.01, 1)] },
};
export const POST_ORDER = Object.keys(POST_EFFECTS).filter((k) => k !== 'labfx').concat(['labfx']);

export function newPostItem(type) {
  const d = POST_EFFECTS[type]; if (!d) throw new Error('Unknown effect ' + type);
  const params = {}; for (const p of d.params) params[p.k] = p.def; return { id: uid('fx'), type, enabled: true, params };
}

/* Which passes run in the preview for a profile. Export always runs every enabled pass. */
export function activePasses(stack, profile, forExport = false) {
  const list = (stack || []).filter((s) => s.enabled && POST_EFFECTS[s.type]);
  if (forExport || profile === 'high') return list;
  if (profile === 'balanced') return list.filter((s) => !POST_EFFECTS[s.type].cpu);
  let n = 0; return list.filter((s) => { const d = POST_EFFECTS[s.type]; if (d.cost >= 3 || d.cpu) return false; return n++ < 3; });
}
export const skippedPasses = (stack, profile) => { const a = new Set(activePasses(stack, profile)); return (stack || []).filter((s) => s.enabled && !a.has(s)); };

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const HEAD = 'uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTime; varying vec2 vUv; float hash(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); } vec4 T(vec2 u){ vec4 s=texture2D(tDiffuse,u); if(s.a>.0001) s.rgb/=s.a; return s; }\n';

function fragmentFor(type) {
  const d = POST_EFFECTS[type]; let decl = '';
  for (const p of d.params) decl += p.type === 'color' ? 'uniform vec3 u' + cap(p.k) + ';\n' : 'uniform float u' + cap(p.k) + ';\n';
  if (d.atlas) decl += 'uniform sampler2D uAtlas;\n';
  return HEAD + decl + (d.helpers || '') + '\nvoid main(){ vec4 c=T(vUv); ' + d.body + ' gl_FragColor=vec4(clamp(c.rgb,0.,1.)*c.a,c.a); }';
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);

let atlasTex = null;
function asciiAtlas() {
  if (atlasTex) return atlasTex;
  const c = document.createElement('canvas'); c.width = 160; c.height = 16; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 160, 16); x.fillStyle = '#fff'; x.font = 'bold 14px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  ' .:-=+*#%@'.split('').forEach((ch, i) => x.fillText(ch, i * 16 + 8, 9));
  atlasTex = new THREE.CanvasTexture(c); atlasTex.minFilter = atlasTex.magFilter = THREE.LinearFilter; return atlasTex;
}

/* Linear HDR -> display: tone mapping (none, linear, Reinhard, ACES filmic, neutral) and sRGB encoding, premultiplied alpha kept. */
const RESOLVE_FRAG = `uniform sampler2D tDiffuse; uniform int uTM; uniform float uExp; varying vec2 vUv;
vec3 gvFit(vec3 v){ vec3 a=v*(v+0.0245786)-0.000090537; vec3 b=v*(0.983729*v+0.4329510)+0.238081; return a/b; }
vec3 gvACES(vec3 c){ const mat3 I=mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777)); const mat3 O=mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602)); c*=uExp/0.6; c=I*c; c=gvFit(c); c=O*c; return clamp(c,0.,1.); }
vec3 gvNeutral(vec3 c){ c*=uExp; float x=min(c.r,min(c.g,c.b)); float o=x<0.08?x-6.25*x*x:0.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<0.76) return c; float d=0.24; float np=1.-d*d/(p+d-0.76); c*=np/p; float g=1.-1./(0.15*(p-np)+1.); return mix(c,vec3(np),g); }
vec3 gvTone(vec3 c){ if(uTM==1) return clamp(c*uExp,0.,1.); if(uTM==2){ c*=uExp; return clamp(c/(vec3(1.)+c),0.,1.); } if(uTM==4) return gvACES(c); if(uTM==7) return gvNeutral(c); return c; }
vec3 gvSRGB(vec3 v){ return mix(pow(max(v,vec3(0.)),vec3(0.41666))*1.055-vec3(0.055),v*12.92,vec3(lessThanEqual(v,vec3(0.0031308)))); }
void main(){ vec4 c=texture2D(tDiffuse,vUv); if(c.a>.0001) c.rgb/=c.a; gl_FragColor=vec4(gvSRGB(gvTone(c.rgb))*c.a,c.a); }`;

export class PostPipeline {
  constructor(renderer) {
    this.r = renderer; this.w = 2; this.h = 2; this.programs = new Map(); this.rts = []; this.samples = 0;
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.cpuTex = null; this.cpuCanvas = null; this.cpuRT = null; this.small = [];
  }
  _rt(i) { if (!this.rts[i]) this.rts[i] = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, depthBuffer: i === 0, samples: i === 0 ? this.samples : 0, colorSpace: THREE.LinearSRGBColorSpace }); return this.rts[i]; }
  setSize(w, h, samples = 0) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (w === this.w && h === this.h && samples === this.samples) return;
    this.w = w; this.h = h; this.samples = samples; this.disposeTargets();
  }
  disposeTargets() { this.rts.forEach((t) => t?.dispose()); this.rts = []; this.small.forEach((t) => t.dispose()); this.small = []; this.cpuRT?.dispose(); this.cpuRT = null; }
  _mat(type) {
    let m = this.programs.get(type); if (m) return m;
    const d = POST_EFFECTS[type]; const uniforms = { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 } };
    for (const p of d.params) uniforms['u' + cap(p.k)] = { value: p.type === 'color' ? new THREE.Color(p.def) : p.def };
    if (d.atlas) uniforms.uAtlas = { value: asciiAtlas() };
    m = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: fragmentFor(type), depthTest: false, depthWrite: false, toneMapped: false }); this.programs.set(type, m); return m;
  }
  _pass(mat, src, dst) {
    this.quad.material = mat; if (mat.uniforms.tDiffuse) mat.uniforms.tDiffuse.value = src.texture || src; mat.uniforms.uRes?.value.set(this.w, this.h);
    this.r.setRenderTarget(dst); this.r.render(this.scene, this.cam);
  }
  _resolveMat() {
    if (this._res) return this._res;
    /* Tone mapping and the sRGB output transform are written out here: three.js turns both off when drawing into a render target,
       and its colour chunks are already in every ShaderMaterial prefix (including them again does not compile). Same result as the no-effects path. */
    const u = { tDiffuse: { value: null }, uTM: { value: THREE.ACESFilmicToneMapping }, uExp: { value: 1 } };
    this._res = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, toneMapped: false, depthTest: false, depthWrite: false, fragmentShader: RESOLVE_FRAG });
    this._res.onBeforeRender = (r) => { u.uTM.value = r.toneMapping; u.uExp.value = r.toneMappingExposure; };
    return this._res;
  }
  _copyMat() { return this._cp || (this._cp = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null } }, vertexShader: VERT, fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ gl_FragColor=texture2D(tDiffuse,vUv); }', depthTest: false, depthWrite: false, toneMapped: false })); }

  /* Renders `scene` with the given passes into `target` (null = canvas). opts.labfx(canvas, params) -> canvas|null */
  render(scene, camera, passes, { time = 0, target = null, labfx = null, labSource = null } = {}) {
    const r = this.r;
    if (!passes.length) { r.setRenderTarget(target); r.render(scene, camera); return; }
    // 1. scene -> linear HDR target
    let cur = this._rt(0); r.setRenderTarget(cur); r.clear(); r.render(scene, camera);
    // 2. tone map + output transform into display space
    let a = this._rt(1); this._pass(this._resolveMat(), cur, a); cur = a; let ping = 1; // rts 1 and 2 alternate; the next pass writes into 2 while it reads 1
    const alt = () => { ping = ping === 1 ? 2 : 1; return this._rt(ping); };
    for (let i = 0; i < passes.length; i++) {
      const s = passes[i]; const d = POST_EFFECTS[s.type]; const dst = alt();
      if (d.cpu) { const out = this._cpuPass(cur, s, labfx, labSource); if (out) { this._pass(this._copyMat(), out, dst); cur = dst; } continue; }
      if (s.type === 'bloom') { cur = this._bloom(cur, s.params, dst); continue; }
      const m = this._mat(s.type); m.uniforms.uTime.value = time;
      for (const p of d.params) { const u = m.uniforms['u' + cap(p.k)]; const v = s.params?.[p.k] ?? p.def; if (p.type === 'color') u.value.set(v); else u.value = Number(v); }
      this._pass(m, cur, dst); cur = dst;
    }
    // 3. present
    this._pass(this._copyMat(), cur, target);
  }
  _bloom(src, p, dst) {
    const w = Math.max(2, this.w >> 1); const h = Math.max(2, this.h >> 1);
    if (!this.small.length) { for (let i = 0; i < 4; i++) this.small.push(new THREE.WebGLRenderTarget(i < 2 ? w : w >> 1, i < 2 ? h : h >> 1, { type: THREE.HalfFloatType, depthBuffer: false })); }
    if (!this._bm) {
      const mk = (frag, extra = {}) => new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2() }, uDir: { value: new THREE.Vector2() }, uTh: { value: 0.75 }, uA: { value: null }, uB: { value: null }, uStrength: { value: 1 }, ...extra }, vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false });
      const H = 'uniform sampler2D tDiffuse; uniform vec2 uRes; uniform vec2 uDir; uniform float uTh; uniform sampler2D uA; uniform sampler2D uB; uniform float uStrength; varying vec2 vUv;\n';
      this._bm = {
        bright: mk(H + 'void main(){ vec4 c=texture2D(tDiffuse,vUv); float l=dot(c.rgb,vec3(.299,.587,.114)); gl_FragColor=vec4(c.rgb*smoothstep(uTh,uTh+.15,l),1.); }'),
        blur: mk(H + 'void main(){ vec2 o=uDir/uRes; vec4 s=texture2D(tDiffuse,vUv)*.2270; s+=(texture2D(tDiffuse,vUv+o*1.385)+texture2D(tDiffuse,vUv-o*1.385))*.3162; s+=(texture2D(tDiffuse,vUv+o*3.231)+texture2D(tDiffuse,vUv-o*3.231))*.0703; gl_FragColor=s; }'),
        comp: mk(H + 'void main(){ vec4 c=texture2D(tDiffuse,vUv); vec3 b=(texture2D(uA,vUv).rgb+texture2D(uB,vUv).rgb)*uStrength; gl_FragColor=vec4(c.rgb+b*max(c.a,.2),max(c.a,clamp(dot(b,vec3(.33)),0.,1.))); }'),
      };
    }
    const B = this._bm; const [h1, v1, h2, v2] = this.small; const rad = 0.5 + p.radius * 2.5;
    const run = (mat, from, to, sw, sh, extra) => { mat.uniforms.tDiffuse.value = from.texture; mat.uniforms.uRes.value.set(sw, sh); Object.assign(mat.uniforms, {}); if (extra) extra(mat); this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); };
    B.bright.uniforms.uTh.value = p.threshold; run(B.bright, src, h1, h1.width, h1.height);
    B.blur.uniforms.uDir.value.set(rad, 0); run(B.blur, h1, v1, h1.width, h1.height); B.blur.uniforms.uDir.value.set(0, rad); run(B.blur, v1, h1, h1.width, h1.height);
    run(B.blur, h1, h2, h2.width, h2.height, (m) => m.uniforms.uDir.value.set(rad, 0)); B.blur.uniforms.uDir.value.set(rad, 0); run(B.blur, h2, v2, h2.width, h2.height, (m) => m.uniforms.uDir.value.set(rad, 0)); run(B.blur, v2, h2, h2.width, h2.height, (m) => m.uniforms.uDir.value.set(0, rad));
    B.comp.uniforms.uA.value = h1.texture; B.comp.uniforms.uB.value = h2.texture; B.comp.uniforms.uStrength.value = p.strength; run(B.comp, src, dst, this.w, this.h);
    return dst;
  }
  /* GPU -> canvas -> Lab effect engine -> texture. Straight-alpha conversion in both directions. */
  _cpuPass(cur, s, labfx, labSource) {
    if (!labfx) return null; const w = this.w; const h = this.h;
    if (!this.cpuRT || this.cpuRT.width !== w) { this.cpuRT?.dispose(); this.cpuRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, depthBuffer: false }); }
    this._pass(this._copyMat(), cur, this.cpuRT);
    const buf = new Uint8Array(w * h * 4); this.r.readRenderTargetPixels(this.cpuRT, 0, 0, w, h, buf);
    if (!this.cpuCanvas || this.cpuCanvas.width !== w || this.cpuCanvas.height !== h) { this.cpuCanvas = document.createElement('canvas'); this.cpuCanvas.width = w; this.cpuCanvas.height = h; }
    const img = new ImageData(w, h); const row = w * 4;
    for (let y = 0; y < h; y++) { const so = (h - 1 - y) * row; const dofs = y * row; for (let x = 0; x < row; x += 4) { const a = buf[so + x + 3]; const k = a > 0 ? 255 / a : 0; img.data[dofs + x] = Math.min(255, buf[so + x] * k); img.data[dofs + x + 1] = Math.min(255, buf[so + x + 1] * k); img.data[dofs + x + 2] = Math.min(255, buf[so + x + 2] * k); img.data[dofs + x + 3] = a; } }
    this.cpuCanvas.getContext('2d').putImageData(img, 0, 0);
    const out = labfx(this.cpuCanvas, s.params, labSource); if (!out) return null;
    if (!this.cpuTex) { this.cpuTex = new THREE.CanvasTexture(out); this.cpuTex.premultiplyAlpha = true; this.cpuTex.colorSpace = THREE.NoColorSpace; } else this.cpuTex.image = out;
    this.cpuTex.needsUpdate = true; return this.cpuTex;
  }
  dispose() { this.disposeTargets(); this.programs.forEach((m) => m.dispose()); this.programs.clear(); this._res?.dispose(); this._cp?.dispose(); if (this._bm) Object.values(this._bm).forEach((m) => m.dispose()); this.quad.geometry.dispose(); this.cpuTex?.dispose(); }
}
void clamp; void hexToRgb;
