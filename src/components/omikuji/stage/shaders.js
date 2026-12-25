/**
 * The stage's materials. The pictures already hold finished screen colours
 * (rendered and graded in Blender), so every shader writes its colour as is:
 * no tone mapping, no colour space conversion, premultiplied alpha.
 */

import { AddEquation, AdditiveBlending, CustomBlending, DoubleSide, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import { EYE, LANTERN } from './layout.js';

/** Values every material shares; stage.js changes them once per frame. */
export const makeShared = () => ({
  uT: { value: 0 },
  uGlow: { value: 1 }, // the lantern's flicker, around 1
  uGain: { value: new Vector3(1, 1, 1) }, // the hour of the day
  uLift: { value: new Vector3(0, 0, 0) },
});

const COMMON = /* glsl */ `
  uniform float uT, uGlow;
  uniform vec3 uGain, uLift;
  vec3 hour(vec3 c) { return c * uGain + uLift * (1. - c) * smoothstep(0., .35, max(c.r, max(c.g, c.b))); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
`;

// A world point carried so that dividing gives its place on the glass, seen from EYE.
const PROJECT = /* glsl */ `
  varying vec3 vGlass;
  varying vec3 vWorld;
  vec4 project(vec4 w) {
    vWorld = w.xyz;
    float d = ${EYE[2].toFixed(1)} - w.z;
    vGlass = vec3(w.x, w.y - ${EYE[1]} + ${EYE[1]} * d, d);
    return projectionMatrix * viewMatrix * w;
  }
`;
const PLATE_VERT = /* glsl */ `
  ${PROJECT}
  void main() { gl_Position = project(modelMatrix * vec4(position, 1.)); }
`;

/** Glass window → uv: scale and offset. */
export const windowUv = ([x0, x1, y0, y1]) => new Vector4(1 / (x1 - x0), 1 / (y1 - y0), -x0 / (x1 - x0), -y0 / (y1 - y0));

const over = {
  transparent: true, depthWrite: false, premultipliedAlpha: true,
  blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
};

// Everything is `transparent` so three.js keeps the painter's order set with renderOrder.
const material = (shared, uniforms, vertexShader, fragmentShader, more = {}) =>
  new ShaderMaterial({ uniforms: { ...shared, ...uniforms }, vertexShader, fragmentShader: COMMON + fragmentShader, toneMapped: false, transparent: true, ...more });

/** Sky, islands and sea, infinitely far away. The sea ripples, the clouds drift a little. */
export const skyMaterial = (S, map, horizon) => material(S, { uMap: { value: map }, uHorizon: { value: horizon } }, /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`, /* glsl */ `
  uniform sampler2D uMap; uniform float uHorizon; varying vec2 vUv;
  void main() {
    vec2 p = vUv;
    float d = uHorizon - p.y;
    if (d > 0.) {
      float r = .42 / (d + .012);
      float n = sin(r * 7. + uT * .8 + p.x * r * 5.) * .6 + sin(r * 15. - uT * 1.15 - p.x * r * 9.) * .4;
      p.y += n * d * .030 * smoothstep(0., .03, d);
      p.x += n * d * .020;
    } else {
      p.x += sin(uT * .018) * .012 * smoothstep(.05, .4, -d);
    }
    // four looks a few pixels apart, away from the islands: the picture's 8 × 8 blocks melt into one sky
    vec2 e = 5. / vec2(textureSize(uMap, 0)) * smoothstep(.03, .09, -d);
    vec3 c = (texture2D(uMap, p + e * vec2(.4, 1.)).rgb + texture2D(uMap, p + e * vec2(-1., .4)).rgb + texture2D(uMap, p + e * vec2(-.4, -1.)).rgb + texture2D(uMap, p + e * vec2(1., -.4)).rgb) * .25;
    c += (hash(gl_FragCoord.xy) - .5) / 200.;
    if (d > .002) { // the last light on the wavelets, smaller toward the horizon
      vec2 u = vec2((vUv.x - .5) / (d + .02) * 2.6, log(d + .02) * 15.), i = floor(u);
      float h = hash(i), k = hash(i + 7.7);
      vec2 f = fract(u) - .5 - (vec2(h, k) - .5) * .5;
      float tw = max(0., sin(uT * (.7 + h * 1.5) + k * 40.));
      c += vec3(1., .70, .48) * step(.80, hash(i + 3.1)) * tw * tw * tw * exp(-f.x * f.x * 16. - f.y * f.y * 70.) * .30 * smoothstep(.26, .02, d);
    }
    gl_FragColor = vec4(c, 1.); // each hour has its own sky
  }
`, { depthWrite: false, depthTest: false });

/** The table: a wide picture, a sharper one for its middle, the box's shadow and the lantern's light. */
export const tableMaterial = (S, wide, wideWin, mid, midWin, shade, shadeWin) => material(S, {
  uWide: { value: wide }, uWideWin: { value: windowUv(wideWin) }, uMid: { value: mid }, uMidWin: { value: windowUv(midWin) },
  uShade: { value: shade }, uShadeWin: { value: windowUv(shadeWin) }, uBox: { value: new Vector4(0, 0, 1, 0) },
}, PLATE_VERT, /* glsl */ `
  varying vec3 vGlass; varying vec3 vWorld;
  uniform sampler2D uWide, uMid, uShade; uniform vec4 uWideWin, uMidWin, uShadeWin, uBox;
  void main() {
    vec2 g = vGlass.xy / vGlass.z;
    vec2 a = g * uWideWin.xy + uWideWin.zw, b = g * uMidWin.xy + uMidWin.zw;
    vec2 e = smoothstep(vec2(0.), vec2(.06), b) * smoothstep(vec2(0.), vec2(.06), 1. - b);
    vec4 c = mix(texture2D(uWide, a), texture2D(uMid, b), smoothstep(0., .5, e.x) * step(0., b.y) * step(b.y, 1.));
    // the box's own shadow: follows it, fades and softens as it is lifted
    vec2 s = (g - uBox.xy) * uShadeWin.xy + uShadeWin.zw;
    if (s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1.) c.rgb *= mix(vec3(1.), textureLod(uShade, s, uBox.w).rgb * 1.992, uBox.z);
    vec2 l = (vWorld.xz - vec2(${LANTERN.x}, ${LANTERN.z})) / .24;
    c.rgb *= 1. + (uGlow - 1.) * exp(-dot(l, l) * 1.4);
    c.rgb = hour(c.rgb);
    gl_FragColor = c;
  }
`, over);

/** One standing thing cut out of the picture. uCut keeps what lies right of a world x (cabinet) or inside a band (its pole). */
export const plateMaterial = (S, map, win, { glow = 0, cut = [-9, 9] } = {}) => material(S, {
  uMap: { value: map }, uWin: { value: windowUv(win) }, uCut: { value: new Vector2(...cut) }, uLit: { value: glow }, uShine: { value: 0 },
}, PLATE_VERT, /* glsl */ `
  varying vec3 vGlass; varying vec3 vWorld;
  uniform sampler2D uMap; uniform vec4 uWin; uniform vec2 uCut; uniform float uLit, uShine;
  void main() {
    vec2 u = vGlass.xy / vGlass.z * uWin.xy + uWin.zw;
    if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1. || vWorld.x < uCut.x || vWorld.x > uCut.y) discard;
    vec4 c = texture2D(uMap, u);
    c.rgb *= mix(1., uGlow, uLit);
    c.rgb = hour(c.rgb);
    // a band of light sliding over the acrylic
    if (uShine > 0.) { float b = (u.x + u.y * .55 - uShine) * 6.; c.rgb += vec3(1., .93, .88) * exp(-b * b) * .20 * c.a; }
    gl_FragColor = c;
  }
`, over);

/**
 * The cabinet's front. From afar it is the rendered picture; as the camera
 * comes near (uNear) it becomes the straight-on one, lit by a pool of lantern
 * light that finds the drawer. uFound marks collected numbers with a ribbon.
 */
export const frontMaterial = (S, far, farWin, near, box, inner, found) => material(S, {
  uFar: { value: far }, uFarWin: { value: windowUv(farWin) }, uNearMap: { value: near }, uBox: { value: windowUv(box) }, uCut: { value: 0.2925 },
  uInner: { value: new Vector4(...inner) }, uFound: { value: found }, uNear: { value: 0 }, uPool: { value: new Vector3(0.4, 0.42, 0) }, uHole: { value: new Vector4(0, 0, 0, 0) },
}, PLATE_VERT, /* glsl */ `
  varying vec3 vGlass; varying vec3 vWorld;
  uniform sampler2D uFar, uNearMap, uFound; uniform vec4 uFarWin, uBox, uInner, uHole; uniform vec3 uPool; uniform float uNear, uCut;
  void main() {
    if (vWorld.x < uCut) discard;
    vec2 u = vGlass.xy / vGlass.z * uFarWin.xy + uFarWin.zw;
    vec4 c = (u.x < 1. && u.y < 1.) ? texture2D(uFar, u) : vec4(0.);
    vec2 q = vWorld.xy * uBox.xy + uBox.zw;
    float inside = step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.);
    vec2 d = (vWorld.xy - uPool.xy) / vec2(.115, .10);
    float pool = exp(-dot(d, d) * .8);
    vec3 light = mix(vec3(.24, .17, .20), vec3(1.10, 1.0, .92), pool * uPool.z + (1. - uPool.z) * .55);
    if (inside * uNear > 0.) c = mix(c, vec4(texture2D(uNearMap, q).rgb * light, 1.), uNear * inside);
    // ribbons
    vec2 k = (vWorld.xy - uInner.xy) / uInner.zw; // 0..10 from the top left
    if (k.x > 0. && k.x < 10. && k.y > 0. && k.y < 10.) {
      vec4 f = texture2D(uFound, (floor(k) + .5) / 10.);
      vec2 r = fract(k);
      float w = smoothstep(.022, .008, abs(r.x - .865) - .034), v = .40 - abs(r.x - .865) * 1.4;
      float a = f.a * w * smoothstep(.0, .02, r.y - .045) * smoothstep(.02, .0, r.y - v);
      c = mix(c, vec4(f.rgb * (.84 + .16 * sin(r.y * 40.)) * mix(vec3(.62, .5, .55), light, uNear), 1.), a * c.a);
    }
    // the gap an open drawer leaves
    if (uHole.z > 0.) {
      vec2 h = abs(vWorld.xy - uHole.xy) / vec2(.0219, .0177);
      float m = smoothstep(1.02, .97, max(h.x, h.y));
      c.rgb = mix(c.rgb, vec3(.055, .022, .016) * (1. + h.y * .4), m * uHole.z);
    }
    c.rgb = hour(c.rgb);
    gl_FragColor = c;
  }
`, over);

// What the lacquer, the brass and the wood mirror: the dusk behind the table, the dark visitor's side, the lantern.
const MIRROR = /* glsl */ `
  uniform vec3 uLamp; uniform float uPolish;
  vec3 dusk(vec3 d, float rough) {
    float w = .10 + rough * .5;
    vec3 c = mix(vec3(.95, .60, .46), vec3(.62, .30, .48), smoothstep(.0 - w, .34 + w, d.y));
    c = mix(c, vec3(.26, .13, .33), smoothstep(.30 - w, .95 + w, d.y));
    c = mix(vec3(.20, .085, .13), c, smoothstep(-.05 - w, .05 + w, d.y));
    return c * mix(.22, 1., smoothstep(-.55 - w, .55 + w, -d.z));
  }
  vec3 mirror(vec3 p, vec3 n, vec3 v, vec3 s, vec3 base) { // s: rough, metal, gloss
    vec3 r = reflect(-v, n);
    float f = pow(1. - clamp(dot(n, v), 0., 1.), 5.);
    vec3 e = dusk(r, s.x);
    vec3 l = uLamp - p; float a = length(l);
    float lamp = smoothstep(.075 / a + .02 + s.x * .6, .02 / a, acos(clamp(dot(r, l / a), -1., 1.)));
    e += vec3(1.25, .86, .50) * lamp * uGlow * mix(1., .25, s.x);
    vec3 dielectric = base + e * (.035 + .75 * f * (1. - s.x * .8)) * s.z * (1. - s.x * .55);
    vec3 metal = base * .35 + (e + vec3(.32, .30, .26) * uPolish) * vec3(1., .74, .40) * .92;
    return mix(dielectric, metal, s.y);
  }
`;

/**
 * Box, book, drawer: light baked into the texture, reflections live. The
 * drawer's face comes from the cabinet's own picture (front), so it matches
 * its neighbours; `knob` is where that picture shows its brass knob.
 */
export const bakedMaterial = (S, map, { clipZ = null, front = null, frontWin = null, knob = [0, 0], polish = 1 } = {}) => material(S, {
  uPolish: { value: polish },
  uMap: { value: map }, uLamp: { value: new Vector3(LANTERN.x, 0.1, LANTERN.z) }, uClip: { value: clipZ ?? -9 },
  ...(front ? { uFront: { value: front }, uFrontWin: { value: windowUv(frontWin) }, uKnob: { value: new Vector2(...knob) } } : {}),
}, /* glsl */ `
  attribute vec4 aSurface;
  varying vec2 vUv; varying vec3 vN, vP, vS;
  ${front ? 'varying vec3 vL; varying float vOut;' : ''}
  void main() {
    vUv = uv; vS = aSurface.rgb;
    vec4 w = modelMatrix * vec4(position, 1.);
    vP = w.xyz; vN = mat3(modelMatrix) * normal;
    ${front ? 'vL = vec3(w.xy, normal.z); vOut = position.z * length(modelMatrix[2].xyz);' : ''}
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`, /* glsl */ `
  varying vec2 vUv; varying vec3 vN, vP, vS;
  uniform sampler2D uMap; uniform float uClip;
  ${front ? /* glsl */ `
    uniform sampler2D uFront; uniform vec4 uFrontWin; uniform vec2 uKnob; varying vec3 vL; varying float vOut;
    vec3 seen(vec2 p) { return texture2D(uFront, p * uFrontWin.xy + uFrontWin.zw).rgb; }` : ''}
  ${MIRROR}
  void main() {
    if (vP.z < uClip) discard;
    vec3 c = texture2D(uMap, vUv).rgb;
    ${front ? /* glsl */ `
    if (vS.y > .5) { // the knob: the rendered one, looked up by the way each point faces
      vec3 k = normalize((viewMatrix * vec4(vN, 0.)).xyz);
      c = seen(uKnob + k.xy * .0039) * vec3(1.10, 1., .92) * mix(.62, 1., smoothstep(.0012, .004, vOut));
      gl_FragColor = vec4(hour(c), 1.);
      return;
    }
    // the face, with plain wood where the picture has its knob
    vec3 face = mix(seen(vL.xy), seen(vL.xy - vec2(.0128, 0.)), smoothstep(.0066, .0054, length(vL.xy - uKnob)));
    c = mix(c, face, smoothstep(.35, .7, vL.z));` : ''}
    c = mirror(vP, normalize(vN), normalize(cameraPosition - vP), vS, c);
    gl_FragColor = vec4(hour(c), 1.);
  }
`);

/** The tassel: red thread under a brass ring, lit by the lantern on the left. uTone 1: the pita lembayung's violet. */
export const tasselMaterial = (S) => material(S, { uTone: { value: 0 } }, /* glsl */ `
  attribute vec4 aSurface;
  varying float vY, vStrand; varying vec3 vN;
  void main() {
    vY = position.y * length(modelMatrix[1].xyz);
    vStrand = aSurface.r;
    vN = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`, /* glsl */ `
  varying float vY, vStrand; varying vec3 vN; uniform float uTone;
  void main() {
    vec3 n = normalize(vN);
    float lamp = max(dot(n, normalize(vec3(-.62, .18, .76))), 0.);
    float rim = pow(1. - abs(n.z), 2.);
    float strand = vY < -.0591 ? .62 + 2.6 * vStrand : .86 + .8 * vStrand;
    vec3 thread = mix(vec3(.55, .135, .10), vec3(.60, .43, .74), uTone) * (.40 + .72 * lamp + .24 * rim) * strand;
    vec3 brass = vec3(.74, .53, .30) * (.34 + .8 * lamp) + vec3(.9, .74, .5) * pow(lamp, 9.) * .5;
    float ring = step(-.0591, vY) * step(vY, -.0539);
    gl_FragColor = vec4(hour(mix(thread, brass, ring)), 1.);
  }
`, { side: DoubleSide });

/**
 * Paper slips on the cord: thin paper with the evening sky shining through.
 * The baked light only says how deep a spot lies in the knot. aTone.x: 0
 * plain, 1 violet; aTone.y: 1 for the visitor's own.
 */
export const tieMaterial = (S) => material(S, {}, /* glsl */ `
  attribute vec4 aSurface; attribute vec2 aTone;
  varying float vOpen; varying vec2 vTone; varying vec3 vN;
  void main() {
    float light = dot(aSurface.rgb, vec3(.36, .46, .18));
    vOpen = light / mix(.35, .55, smoothstep(-.4, .4, normal.z));
    vTone = aTone;
    mat4 m = modelMatrix * instanceMatrix;
    vN = mat3(m) * normal;
    gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.);
  }
`, /* glsl */ `
  varying float vOpen; varying vec2 vTone; varying vec3 vN;
  void main() {
    vec3 n = normalize(vN);
    float k = smoothstep(.42, 1.04, vOpen);
    vec3 plain = mix(vec3(.60, .42, .33), vec3(.89, .715, .55), k);
    vec3 violet = mix(vec3(.47, .30, .46), vec3(.80, .585, .67), k);
    vec3 own = mix(vec3(.50, .33, .62), vec3(.87, .70, .92), k);
    vec3 c = mix(plain, mix(violet, own, vTone.y), vTone.x) * (.97 + .07 * n.x);
    gl_FragColor = vec4(hour(c), 1.);
  }
`, { side: DoubleSide });

/** Arme on her stand: one frame of the sticker's sheet, and the next sticker fading in. */
export const stickerMaterial = (S) => material(S, {
  uA: { value: null }, uB: { value: null }, uCellA: { value: new Vector4(1, 1, 0, 0) }, uCellB: { value: new Vector4(1, 1, 0, 0) }, uMix: { value: 0 }, uShine: { value: 0 },
}, /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`, /* glsl */ `
  varying vec2 vUv; uniform sampler2D uA, uB; uniform vec4 uCellA, uCellB; uniform float uMix, uShine;
  void main() {
    vec2 q = vUv * .98 + .01; // clear of the neighbouring frames
    vec4 c = texture2D(uA, q * uCellA.xy + uCellA.zw);
    if (uMix > 0.) c = mix(c, texture2D(uB, q * uCellB.xy + uCellB.zw), uMix);
    // lit by the lantern behind her left shoulder, the dusk on the right
    c.rgb *= mix(vec3(.93, .76, .66), vec3(.80, .66, .72), vUv.x) * mix(1., uGlow, .3);
    if (uShine > 0.) { float b = (vUv.x + vUv.y * .5 - uShine) * 5.; c.rgb += vec3(1., .93, .88) * exp(-b * b) * .16 * c.a; }
    c.rgb = hour(c.rgb);
    gl_FragColor = c;
  }
`, over);

/**
 * Eli's acrylic stand (eliLook.js). uA is what she wears, uB what she is
 * changing into while uWipe goes from 0 to 1, top to bottom. The strips hold
 * her other faces side by side: uMood = the one shown, the one coming, how far
 * (−1: the face she was drawn with).
 */
export const eliMaterial = (S, body, faces, { w, h, face: [x, y, fw, fh], foot }, count) => material(S, {
  uA: { value: body }, uB: { value: body }, uFacesA: { value: faces }, uFacesB: { value: faces }, uWipe: { value: 0 }, uShine: { value: 0 },
  uMood: { value: new Vector3(-1, -1, 0) }, uBox: { value: new Vector4(x / w, 1 - (y + fh) / h, fw / w, fh / h) },
}, /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`, /* glsl */ `
  varying vec2 vUv; uniform sampler2D uA, uB, uFacesA, uFacesB; uniform vec4 uBox; uniform vec3 uMood; uniform float uWipe, uShine;
  vec4 eli(sampler2D body, sampler2D faces) {
    vec4 c = texture2D(body, vUv);
    vec2 q = (vUv - uBox.xy) / uBox.zw, k = clamp(q, .02, .98);
    vec4 a = texture2D(faces, vec2((k.x + max(uMood.x, 0.)) / ${count}., k.y)), b = texture2D(faces, vec2((k.x + max(uMood.y, 0.)) / ${count}., k.y));
    vec2 e = smoothstep(vec2(.02), vec2(.08), q) * smoothstep(vec2(.02), vec2(.08), 1. - q);
    return mix(c, mix(mix(c, a, step(0., uMood.x)), mix(c, b, step(0., uMood.y)), uMood.z), e.x * e.y);
  }
  void main() {
    vec4 c = eli(uA, uFacesA);
    float light = 0.;
    if (uWipe > 0.) {
      float e = uWipe * 1.24 - .12 - (1. - vUv.y) + sin(vUv.x * 11. + uWipe * 6.) * .012;
      c = mix(c, eli(uB, uFacesB), smoothstep(-.012, .012, e));
      vec2 g = vUv * vec2(26., 42.), i = floor(g), f = fract(g) - .5 - (vec2(hash(i), hash(i + 5.)) - .5) * .6; // glitter that follows the light
      light = exp(-e * e * 900.) * .85 + step(.55, hash(i + 2.)) * smoothstep(.20, .02, length(f)) * smoothstep(-.02, .02, e) * exp(-max(e, 0.) * 9.) * 1.1;
    }
    // lit by the lantern on her right, the dusk behind her; the base was rendered in that light already
    vec3 tint = mix(vec3(.97, .83, .74), vec3(.87, .755, .80), vUv.x) * mix(1., uGlow, .25);
    c.rgb *= mix(vec3(1.), tint, step(${(1 - (foot[1] + 4) / h).toFixed(4)}, vUv.y));
    if (uShine > 0.) { float b = (vUv.x + vUv.y * .55 - uShine) * 6.; light += exp(-b * b) * .20; }
    c.rgb += vec3(1., .93, .86) * light * c.a;
    c.rgb = hour(c.rgb);
    gl_FragColor = c;
  }
`, over);

/** Paper and bamboo: a drawn texture, soft light from the lantern's side, a fade for the hand-over to the page. */
export const paperMaterial = (S, map) => material(S, { uMap: { value: map }, uFade: { value: 1 }, uLight: { value: 1 } }, /* glsl */ `
  varying vec2 vUv; varying vec3 vN;
  void main() { vUv = uv; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`, /* glsl */ `
  varying vec2 vUv; varying vec3 vN; uniform sampler2D uMap; uniform float uFade, uLight;
  void main() {
    vec4 c = texture2D(uMap, vUv);
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
    c.rgb *= (.80 + .16 * n.z - .10 * n.x + .08 * n.y) * uLight;
    c.rgb = hour(c.rgb);
    gl_FragColor = c * uFade;
  }
`, { ...over, side: DoubleSide, depthWrite: true });

/** The cord: a strip of the picture that swings when something is tied to it. uPluck: x, height, spread. */
export const cordMaterial = (S, map, win) => material(S, { uMap: { value: map }, uWin: { value: windowUv(win) }, uPluck: { value: new Vector3(0, 0, 0.1) } }, /* glsl */ `
  ${PROJECT}
  uniform vec3 uPluck;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.);
    gl_Position = project(w); // the picture is looked up where the cord hangs at rest
    w.y += uPluck.y / (1. + pow((w.x - uPluck.x) / uPluck.z, 2.));
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`, /* glsl */ `
  varying vec3 vGlass; uniform sampler2D uMap; uniform vec4 uWin;
  void main() {
    vec2 u = vGlass.xy / vGlass.z * uWin.xy + uWin.zw;
    if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) discard;
    vec4 c = texture2D(uMap, u); c.rgb = hour(c.rgb); gl_FragColor = c;
  }
`, over);

/** The branch: its tips move in the wind, the wood on the right stays put. */
export const branchMaterial = (S, map, win) => material(S, { uMap: { value: map }, uWin: { value: windowUv(win) }, uWind: { value: 1 } }, /* glsl */ `
  ${PROJECT}
  uniform float uT, uWind;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.);
    project(w);
    float a = clamp((.50 - w.x) / .46, 0., 1.); a *= a * uWind;
    w.x += a * (sin(uT * .75 + w.y * 9.) * .0030 + sin(uT * 1.7 + w.x * 21.) * .0009);
    w.y += a * (sin(uT * .62 + w.x * 7.) * .0042 + sin(uT * 1.9 + w.x * 17.) * .0010);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`, /* glsl */ `
  varying vec3 vGlass; uniform sampler2D uMap; uniform vec4 uWin;
  void main() {
    vec2 u = vGlass.xy / vGlass.z * uWin.xy + uWin.zw;
    if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) discard;
    vec4 c = texture2D(uMap, u); c.rgb = hour(c.rgb); gl_FragColor = c;
  }
`, over);

/** Loose petals: each instance is a seed; the path is worked out here from the time. */
export const petalMaterial = (S) => material(S, { uFall: { value: 1 }, uFrom: { value: new Vector4(0.02, 0.5, 0.34, 0.2) } }, /* glsl */ `
  attribute vec4 aSeed; uniform float uT, uFall; uniform vec4 uFrom;
  varying vec2 vUv; varying float vA, vTone;
  mat3 turn(vec3 a) { vec3 s = sin(a), c = cos(a); return mat3(c.y*c.z, c.y*s.z, -s.y, s.x*s.y*c.z - c.x*s.z, s.x*s.y*s.z + c.x*c.z, s.x*c.y, c.x*s.y*c.z + s.x*s.z, c.x*s.y*s.z - s.x*c.z, c.x*c.y); }
  void main() {
    vUv = uv;
    float life = 9. + aSeed.w * 6., t = fract(uT / life + aSeed.x) , s = t * life;
    vec3 p = vec3(uFrom.x + aSeed.y * uFrom.y, uFrom.z + aSeed.z * .16, -.30 + aSeed.w * uFrom.w * 2.6);
    p.x += -s * (.020 + aSeed.y * .016) + sin(s * .9 + aSeed.x * 20.) * .022;
    p.y -= s * (.030 + aSeed.z * .014) + sin(s * 1.7 + aSeed.w * 9.) * .008;
    vA = smoothstep(0., .06, t) * smoothstep(1., .90, t) * smoothstep(.0, .012, p.y) * uFall;
    vTone = aSeed.y;
    vec3 q = turn(vec3(s * (1.1 + aSeed.z), s * (.8 + aSeed.x), aSeed.w * 6.)) * vec3(position.x, position.y, position.x * position.x * 40.);
    gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.);
  }
`, /* glsl */ `
  varying vec2 vUv; varying float vA, vTone;
  void main() {
    vec2 p = vUv * 2. - 1.;
    float r = length(p * vec2(1.25 - p.y * .25, 1.)) + smoothstep(.55, 1., p.y) * (1. - smoothstep(.0, .16, abs(p.x))) * .5;
    float a = smoothstep(1., .86, r) * vA;
    if (a < .01) discard;
    vec3 c = mix(vec3(.93, .70, .66), vec3(.84, .47, .50), smoothstep(.1, -1., p.y)) * (.86 + .14 * vTone);
    gl_FragColor = vec4(hour(c) * a, a);
  }
`, { ...over, side: DoubleSide });

/** A soft pool of light in the air: around the lantern, on the chosen drawer, on the closing book. */
export const glowMaterial = (S, color, { flicker = 0 } = {}) => material(S, { uColor: { value: new Vector3(...color) }, uPower: { value: 1 }, uLit: { value: flicker } }, /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`, /* glsl */ `
  varying vec2 vUv; uniform vec3 uColor; uniform float uPower, uLit;
  void main() {
    float d = length(vUv * 2. - 1.);
    float a = pow(max(0., 1. - d), 2.2) * uPower * mix(1., uGlow, uLit);
    a += (hash(gl_FragCoord.xy) - .5) / 255.;
    gl_FragColor = vec4(uColor * max(a, 0.), 0.);
  }
`, { transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, premultipliedAlpha: true });

/** A soft shadow on the table. */
export const shadeMaterial = (S) => material(S, { uPower: { value: 1 } }, /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`, /* glsl */ `
  varying vec2 vUv; uniform float uPower;
  void main() {
    float a = pow(max(0., 1. - length(vUv * 2. - 1.)), 1.4) * uPower;
    gl_FragColor = vec4(vec3(.08, .02, .04) * a, a);
  }
`, over);
