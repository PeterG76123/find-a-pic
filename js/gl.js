// WebGL renderer for the 3D cartoon scenes.
// The world is real 3D geometry seen through a fixed orthographic camera (isometric-style:
// no perspective, so a desk at the back is the same size as one at the front). Every
// frame is drawn in three passes:
//   1. an "info" pass that writes each surface's normal and a part id,
//   2. a colour pass with flat toon shading (top faces bright, side faces darker),
//      (the main picture draws 1 and 2 together in one pass, into two attachments)
//   3. an ink pass that draws outlines wherever the part id or the surface direction changes.
// Because the picture is re-rendered at screen resolution every time, it stays sharp at any zoom.
import * as THREE from '../vendor/three.module.min.js';

export { THREE };

// ---------------------------------------------------------------- camera direction
export const ELEV = 40 * Math.PI / 180; // how far the camera looks down
const YAW = Math.PI / 4;
// Direction the camera looks (from the camera into the scene).
export const DIR = new THREE.Vector3(-Math.cos(ELEV) * Math.sin(YAW), -Math.sin(ELEV), -Math.cos(ELEV) * Math.cos(YAW)).normalize();
export const RIGHT = new THREE.Vector3(-DIR.z, 0, DIR.x).normalize();
export const UP = new THREE.Vector3().crossVectors(RIGHT, DIR).normalize();
const CAM_DIST = 12000;

// World point -> absolute picture coords (u to the right, v downwards), in world units (cm).
export const projU = (x, y, z) => x * RIGHT.x + y * RIGHT.y + z * RIGHT.z;
export const projV = (x, y, z) => -(x * UP.x + y * UP.y + z * UP.z);

// Picture-space bounding box [u0, v0, u1, v1] of a world-space Box3.
export function projBox(b) {
  let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? b.max.x : b.min.x, y = i & 2 ? b.max.y : b.min.y, z = i & 4 ? b.max.z : b.min.z;
    const u = projU(x, y, z), v = projV(x, y, z);
    if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
  }
  return [u0, v0, u1, v1];
}

export const INK = new THREE.Color('#26232a');
// Ids at or above this belong to hidden objects: (id - TARGET_BASE) >> 6 is the object index.
export const TARGET_BASE = 0xc000; // room for 256 objects to find (64 part ids each)
// Ids from GLOW_BASE up to TARGET_BASE draw with no ink outline (tiny stars, soft clouds).
export const GLOW_BASE = 0xbf00;

// ---------------------------------------------------------------- shaders
const VS = /* glsl */`
attribute float aId;
varying vec3 vCol;
varying vec3 vN;
varying float vId;
void main() {
  #ifdef USE_COLOR
  vCol = color;
  #else
  vCol = vec3(1.0);
  #endif
  vId = aId;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  // Faces of different parts that lie in exactly the same plane would flicker on phone GPUs
  // (whichever wins the depth test changes pixel by pixel). A tiny per-part nudge makes the
  // same part win everywhere.
  gl_Position.z -= mod(aId, 16.0) * 1.5e-6 * gl_Position.w;
}`;

const FS_COLOR = /* glsl */`
varying vec3 vCol;
varying vec3 vN;
varying float vId;
void main() {
  vec3 n = normalize(vN);
  // Flat cartoon shading: tops brightest, left-facing sides a bit darker, right-facing sides darker again.
  float s = 0.75 + 0.25 * max(n.y, 0.0) + 0.13 * max(n.z, 0.0) - 0.02 * max(n.x, 0.0) - 0.12 * max(-n.y, 0.0);
  gl_FragColor = vec4(vCol * s, 1.0);
}`;

const FS_INFO = /* glsl */`
varying vec3 vCol;
varying vec3 vN;
varying float vId;
void main() {
  vec3 vn = normalize((viewMatrix * vec4(normalize(vN), 0.0)).xyz);
  float id = floor(vId + 0.5);
  float hi = floor(id / 256.0);
  float lo = id - hi * 256.0;
  gl_FragColor = vec4(vn.x * 0.5 + 0.5, vn.y * 0.5 + 0.5, lo / 255.0, hi / 255.0);
}`;

// One-pass version for the main picture: writes the part info (attachment 0, so picking
// reads it) and the shaded colour (attachment 1) together, so the geometry is drawn once.
const VS_MRT = /* glsl */`
precision highp float;
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
in vec3 position;
in vec3 normal;
in vec3 color;
in float aId;
out vec3 vCol;
out vec3 vN;
out float vId;
void main() {
  vCol = color;
  vId = aId;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  // Faces of different parts that lie in exactly the same plane would flicker on phone GPUs
  // (whichever wins the depth test changes pixel by pixel). A tiny per-part nudge makes the
  // same part win everywhere.
  gl_Position.z -= mod(aId, 16.0) * 1.5e-6 * gl_Position.w;
}`;
const FS_MRT = /* glsl */`
precision highp float;
uniform mat4 viewMatrix;
in vec3 vCol;
in vec3 vN;
in float vId;
layout(location = 0) out vec4 oInfo;
layout(location = 1) out vec4 oCol;
void main() {
  vec3 n = normalize(vN);
  float s = 0.75 + 0.25 * max(n.y, 0.0) + 0.13 * max(n.z, 0.0) - 0.02 * max(n.x, 0.0) - 0.12 * max(-n.y, 0.0);
  oCol = vec4(vCol * s, 1.0);
  vec3 vn = normalize((viewMatrix * vec4(n, 0.0)).xyz);
  float id = floor(vId + 0.5);
  float hi = floor(id / 256.0);
  oInfo = vec4(vn.x * 0.5 + 0.5, vn.y * 0.5 + 0.5, (id - hi * 256.0) / 255.0, hi / 255.0);
}`;

const VS_QUAD = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FS_INK = /* glsl */`
uniform sampler2D tInfo;
uniform vec2 uTexel;
uniform float uRad;
uniform float uAlpha;
uniform vec3 uInk;
varying vec2 vUv;
float gid(vec4 c) { return floor(c.b * 255.0 + 0.5) + 256.0 * floor(c.a * 255.0 + 0.5); }
vec3 gn(vec4 c) { vec2 xy = c.rg * 2.0 - 1.0; return vec3(xy, sqrt(max(0.0, 1.0 - dot(xy, xy)))); }
bool glowId(float i) { return i > 48895.5 && i < 49151.5; }
float inkAt(vec2 uv) {
  vec4 c0 = texture2D(tInfo, uv);
  float i0 = gid(c0);
  vec3 n0 = gn(c0);
  if (glowId(i0)) return 0.0;
  float e = 0.0;
  for (int k = 0; k < 8; k++) {
    float a = float(k) * 0.7853982;
    vec2 o = vec2(cos(a), sin(a)) * uRad * uTexel;
    vec4 c1 = texture2D(tInfo, uv + o);
    float i1 = gid(c1);
    if (glowId(i1)) continue;
    if (abs(i1 - i0) > 0.5) e += 1.0;
    else if (i0 > 0.5 && dot(n0, gn(c1)) < 0.86) e += 1.0;
  }
  return clamp(e / 2.5, 0.0, 1.0) * uAlpha;
}
#ifdef COMPOSE
uniform sampler2D tCol;
uniform vec3 uSky;
void main() {
  vec4 info = texture2D(tInfo, vUv);
  vec3 col = gid(info) > 0.5 ? texture2D(tCol, vUv).rgb : uSky;
  gl_FragColor = vec4(mix(col, uInk, inkAt(vUv)), 1.0);
}
#else
void main() { gl_FragColor = vec4(uInk, inkAt(vUv)); }
#endif
`;

export class GL {
  constructor(canvas) {
    this.canvas = canvas;
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    r.setPixelRatio(1);
    r.autoClear = false;
    r.outputColorSpace = THREE.LinearSRGBColorSpace; // colours are used exactly as written
    this.r = r;

    // The depth range is kept tight around the building (depth precision is shared over it).
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, CAM_DIST - 5000, CAM_DIST + 1200);
    cam.position.copy(DIR).multiplyScalar(-CAM_DIST);
    cam.up.set(0, 1, 0);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld(true);
    this.cam = cam;

    this.scene = new THREE.Scene();
    this.scene.matrixAutoUpdate = false;
    this.colMat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_COLOR, vertexColors: true });
    this.infoMat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_INFO, vertexColors: true });
    this.inkMat = new THREE.ShaderMaterial({
      vertexShader: VS_QUAD, fragmentShader: FS_INK, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { tInfo: { value: null }, uTexel: { value: new THREE.Vector2() }, uRad: { value: 1 }, uAlpha: { value: 1 }, uInk: { value: INK } },
    });
    this.mrtMat = new THREE.RawShaderMaterial({ vertexShader: VS_MRT, fragmentShader: FS_MRT, glslVersion: THREE.GLSL3 });
    this.composeMat = new THREE.ShaderMaterial({
      vertexShader: VS_QUAD, fragmentShader: FS_INK, depthTest: false, depthWrite: false, defines: { COMPOSE: 1 },
      uniforms: { tInfo: { value: null }, tCol: { value: null }, uSky: { value: new THREE.Color() }, uTexel: { value: new THREE.Vector2() }, uRad: { value: 1 }, uAlpha: { value: 1 }, uInk: { value: INK } },
    });
    this.quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.inkMat);
    this.quad = new THREE.Scene();
    this.quad.add(this.quadMesh);
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.infoRT = null; // the main picture's render target: [info, colour]
    this.w = 1; this.h = 1;
  }

  setSize(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    if (w === this.w && h === this.h && this.infoRT) return;
    this.w = w; this.h = h;
    this.r.setSize(w, h, false);
    if (this.infoRT) this.infoRT.dispose();
    this.infoRT = makeInfoRT(w, h, 2);
  }

  setFrustum(u0, u1, v0, v1) {
    const c = this.cam;
    c.left = u0; c.right = u1; c.top = -v0; c.bottom = -v1;
    c.updateProjectionMatrix();
  }

  // Draws the scene to the canvas. clip = [x, y, w, h] in device px (top-left origin): the
  // picture's area on screen. Outside it the canvas is filled with bg.
  draw(u0, u1, v0, v1, clip, ink, bg, sky) {
    const r = this.r, { w, h } = this;
    this.setFrustum(u0, u1, v0, v1);
    this.scene.overrideMaterial = this.mrtMat;
    r.setRenderTarget(this.infoRT);
    r.setClearColor(0x000000, 0);
    r.clear(true, true, false);
    r.render(this.scene, this.cam);

    r.setRenderTarget(null);
    r.setScissorTest(false);
    r.setClearColor(bg, 1);
    r.clear(true, true, false);
    const cx = Math.max(0, Math.floor(clip[0])), cy = Math.max(0, Math.floor(clip[1]));
    const cw = Math.min(w, Math.ceil(clip[0] + clip[2])) - cx, ch = Math.min(h, Math.ceil(clip[1] + clip[3])) - cy;
    if (cw <= 0 || ch <= 0) return;
    r.setScissorTest(true);
    r.setScissor(cx, h - cy - ch, cw, ch);
    const u = this.composeMat.uniforms;
    u.tInfo.value = this.infoRT.textures[0];
    u.tCol.value = this.infoRT.textures[1];
    u.uSky.value.set(sky);
    u.uTexel.value.set(1 / w, 1 / h);
    u.uRad.value = ink.rad;
    u.uAlpha.value = ink.alpha;
    this.quadMesh.material = this.composeMat;
    r.render(this.quad, this.quadCam);
    this.quadMesh.material = this.inkMat;
    r.setScissorTest(false);
  }

  drawInk(infoRT, w, h, ink) {
    const u = this.inkMat.uniforms;
    u.tInfo.value = infoRT.texture;
    u.uTexel.value.set(1 / w, 1 / h);
    u.uRad.value = ink.rad;
    u.uAlpha.value = ink.alpha;
    this.r.render(this.quad, this.quadCam);
  }

  // Id under a screen position (device px, top-left origin), searching a square of the given
  // radius. filter(id) picks which ids count; the one nearest the centre wins.
  pick(x, y, rad, filter) {
    rad = Math.max(0, Math.round(rad));
    const x0 = Math.max(0, Math.round(x) - rad), y0 = Math.max(0, Math.round(y) - rad);
    const x1 = Math.min(this.w - 1, Math.round(x) + rad), y1 = Math.min(this.h - 1, Math.round(y) + rad);
    const pw = x1 - x0 + 1, ph = y1 - y0 + 1;
    if (pw <= 0 || ph <= 0) return 0;
    const buf = new Uint8Array(pw * ph * 4);
    this.r.readRenderTargetPixels(this.infoRT, x0, this.h - 1 - y1, pw, ph, buf);
    let best = 0, bd = Infinity;
    for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
      const k = (j * pw + i) * 4, id = buf[k + 2] + 256 * buf[k + 3];
      if (!id || !filter(id)) continue;
      const sx = x0 + i, sy = this.h - 1 - (this.h - 1 - y1 + j);
      const d = (sx - x) ** 2 + (sy - y) ** 2;
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }

  // How much of each candidate object is visible. cands: [{obj, box:[u0,v0,u1,v1], base}],
  // where the object's parts use ids base..base+63. The candidates must already be in the scene.
  // Returns [{seen, alone}] pixel counts per candidate.
  measure(cands) {
    const CELL = 64, N = 16, SIZE = CELL * N;
    const r = this.r;
    const A = makeInfoRT(SIZE, SIZE), B = makeInfoRT(SIZE, SIZE);
    const bufA = new Uint8Array(SIZE * SIZE * 4), bufB = new Uint8Array(SIZE * SIZE * 4);
    const out = [];
    const solo = new THREE.Scene();
    solo.matrixAutoUpdate = false;
    this.scene.overrideMaterial = this.infoMat;
    solo.overrideMaterial = this.infoMat;
    for (let start = 0; start < cands.length; start += N * N) {
      const batch = cands.slice(start, start + N * N);
      for (const [rt, scene, isSolo] of [[A, this.scene, false], [B, solo, true]]) {
        rt.viewport.set(0, 0, SIZE, SIZE); rt.scissor.set(0, 0, SIZE, SIZE); rt.scissorTest = false;
        r.setRenderTarget(rt);
        r.setClearColor(0x000000, 0);
        r.clear(true, true, false);
        const parents = [];
        if (isSolo) for (const c of batch) { parents.push(c.obj.parent); solo.add(c.obj); }
        batch.forEach((c, i) => {
          const [u0, v0, u1, v1] = c.box;
          const s = Math.max(u1 - u0, v1 - v0) * 0.55 + 0.5, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
          this.setFrustum(cu - s, cu + s, cv - s, cv + s);
          const px = (i % N) * CELL, py = Math.floor(i / N) * CELL;
          rt.viewport.set(px, py, CELL, CELL); rt.scissor.set(px, py, CELL, CELL); rt.scissorTest = true;
          r.setRenderTarget(rt);
          r.render(scene, this.cam);
        });
        if (isSolo) batch.forEach((c, i) => parents[i].add(c.obj));
      }
      r.readRenderTargetPixels(A, 0, 0, SIZE, SIZE, bufA);
      r.readRenderTargetPixels(B, 0, 0, SIZE, SIZE, bufB);
      batch.forEach((c, i) => {
        const px = (i % N) * CELL, py = Math.floor(i / N) * CELL;
        let seen = 0, alone = 0;
        for (let y = py; y < py + CELL; y++) for (let x = px; x < px + CELL; x++) {
          const k = (y * SIZE + x) * 4;
          const ia = bufA[k + 2] + 256 * bufA[k + 3], ib = bufB[k + 2] + 256 * bufB[k + 3];
          if (ia >= c.base && ia < c.base + 64) seen++;
          if (ib >= c.base && ib < c.base + 64) alone++;
        }
        out.push({ seen, alone });
      });
    }
    A.dispose(); B.dispose();
    r.setRenderTarget(null);
    return out;
  }

  // Renders part of the world (or just the given objects) into a new 2D canvas of w x h px.
  // Background is transparent unless sky is given.
  snapshot(u0, u1, v0, v1, w, h, { objects = null, sky = null, ink = 1.2 } = {}) {
    const SS = 2, W = Math.max(2, Math.round(w * SS)), H = Math.max(2, Math.round(h * SS));
    const r = this.r;
    const info = makeInfoRT(W, H);
    const col = new THREE.WebGLRenderTarget(W, H, { depthBuffer: true });
    let scene = this.scene, parents = null;
    if (objects) {
      scene = new THREE.Scene();
      scene.matrixAutoUpdate = false;
      parents = objects.map((o) => o.parent);
      for (const o of objects) { scene.add(o); o.visible = true; }
    }
    this.setFrustum(u0, u1, v0, v1);
    scene.overrideMaterial = this.infoMat;
    r.setRenderTarget(info);
    r.setClearColor(0x000000, 0);
    r.clear(true, true, false);
    r.render(scene, this.cam);
    r.setRenderTarget(col);
    if (sky != null) r.setClearColor(sky, 1); else r.setClearColor(0x000000, 0);
    r.clear(true, true, false);
    scene.overrideMaterial = this.colMat;
    r.render(scene, this.cam);
    const pxPerUnit = W / (u1 - u0);
    this.drawInk(info, W, H, { rad: Math.max(1, ink * SS), alpha: 1 });
    const buf = new Uint8Array(W * H * 4);
    r.readRenderTargetPixels(col, 0, 0, W, H, buf);
    r.setRenderTarget(null);
    info.dispose(); col.dispose();
    if (objects) objects.forEach((o, i) => { if (parents[i]) parents[i].add(o); });
    void pxPerUnit;

    const big = document.createElement('canvas');
    big.width = W; big.height = H;
    const bc = big.getContext('2d');
    const img = bc.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      const src = (H - 1 - y) * W * 4, dst = y * W * 4;
      for (let i = 0; i < W * 4; i += 4) {
        const a = buf[src + i + 3];
        // Undo the darkening that blending onto a transparent background causes.
        const k = a > 0 && a < 255 ? 255 / a : 1;
        img.data[dst + i] = Math.min(255, buf[src + i] * k);
        img.data[dst + i + 1] = Math.min(255, buf[src + i + 1] * k);
        img.data[dst + i + 2] = Math.min(255, buf[src + i + 2] * k);
        img.data[dst + i + 3] = a;
      }
    }
    bc.putImageData(img, 0, 0);
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(w)); out.height = Math.max(1, Math.round(h));
    const oc = out.getContext('2d');
    oc.imageSmoothingEnabled = true; oc.imageSmoothingQuality = 'high';
    oc.drawImage(big, 0, 0, out.width, out.height);
    return out;
  }
}

function makeInfoRT(w, h, count = 1) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false, count,
  });
  return rt;
}
