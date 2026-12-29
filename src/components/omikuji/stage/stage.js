/**
 * The omikuji table in 3D: a box to shake, a cabinet of a hundred drawers, a
 * cord to tie slips to and a book to keep them in.
 *
 * What stands still is a picture rendered in Blender, projected back onto a
 * simple shape from the eye it was rendered from (layout.js), so it keeps its
 * light and still moves in depth. What moves is a real mesh with its light
 * baked in: the box and its tassel, the stick, the drawer, the papers, the
 * cord, the book. Behind import(): only pages/Omikuji.jsx loads it, and the
 * page works without it.
 *
 * Every step returns a promise. settle() jumps straight to a state, for a
 * visitor who comes back, for a pause ("Jeda animasi"), or when a step was
 * cut off because the tab was hidden.
 *
 * `film`: nothing moves by itself; lib/omikujiFilm.js asks for every frame.
 */

import {
  BoxGeometry, BufferAttribute, BufferGeometry, DataTexture, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh,
  NearestFilter, PerspectiveCamera, PlaneGeometry, Quaternion, RGBAFormat, RingGeometry, Scene, UnsignedByteType, Vector3, WebGLRenderer,
} from 'three';
import { jagaLaju } from '../../wrapped/laju.js';
import {
  ARME, BOOK, BOX, CABINET, cordY, DRAWER, drawerAt, ELI, EYE, FACES, FIGURE, FRONT, LANTERN, printBox, PRINTS, shapeOf, TABLE, TASSEL, TIES, WINDOWS, windowFor,
} from './layout.js';
import { image, meshes, picture } from './assets.js';
import { drawn, pageTexture, printTexture, stickTexture, stripTexture } from './draw.js';
import { makeGuest } from './guest.js';
import {
  bakedMaterial, branchMaterial, cordMaterial, eliMaterial, frontMaterial, glowMaterial, makeShared, paperMaterial, petalMaterial, plateMaterial, skyMaterial,
  stickerMaterial, tableMaterial, tasselMaterial, tieMaterial,
} from './shaders.js';

/** Arme's stickers as sheets of frames, six a row: how many, ms per frame, and the frame to start (or stand still) on. */
const STICKERS = {
  lightstick: [24, 40, 20], sparkling: [33, 80, 23], thumbup: [24, 40, 8], laugh: [24, 40, 3], pat: [16, 40, 9], sleep: [33, 80, 0], question: [28, 40, 16],
};
/** The sky behind the table and the light on it. The New Year edition opens at the year's first sunrise. */
const HOURS = {
  dusk: { sky: 'sky', gain: [1, 1, 1], lift: [0, 0, 0] },
  dawn: { sky: 'sky-dawn', gain: [1.06, 1.05, 0.98], lift: [0.03, 0.025, 0.03] },
};
/** Other visitors' slips on the cord: x, violet, length. Part of the scene, not a count. The middle stays plain, so your own violet one stands out. */
const OTHERS = [[-0.545, 0, 1], [-0.462, 0, 0.93], [-0.385, 1, 1.02], [-0.296, 0, 0.96], [-0.214, 0, 1.05], [-0.132, 1, 0.92], [-0.05, 0, 1], [0.052, 0, 1.04], [0.128, 0, 0.95], [0.205, 1, 1]];
const MINE_MAX = 24;
/** Which of Eli's faces (layout.js FACES) goes with what. */
const SMILE = FACES.indexOf('ceria');
const SPARKLE = FACES.indexOf('panggung');
const CHEER = FACES.indexOf('semangat');

const PI = Math.PI;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ramp = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const smooth = (k) => k * k * (3 - 2 * k);
const EASE = {
  line: (k) => k,
  inOut: smooth,
  glide: (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
  out: (k) => 1 - (1 - k) ** 3,
  back: (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2,
};
const hash1 = (v) => Math.abs(Math.sin(v * 127.1) * 43758.5453) % 1;
const noise = (t, s) => Math.sin(t * 1.7 + s) * 0.5 + Math.sin(t * 3.1 + s * 2.3) * 0.3 + Math.sin(t * 5.3 + s * 4.1) * 0.2;

/** A flat sheet at depth z that covers a picture's window exactly when seen from EYE. */
function sheet([x0, x1, y0, y1], z, nx = 1, ny = 1) {
  const g = new PlaneGeometry(1, 1, nx, ny);
  const d = EYE[2] - z;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(i, lerp(x0, x1, p.getX(i) + 0.5) * d, EYE[1] + (lerp(y0, y1, p.getY(i) + 0.5) - EYE[1]) * d, z);
  }
  return g;
}

/** Lacquer between the lid's edge and its wooden top: a hexagonal ring. */
const lidRim = () => {
  const g = new RingGeometry(0.0482, 0.0557, 6, 1).rotateX(-PI / 2);
  g.setAttribute('aSurface', new BufferAttribute(new Uint8Array(g.attributes.position.count * 4).map((_, i) => [41, 0, 255, 255][i % 4]), 4, true));
  return g;
};
const solid = (...rgb) => {
  const t = new DataTexture(new Uint8Array([...rgb, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};

const quads = (list) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(list.flat(2)), 3));
  g.setIndex(list.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => k + i * 4)));
  return g;
};

export async function createStage({ canvas, width, height, no = null, ribbon = false, tied = 0, found = [], photos = [], hour = 'dusk', guest: visitor = null, at = 'rest', calm = false, film = false, on = {}, signal = null }) {
  let W = width;
  let H = height;
  let still = calm;
  let gone = false;
  let dirty = true;
  let time = 0;
  const wide = () => shapeOf(W, H) === 'wide';
  const small = Math.min(W, H) < 700;

  // ── First pictures: what this screen shows before anything happens ──
  const pic = (name, o) => picture(name, o);
  const A = { alpha: true };
  const [sky, table, cloth, shade, lantern, eli, eliFaces, armeStand, branch, cord, boxMap, boxMesh, tasselMesh, tieMesh, armeSheet, pole] = await Promise.all([
    pic(HOURS[hour].sky), pic(small ? 'table-s' : 'table', { alpha: true, aniso: 4 }), pic('cloth', { alpha: true, aniso: 4 }), pic('shade'), pic('lantern', A), pic('eli-yukata', A), pic('eli-yukata-faces', A), pic('arme', A),
    pic('branch', A), pic('cord', { alpha: true, aniso: 4 }), pic('box', { aniso: 8 }), meshes('box'), meshes('tassel'), meshes('ties'), pic('arme-lightstick', A), wide() ? pic('pole', A) : null,
  ]);
  if (signal?.aborted) return null;

  const R = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  R.setClearColor(0x24152f, 1);
  R.autoClear = true;
  const S = makeShared();
  S.uGain.value.set(...HOURS[hour].gain);
  S.uLift.value.set(...HOURS[hour].lift);
  const scene = new Scene();
  scene.matrixWorldAutoUpdate = true;
  const cam = new PerspectiveCamera();
  cam.matrixAutoUpdate = true;
  const pace = jagaLaju();

  const put = (g, m, order, parent = scene) => {
    const o = new Mesh(g, m);
    o.renderOrder = order;
    o.frustumCulled = false;
    parent.add(o);
    return o;
  };
  const part = (g, m, order, parent) => {
    const o = put(g, m, order, parent);
    o.scale.setScalar(g.userData.scale);
    return o;
  };

  // ── Still things ──
  const [sx0, sx1, sy0, sy1] = WINDOWS.sky;
  const FAR = 40;
  const skyMesh = put(new PlaneGeometry((sx1 - sx0) * FAR, (sy1 - sy0) * FAR), skyMaterial(S, sky, (EYE[1] - sy0) / (sy1 - sy0)), 0);
  const { front: tf, back: tb, left: tl, right: tr, drop } = TABLE;
  const tableM = tableMaterial(S, table, WINDOWS.table, cloth, WINDOWS.cloth, shade, WINDOWS.shade);
  put(quads([[[tl, 0, tf], [tr, 0, tf], [tr, 0, tb], [tl, 0, tb]], [[tl, drop, tf], [tr, drop, tf], [tr, 0, tf], [tl, 0, tf]]]), tableM, 1);
  const cordM = cordMaterial(S, cord, WINDOWS.cord);
  put(sheet(WINDOWS.cord, -0.25, 96, 1), cordM, 2);
  if (pole) put(sheet(WINDOWS.pole, -0.25), plateMaterial(S, pole, WINDOWS.pole), 3);
  put(sheet(WINDOWS.branch, -0.24, 22, 14), branchMaterial(S, branch, WINDOWS.branch), 8);
  put(sheet(WINDOWS.lantern, LANTERN.z + 0.012), plateMaterial(S, lantern, WINDOWS.lantern, { glow: 1 }), 10);
  const halo = put(new PlaneGeometry(0.62, 0.62), glowMaterial(S, [0.62, 0.30, 0.13], { flicker: 1 }), 11);
  halo.position.set(LANTERN.x, 0.1, LANTERN.z + 0.05);
  halo.material.uniforms.uPower.value = 0.42;

  // ── Eli on her stand: one sheet, so her clothes and her face can change ──
  const eliM = eliMaterial(S, eli, eliFaces, FIGURE, FACES.length);
  const eliStand = put(new PlaneGeometry(FIGURE.w * FIGURE.m, FIGURE.h * FIGURE.m), eliM, 13);
  eliStand.geometry.translate((FIGURE.w / 2 - FIGURE.foot[0]) * FIGURE.m, (FIGURE.foot[1] - FIGURE.h / 2) * FIGURE.m, 0);
  const placeEli = () => {
    const big = wide() ? ELI.big : 1;
    eliStand.scale.setScalar(big);
    eliStand.position.set(ELI.x + (wide() ? ELI.aside : 0), ELI.y * big, ELI.z);
  };
  placeEli();
  /** now, next: which face (−1: the one she was drawn with); until: when she goes back to that one. */
  const mood = { now: -1, next: -1, mix: 0, until: 0, blink: 2.6, blinks: true };
  const express = (i, seconds = 0) => {
    if (mood.next !== i) Object.assign(mood, { now: mood.mix > 0.5 ? mood.next : mood.now, next: i, mix: still ? 1 : 0 });
    mood.until = seconds ? time + seconds : 0;
    dirty = true;
  };
  let changed = null; // while she changes clothes: what finishes it at once

  // ── Arme on her stand ──
  const armeM = stickerMaterial(S);
  const armeFace = put(new PlaneGeometry(0.0925, 0.0925), armeM, 14);
  armeFace.position.set(ARME.x + 0.0115, 0.0046 + 0.0925 / 2, ARME.z);
  armeFace.rotation.y = ARME.turn;
  put(sheet(WINDOWS.arme, ARME.z + 0.0006), plateMaterial(S, armeStand, WINDOWS.arme), 15);
  const sheets = { lightstick: armeSheet };
  const face = { now: 'lightstick', next: null, mix: 0 };
  armeM.uniforms.uA.value = armeSheet;
  armeM.uniforms.uB.value = armeSheet;
  const cell = (name, v, t) => {
    const [n, ms, first] = STICKERS[name];
    const i = (first + (still ? 0 : Math.floor((t * 1000) / ms))) % n;
    const rows = Math.ceil(n / 6);
    v.set(1 / 6, 1 / rows, (i % 6) / 6, 1 - (Math.floor(i / 6) + 1) / rows);
  };

  // ── The box, its stick and its tassel ──
  const box = { x: 0, y: 0, z: 0, roll: 0, pitch: 0, yaw: 0, slide: 0, stick: 0, px: 0, py: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
  const pivot = new Group();
  scene.add(pivot);
  part(boxMesh.kotak, bakedMaterial(S, boxMap), 18, pivot).position.y = -BOX.h / 2;
  put(lidRim(), bakedMaterial(S, solid(118, 14, 11)), 18, pivot).position.y = 0.2316 - BOX.h / 2; // the lid's flat top, seen when the box is turned over
  const stick = no ? put(new BoxGeometry(0.0128, 0.15, 0.0022), paperMaterial(S, stickTexture(no)), 17, pivot) : null;
  if (stick) stick.visible = false;
  const tasselM = tasselMaterial(S);
  tasselM.uniforms.uTone.value = ribbon ? 1 : 0;
  const tassel = part(tasselMesh.jumbai, tasselM, 16, scene);
  const swing = { x: 0, z: 0, vx: 0, vz: 0, at: new Vector3(), v: new Vector3(), ready: false };

  // ── Papers on the cord: other people's, then the visitor's own ──
  const kinds = [0, 1, 2, 3].map((i) => tieMesh[`ikat${i}`]);
  const ties = [];
  const tieMeshes = kinds.map((g) => {
    const m = new InstancedMesh(g.clone(), tieMaterial(S), OTHERS.length + MINE_MAX);
    m.geometry.setAttribute('aTone', new InstancedBufferAttribute(new Float32Array((OTHERS.length + MINE_MAX) * 2), 2));
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    m.frustumCulled = false;
    m.renderOrder = 7;
    m.count = 0;
    scene.add(m);
    return m;
  });
  const addTie = (x, violet, len, seed, mine = false) => {
    const tie = { x, violet, len, seed, mine, kind: seed % 4, flip: seed % 3 === 0 ? PI : 0, grow: 1, kick: 0 };
    const m = tieMeshes[tie.kind];
    tie.slot = m.count++;
    const tone = m.geometry.attributes.aTone;
    tone.setXY(tie.slot, violet, mine ? 1 : 0);
    tone.needsUpdate = true;
    ties.push(tie);
    return tie;
  };
  const shape = shapeOf(W, H); // the cord keeps its order when a phone is turned
  const spots = TIES[shape];
  const slotX = (i) => spots[i % spots.length] + [0, 0.022, -0.022][Math.floor(i / spots.length) % 3];
  OTHERS.forEach(([x, v, l], i) => addTie(x, v, l, i));
  /** Somebody else's slip makes room for what the visitor hangs here. */
  const clearCord = (x, room, seconds = 0) => ties.filter((t) => !t.mine && t.grow === 1 && Math.abs(t.x - x) < room).forEach((t) => {
    play(seconds, (k) => { t.grow = 1 - k; });
  });
  let mine = 0;
  const addMine = () => {
    const t = addTie(slotX(mine), 1, 1.02, OTHERS.length + mine * 5, true);
    mine++;
    return t;
  };
  const pluck = { x: 0, y: 0, v: 0 };

  // ── Photos of Eli from the drawers opened last, pegged to the cord, the newest nearest the box ──
  const prints = [];
  const pegs = PRINTS[shape].x;
  let free = []; // the slots where a photo hangs whole and clear of the title; the page tells (PrintSpots.jsx)
  const printWidth = (photo) => PRINTS[shape][photo.flat ? 'flat' : 'up'];
  /** Room on the cord for a photo in slot i: nobody's slip behind it. */
  const clearFor = (photo, i, seconds) => clearCord(pegs[i], printWidth(photo) / 2 + 0.023, seconds);
  const addPrint = async (photo, slot) => {
    const img = await image(photo.thumb);
    if (gone) return null;
    const size = printBox(photo);
    const m = printWidth(photo) / size.w;
    // in front of every slip, however full the cord gets
    const mesh = put(new PlaneGeometry(size.w * m, size.h * m).translate(0, (size.grip - size.h / 2) * m, 0), paperMaterial(S, printTexture(img, size)), 7.5);
    mesh.material.depthTest = false;
    const n = photo.no;
    const p = { photo, slot, x: pegs[slot], grow: 0, room: 0, kick: 0, seed: n % 7, tilt: ((n % 5) - 2) * 0.014, mesh };
    prints.push(p);
    return p;
  };
  let hung = null; // the photos that were here from the start, once they have arrived
  /** It swings a little when it has just been pegged. */
  const peg = (p) => {
    p.kick = still ? 0 : 0.2;
    pluck.x = p.x;
    pluck.v = still ? 0 : -0.2;
    return play(0.42, (k) => { p.grow = k; }, EASE.back);
  };
  const unpeg = (p) => {
    if (!prints.includes(p)) return;
    prints.splice(prints.indexOf(p), 1);
    scene.remove(p.mesh);
    p.mesh.geometry.dispose();
    p.mesh.material.uniforms.uMap.value.dispose();
    p.mesh.material.dispose();
  };
  /** Everything on the cord where it belongs, when whatever was moving it is dropped. */
  const steady = () => {
    ties.forEach((t) => { t.grow = t.mine || t.grow === 1 ? 1 : 0; });
    [...prints].forEach((p) => {
      if (pegs[p.slot] === undefined) unpeg(p);
      else Object.assign(p, { x: pegs[p.slot], grow: 1 });
    });
  };

  // ── Petals ──
  const petals = new InstancedMesh(new PlaneGeometry(0.0135, 0.0155, 3, 3), petalMaterial(S), 18);
  const seeds = new Float32Array(18 * 4);
  for (let i = 0; i < 18; i++) [0.618, 0.755, 0.57, 0.82].forEach((k, j) => { seeds[i * 4 + j] = ((i + 1) * k) % 1; });
  petals.geometry.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 4));
  petals.frustumCulled = false;
  petals.renderOrder = 20;
  petals.visible = !still;
  scene.add(petals);

  // ── The strip of paper that travels from the drawer to the page, the cord or the book ──
  const strip = no ? put(new PlaneGeometry(0.0305, 0.044, 1, 6), paperMaterial(S, stripTexture(ribbon)), 19) : null;
  if (strip) strip.visible = false;
  const paper = { out: 0, up: 0, x: 0, y: 0 }; // while it stands in the drawer
  const spark = put(new PlaneGeometry(0.2, 0.2), glowMaterial(S, [1, 0.66, 0.34]), 21);
  spark.visible = false;

  // ── Cabinet, drawer and book come after the first frame on a phone ──
  const drawer = { group: null, pull: 0, m: null };
  const book = { group: null, cover: null, leaves: [], open: 0 };
  let frontM = null;
  const foundData = new Uint8Array(400);
  const foundMap = new DataTexture(foundData, 10, 10, RGBAFormat, UnsignedByteType);
  foundMap.magFilter = foundMap.minFilter = NearestFilter;
  const markFound = (list) => {
    list.forEach(({ no: n, colour }) => {
      const v = parseInt(colour.slice(1), 16);
      foundData.set([v >> 16, (v >> 8) & 255, v & 255, 255], (n - 1) * 4);
    });
    foundMap.needsUpdate = true;
  };
  markFound(found);

  const cabinetReady = (async () => {
    const [far, near, drawerMap, drawerMesh, bookMap, bookMesh] = await Promise.all([
      pic('cabinet', { alpha: true, aniso: 2 }), pic(small ? 'front-s' : 'front', { aniso: 4 }), pic('drawer'), meshes('drawer'), pic('book', { aniso: 4 }), meshes('book'),
    ]);
    if (gone) return false;
    const { x0, x1, y1, front, back } = CABINET;
    const win = WINDOWS.cabinet;
    // its left side, seen from the box; then the front; then the cord's second pole
    put(quads([[[x0, 0, back], [x0, 0, front], [x0, y1, front], [x0, y1, back]]]), plateMaterial(S, far, win, { cut: [-9, 9] }), 4);
    put(quads([[[x0 - 0.012, y1 - 0.016, back - 0.004], [x0 - 0.012, y1 - 0.016, front], [x0 - 0.012, y1 + 0.004, front], [x0 - 0.012, y1 + 0.004, back - 0.004]], [[x0 - 0.012, y1 - 0.016, front], [x0, y1 - 0.016, front], [x0, y1 + 0.004, front], [x0 - 0.012, y1 + 0.004, front]]]), plateMaterial(S, far, win), 4);
    const [ix, iy] = drawerAt(1);
    frontM = frontMaterial(S, far, win, near, FRONT, [ix - DRAWER.w / 2, iy + DRAWER.h / 2, DRAWER.w, -DRAWER.h], foundMap);
    put(quads([[[x0 - 0.02, -0.002, front], [x1 + 0.03, -0.002, front], [x1 + 0.03, y1 + 0.03, front], [x0 - 0.02, y1 + 0.03, front]]]), frontM, 5);
    put(sheet([win[0], 0.2292, win[2], win[3]], -0.25), plateMaterial(S, far, win, { cut: [-9, 0.2885] }), 6);
    if (no) {
      const [x, y] = drawerAt(no);
      drawer.group = new Group();
      drawer.group.position.set(x, y, front);
      drawer.group.visible = false;
      scene.add(drawer.group);
      drawer.m = bakedMaterial(S, drawerMap, { clipZ: front - 0.0004, front: near, frontWin: FRONT, knob: [x, y - 0.0118], polish: 0.5 });
      part(drawerMesh.badan, drawer.m, 9, drawer.group);
      part(drawerMesh.muka, drawer.m, 9, drawer.group);
      const lamp = drawer.m.uniforms.uLamp.value;
      lamp.set(x - 0.2, y + 0.18, 0.1);
      frontM.uniforms.uHole.value.set(x, y, 0, 0);
    }
    const bookM = bakedMaterial(S, bookMap);
    book.group = new Group();
    book.group.position.set(BOOK.x, 0, BOOK.z);
    book.group.rotation.y = BOOK.turn;
    part(bookMesh.buku, bookM, 12, book.group);
    const hinge = new Group();
    hinge.position.set(...BOOK.hinge);
    hinge.rotation.x = BOOK.lean;
    book.cover = new Group();
    hinge.add(book.cover);
    part(bookMesh.sampul, bookM, 12, book.cover);
    const leaf = (inside, z, parent) => {
      const l = put(new PlaneGeometry(BOOK.w - 0.0012, BOOK.h - 0.0014), paperMaterial(S, pageTexture(inside)), 12, parent);
      l.position.set(BOOK.w / 2 + 0.0002, BOOK.h / 2, z);
      l.material.uniforms.uLight.value = 0.86;
      return l;
    };
    book.leaves = [leaf(false, BOOK.page, hinge), leaf(true, BOOK.inside, book.cover)];
    book.group.add(hinge);
    scene.add(book.group);
    dirty = true;
    return true;
  })();

  // ── Time ──
  const jobs = new Set();
  let hurried = 1;
  const play = (seconds, step, ease = EASE.inOut) => new Promise((done) => {
    if (still || gone || seconds <= 0) {
      step(1);
      dirty = true;
      done();
      return;
    }
    jobs.add({ t: 0, seconds, step, ease, done });
  });
  const wait = (s) => play(s, () => {});
  for (let i = 0; i < Math.min(tied, MINE_MAX - 1); i++) {
    clearCord(slotX(i), 0.04);
    addMine();
  }
  photos.forEach((photo, i) => clearFor(photo, i));
  const say = (name, v) => on.sound?.(name, v);

  // ── Camera ──
  const q1 = new Quaternion();
  const q2 = new Quaternion();
  const m4 = new Matrix4();
  const vA = new Vector3();
  const vB = new Vector3();
  const UP = new Vector3(0, 1, 0);
  /** half: half the height it shows, one metre away; at least `side` to the left and right. */
  const aim = (eye, at, half, d, side = 0.172) => {
    const h = Math.max(half, side / (W / H));
    const a = h * (W / H);
    m4.lookAt(vA.set(...eye), vB.set(...at), UP);
    return { eye: new Vector3(...eye), q: new Quaternion().setFromRotationMatrix(m4), l: -a, r: a, b: -h, t: h, d };
  };
  const VIEW = {
    rest: () => {
      const f = windowFor(W, H);
      return { eye: new Vector3(...EYE), q: new Quaternion(), l: f.x0 - EYE[0], r: f.x1 - EYE[0], b: f.y0 - EYE[1], t: f.y1 - EYE[1], d: 1 };
    },
    drawer: () => {
      const [x, y] = drawerAt(no || 1);
      return aim([x - 0.012, y + 0.06, 0.235], [x, y + 0.02, CABINET.front], 0.4, 0.495);
    },
    cord: () => aim([look.x - 0.02, cordY(look.x) + 0.002, 0.36], [look.x, cordY(look.x) - 0.03, -0.25], 0.26, 0.61, 0.125),
    book: () => aim([BOOK.x - 0.03, 0.15, 0.44], [BOOK.x - 0.012, 0.062, BOOK.z], 0.24, 0.48, 0.145),
  };
  const look = { from: 'rest', to: 'rest', k: 1, x: 0, near: 0, a: VIEW.rest(), b: VIEW.rest() };
  const go = async (to, seconds, ease = EASE.glide) => {
    look.from = look.to;
    look.a = look.b;
    look.to = to;
    look.b = VIEW[to]();
    look.k = 0;
    await play(seconds, (k) => { look.k = k; }, ease);
  };
  const point = { x: 0, y: 0, tx: 0, ty: 0, live: 0 };
  const view = { l: 0, r: 0, t: 0, b: 0 };
  const placeCamera = (t) => {
    const { a, b, k } = look;
    const shy = look.to === 'rest' ? 1 : 0.55;
    const drift = still ? 0 : 1;
    const dx = (point.x * 0.024 + Math.sin(t * 0.23) * 0.0045 * drift) * shy;
    const dy = (point.y * 0.010 + Math.sin(t * 0.31 + 1) * 0.0022 * drift) * shy;
    const d = lerp(a.d, b.d, k);
    cam.quaternion.copy(q1.copy(a.q).slerp(q2.copy(b.q), k));
    cam.position.lerpVectors(a.eye, b.eye, k);
    cam.position.y += Math.sin(k * PI) * (look.from !== look.to ? 0.02 : 0);
    cam.position.add(vA.set(dx, dy, 0).applyQuaternion(cam.quaternion));
    const n = 0.02;
    view.l = lerp(a.l, b.l, k) - dx / d;
    view.r = lerp(a.r, b.r, k) - dx / d;
    view.t = lerp(a.t, b.t, k) - dy / d;
    view.b = lerp(a.b, b.b, k) - dy / d;
    cam.near = n;
    cam.far = 120;
    cam.projectionMatrix.makePerspective(view.l * n, view.r * n, view.t * n, view.b * n, n, 120, cam.coordinateSystem);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    skyMesh.position.set(cam.position.x + ((sx0 + sx1) / 2) * FAR, cam.position.y + ((sy0 + sy1) / 2 - EYE[1]) * FAR, cam.position.z - FAR);
  };
  /** Screen pixels → the scene at depth z. */
  const under = (px, py, z, out) => {
    vA.set(lerp(view.l, view.r, px / W), lerp(view.t, view.b, py / H), -1).applyQuaternion(cam.quaternion);
    const s = (z - cam.position.z) / vA.z;
    return out.copy(cam.position).addScaledVector(vA, s);
  };

  // ── Shaking ──
  const shake = { on: false, p: 0, phase: 0, amp: 0, way: 0, peak: 0, burst: 0, side: 1 };
  const grab = { on: false, dx: 0, dy: 0, sum: 0, x: 0, y: 0 };
  const moveBox = (dt) => {
    // one click is a short shake of its own; holding the button goes on and grows
    shake.burst = Math.max(0, shake.burst - dt);
    const shaking = shake.on || shake.burst > 0;
    const want = shaking ? Math.max(0.35 + shake.p * 0.65, shake.burst > 0 ? 0.95 : 0) : 0;
    shake.amp += (want - shake.amp) * (1 - Math.exp(-dt * (shaking ? 16 : 9)));
    shake.phase += dt * 2 * PI * (5.2 + shake.p * 1.6);
    let tx = Math.sin(shake.phase) * 0.0125 * shake.amp;
    let ty = 0.03 * Math.min(1, shake.amp * 1.6) + Math.abs(Math.cos(shake.phase)) * 0.005 * shake.amp;
    if (grab.on) {
      tx = clamp(grab.x, -0.075, 0.075);
      ty = clamp(grab.y, 0, 0.1);
    }
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      box.vx += ((tx - box.px) * 1250 - box.vx * 34) * h;
      box.vy += ((ty - box.py) * 700 - box.vy * 34) * h;
      box.px += box.vx * h;
      box.py += box.vy * h;
      if (box.py < 0) {
        if (box.vy < -0.16) {
          say('thud', Math.min(1, -box.vy / 0.6));
          rattle(Math.min(1, -box.vy / 0.6));
        }
        box.py = 0;
        box.vy *= -0.18;
      }
    }
    // the sticks knock each time the box turns round
    const way = Math.sign(box.vx);
    shake.peak = Math.max(shake.peak, Math.abs(box.vx));
    if (way && way !== shake.way) {
      if (shake.peak > 0.09) say('knock', Math.min(1, shake.peak / 0.55));
      shake.way = way;
      shake.peak = 0;
    }
    if (grab.on) {
      grab.sum += Math.hypot(box.vx, box.vy * 0.8) * dt;
      on.effort?.(Math.min(1, grab.sum / 0.85));
    }
    if (shaking || (grab.on && shake.peak > 0.12)) express(CHEER, 1);
    const lean = clamp(-box.vx * 0.34 - box.px * 1.1, -0.42, 0.42);
    pivot.position.set(box.x + box.px, box.y + box.py + BOX.foot + BOX.h / 2, box.z);
    pivot.rotation.set(box.pitch + clamp(box.vy * 0.06, -0.1, 0.1), box.yaw, box.roll + lean, 'ZXY');
    if (box.slide) pivot.position.add(vA.set(0, box.slide, 0).applyEuler(pivot.rotation));
    pivot.updateMatrixWorld();
    const up = clamp((box.y + box.py) / 0.05, 0, 1);
    tableM.uniforms.uBox.value.set((box.x + box.px) * 0.98, 0, 1 - up * 0.86 - clamp(Math.abs(box.roll) * 0.4, 0, 0.14), up * 3.2);
    if (stick) {
      stick.visible = box.stick > 0.001;
      stick.position.set(0, BOX.h / 2 - 0.073 + box.stick, 0);
    }
  };
  const L0 = 0.062;
  const moveTassel = (dt) => {
    vB.set(TASSEL[0], TASSEL[1] - BOX.h / 2, TASSEL[2]).applyMatrix4(pivot.matrixWorld);
    if (!swing.ready || still) {
      swing.at.copy(vB);
      swing.v.set(0, 0, 0);
      swing.ready = true;
    }
    const inv = dt > 0 ? 1 / dt : 0;
    const vx = (vB.x - swing.at.x) * inv;
    const vz = (vB.z - swing.at.z) * inv;
    const ax = clamp((vx - swing.v.x) * inv, -60, 60);
    const az = clamp((vz - swing.v.z) * inv, -60, 60);
    swing.v.set(vx, 0, vz);
    swing.at.copy(vB);
    const breeze = still ? 0 : noise(S.uT.value * 0.7, 3) * 0.9;
    const n = Math.max(1, Math.ceil(dt / 0.006));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      swing.vx += (-158 * Math.sin(swing.x) - ax / L0 + breeze * 4 - swing.vx * 3.4) * h;
      swing.vz += (-158 * Math.sin(swing.z) - az / L0 + breeze * 2 - swing.vz * 3.4) * h;
      swing.x = clamp(swing.x + swing.vx * h, -1.5, 1.5);
      swing.z = clamp(swing.z + swing.vz * h, -1.2, 1.2);
    }
    tassel.position.copy(vB);
    tassel.rotation.set(-swing.z, 0, swing.x);
  };
  const e4 = new Matrix4();
  const moveTies = (t, dt) => {
    pluck.v += (-pluck.y * 900 - pluck.v * 7) * dt;
    pluck.y += pluck.v * dt;
    cordM.uniforms.uPluck.value.set(pluck.x, pluck.y, 0.1);
    for (const tie of ties) {
      tie.kick *= Math.exp(-dt * 2.6);
      const wind = still ? 0 : noise(t * 0.8 + tie.x * 4, tie.seed) * 0.10;
      const a = wind + Math.sin(t * 13 + tie.seed) * tie.kick;
      const dy = pluck.y / (1 + ((tie.x - pluck.x) / 0.1) ** 2);
      m4.makeRotationY(tie.flip);
      e4.makeRotationX(a);
      e4.multiply(m4);
      m4.makeRotationZ(wind * 0.4);
      e4.premultiply(m4);
      const s = tie.grow * kinds[tie.kind].userData.scale;
      e4.scale(vA.set(s, s * tie.len, s));
      e4.setPosition(tie.x, cordY(tie.x) + dy, -0.25);
      tieMeshes[tie.kind].setMatrixAt(tie.slot, e4);
    }
    tieMeshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    for (const p of prints) {
      p.kick *= Math.exp(-dt * 1.9);
      const wind = still ? 0 : noise(t * 0.7 + p.x * 4, p.seed) * 0.06;
      const room = free[p.slot] ? 1 : 0;
      p.room = still || Math.abs(room - p.room) < 0.01 ? room : p.room + (room - p.room) * (1 - Math.exp(-dt * 12));
      const size = p.grow * p.room;
      p.mesh.visible = size > 0.01;
      p.mesh.scale.setScalar(size);
      p.mesh.rotation.set(wind + Math.sin(t * 8 + p.seed) * p.kick, 0, p.tilt + wind * 0.4 + Math.sin(t * 6.4) * p.kick * 0.5);
      p.mesh.position.set(p.x, cordY(p.x) + pluck.y / (1 + ((p.x - pluck.x) / 0.1) ** 2), -0.246);
    }
  };

  // ── The two acrylic stands rattle when something lands on the table ──
  const rock = { eli: 0, ve: 0, arme: 0, va: 0, side: 1 };
  let guest = null; // the figure that came by, once it is there
  const rattle = (k) => {
    if (still) return;
    guest?.startle(k);
    rock.side = -rock.side;
    rock.ve += k * 1.3 * rock.side;
    rock.va -= k * 1.7 * rock.side;
  };
  const moveStands = (dt) => {
    const n = Math.max(1, Math.ceil(dt / 0.006));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      rock.ve += (-rock.eli * 1500 - rock.ve * 11) * h;
      rock.eli += rock.ve * h;
      rock.va += (-rock.arme * 2300 - rock.va * 13) * h;
      rock.arme += rock.va * h;
    }
    eliStand.rotation.set(0, ELI.turn, rock.eli);
    armeFace.rotation.set(0, ARME.turn, rock.arme);
  };
  const moveMood = (dt) => {
    if (mood.until && time > mood.until) express(-1);
    if (mood.next !== mood.now) {
      mood.mix = Math.min(1, mood.mix + dt / 0.13);
      if (mood.mix >= 1) Object.assign(mood, { now: mood.next, mix: 0 });
    }
    mood.blink -= still ? 0 : dt;
    const shut = mood.blink < 0 && mood.blinks && mood.now < 0 && mood.next < 0;
    if (shut) eliM.uniforms.uMood.value.set(0, 0, 0);
    else eliM.uniforms.uMood.value.set(mood.now, mood.next, mood.mix);
    if (mood.blink < -0.12) mood.blink = 1.8 + hash1(time) * 3.6;
  };

  // ── One frame ──
  let shine = -1;
  const step = (dt) => {
    time += still ? 0 : dt;
    S.uT.value = time;
    S.uGlow.value = still ? 1 : 1 + noise(time * 2.1, 0) * 0.055 + noise(time * 7, 5) * 0.018;
    for (const j of [...jobs]) {
      j.t += dt * hurried;
      const k = Math.min(1, j.t / j.seconds);
      j.step(j.ease(k));
      if (k >= 1) {
        jobs.delete(j);
        j.done();
      }
    }
    if (!jobs.size) hurried = 1;
    point.x += (point.tx - point.x) * (1 - Math.exp(-dt * 5));
    point.y += (point.ty - point.y) * (1 - Math.exp(-dt * 5));
    moveBox(dt);
    moveTassel(dt);
    moveTies(time, dt);
    moveStands(dt);
    if (!still) guest?.step(dt);
    moveMood(dt);
    placeCamera(time);
    cell(face.now, armeM.uniforms.uCellA.value, time);
    if (face.next) cell(face.next, armeM.uniforms.uCellB.value, time);
    armeM.uniforms.uMix.value = face.mix;
    // light slides over the two acrylic stands now and then
    if (!still) {
      shine = (time % 7.5) - 1;
      eliM.uniforms.uShine.value = shine > 0 && shine < 1.9 ? shine : 0;
      armeM.uniforms.uShine.value = shine > 0.5 && shine < 2.2 ? shine - 0.35 : 0;
    }
    if (drawer.group) {
      drawer.group.position.z = CABINET.front + DRAWER.pull * drawer.pull;
      drawer.group.visible = drawer.pull > 0.001;
      if (paper.out) {
        const z = drawer.group.position.z - 0.024;
        strip.visible = z > CABINET.front + 0.003;
        strip.position.set(paper.x, paper.y + 0.004 + paper.up * (0.030 + (still ? 0 : Math.sin(time * 2.1) * 0.0011)), z);
        strip.rotation.set(0, paper.up * (0.10 + (still ? 0 : Math.sin(time * 1.3) * 0.03)), 0);
      }
      frontM.uniforms.uHole.value.z = drawer.pull > 0.001 ? 1 : 0;
    }
    if (book.cover) {
      book.cover.rotation.y = -book.open * 2.05;
      book.leaves.forEach((l) => { l.visible = book.open > 0.001; });
    }
  };

  // ── The loop: full speed while something happens, half speed at rest, asleep when nobody looks ──
  let raf = 0;
  let last = 0;
  let awake = true;
  let shown = false;
  let quality = 1;
  const applySize = () => {
    R.setPixelRatio(film ? 1 : Math.min(window.devicePixelRatio || 1, 2) * pace.skala * quality);
    R.setSize(W, H, false);
  };
  const lively = () => jobs.size > 0 || shake.on || shake.burst > 0 || grab.on || shake.amp > 0.01 || Math.abs(box.vx) + Math.abs(box.vy) > 0.004 || Math.abs(pluck.v) > 0.002 || point.live > 0
    || Math.abs(rock.ve) + Math.abs(rock.va) > 0.03 || mood.next !== mood.now || Boolean(guest?.busy);
  const draw = () => {
    R.render(scene, cam);
    dirty = false;
    if (shown) return;
    shown = true;
    on.shown?.();
  };
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const gap = (now - last) / 1000;
    const busy = lively();
    if (still ? !dirty && !busy : !busy && gap < 0.03) return;
    last = now;
    const dt = clamp(gap, 0.001, 0.05);
    point.live = Math.max(0, point.live - dt);
    step(dt);
    if (busy && shown && pace.catat(gap)) applySize();
    draw();
  };
  const start = () => {
    if (raf || gone || !awake || film) return;
    last = performance.now() - 16;
    raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const lost = (e) => {
    e.preventDefault();
    stop();
    on.lost?.();
  };
  canvas.addEventListener('webglcontextlost', lost);

  const say2 = async (name, v, after) => {
    await wait(after);
    say(name, v);
  };

  // ── Steps ──
  const boxHome = (seconds) => {
    const f = { ...box };
    return play(seconds, (k) => {
      ['x', 'y', 'z', 'roll', 'pitch', 'yaw', 'stick'].forEach((n) => { box[n] = lerp(f[n], 0, k); });
    }, EASE.glide);
  };
  /** The drawer slides shut while the camera is still close. */
  const shut = () => {
    const from = drawer.pull;
    return play(0.3, (k) => { drawer.pull = from * (1 - k); });
  };
  const pool = (k) => {
    if (!frontM) return;
    const [x, y] = drawerAt(no || 1);
    const s = smooth(ramp(k, 0.15, 1));
    frontM.uniforms.uNear.value = smooth(ramp(k, 0.1, 0.62));
    frontM.uniforms.uPool.value.set(lerp(CABINET.x0 + 0.04, x, s) + Math.sin(s * PI) * 0.05, lerp(0.38, y + 0.004, s), smooth(ramp(k, 0.3, 1)));
  };
  /** A spot in front of the camera, for the hand-over between the scene and the page. */
  const before = (dist, out) => out.set((view.l + view.r) / 2 * dist, (view.t + view.b) / 2 * dist, -dist).applyQuaternion(cam.quaternion).add(cam.position);

  const api = {
    get ready() { return shown; },
    /** For a film: `dt` seconds further, drawn unless `unseen`. */
    frame(dt, unseen = false) {
      step(dt);
      if (!unseen) draw();
    },
    /** Which of layout.js's arrangements the cord has. */
    shape,
    cabinetReady,
    /** Holding the button: p from 0 to 1. */
    hold(p) {
      shake.on = true;
      shake.p = p;
      dirty = true;
    },
    release() {
      shake.on = false;
      shake.p = 0;
      grab.on = false;
      grab.sum = 0;
    },
    /** Dragging the box itself, in pixels inside the canvas. */
    grab(px, py) {
      under(px, py, 0.03, vB);
      grab.dx = vB.x - box.px;
      grab.dy = vB.y - box.py;
      grab.x = box.px;
      grab.y = Math.max(box.py, 0.012);
      grab.sum = 0;
      grab.on = true;
    },
    drag(px, py) {
      if (!grab.on) return;
      under(px, py, 0.03, vB);
      grab.x = vB.x - grab.dx;
      grab.y = vB.y - grab.dy + 0.012;
    },
    /** One click: the box is lifted and shaken once. */
    tap(p) {
      if (still) {
        say('knock', 0.5 + p * 0.4);
        return;
      }
      if (shake.amp < 0.05) shake.phase = shake.side > 0 ? 0 : PI; // from standing still, start to the other side than last time
      shake.side = -shake.side;
      shake.burst = 0.3;
      shake.p = p;
      box.vy = clamp(box.vy + 0.5, -0.7, 0.8);
    },
    /** A jolt from the phone's motion sensor. */
    jolt(ax, ay) {
      if (Math.hypot(ax, ay) > 5) express(CHEER, 1);
      box.vx = clamp(box.vx + ax * 0.03, -0.7, 0.7);
      box.vy = clamp(box.vy + Math.abs(ay) * 0.018, -0.5, 0.5);
    },
    /** The box is turned over and a stick slides out. */
    async pour() {
      api.release();
      say('lift');
      const f = { ...box };
      await play(0.44, (k) => {
        // up and a little left, so the stick comes out in the middle and Eli stays in view
        box.x = lerp(f.x, -0.034, k);
        box.y = lerp(f.y, 0.088, k);
        box.z = lerp(f.z, 0.1, k);
        box.roll = lerp(f.roll, -2.76, k);
        box.pitch = lerp(f.pitch, 0.34, k);
        box.yaw = lerp(f.yaw, 0.2, k);
      });
      const inside = play(0.36, (k) => { box.slide = Math.sin(k * PI * 5) * 0.0055 * (1 - k * 0.5); }, EASE.line);
      say('knock', 1);
      say2('knock', 0.8, 0.13);
      await wait(0.2);
      say('stick');
      await play(0.36, (k) => { box.stick = k * 0.084; }, EASE.back);
      await inside;
      box.slide = 0;
      await wait(0.28);
    },
    /** From the box to the drawer with the same number, which slides open; the box goes home meanwhile. */
    async toDrawer() {
      if (!(await cabinetReady)) return;
      say('glide');
      const home = boxHome(0.75);
      await Promise.all([go('drawer', 1.15), play(1.15, pool, EASE.line)]);
      await home;
      await api.open();
    },
    /** The drawer slides open and its paper rises: there it waits. */
    async open() {
      const [x, y] = drawerAt(no);
      const from = drawer.pull;
      say('slide');
      Object.assign(paper, { x, y, up: 0, out: 1 });
      strip.material.uniforms.uFade.value = 1;
      strip.scale.set(1, 1, 1);
      await play(0.46, (k) => { drawer.pull = lerp(from, 1, k); }, EASE.out);
      say('paper');
      await play(0.32, (k) => { paper.up = k; }, EASE.out);
    },
    /** The paper comes to the visitor; resolves when the page's own slip should take over. */
    async takePaper() {
      if (!frontM || !strip) return;
      if (!paper.out) await api.open();
      say('paper');
      const p0 = strip.position.clone();
      paper.out = 0;
      strip.visible = true;
      const fly = play(0.46, (k) => {
        before(0.115, vB);
        strip.position.lerpVectors(p0, vB, k);
        strip.position.y += Math.sin(k * PI) * 0.012;
        strip.quaternion.slerpQuaternions(q1.setFromAxisAngle(UP, 0.12), cam.quaternion, k);
        strip.material.uniforms.uFade.value = 1 - smooth(ramp(k, 0.72, 1));
      }, EASE.inOut);
      await Promise.race([fly, wait(0.33)]);
      fly.then(() => { strip.visible = false; });
    },
    /** The slip becomes a knot on the cord. */
    async tie() {
      look.x = slotX(mine);
      clearCord(look.x, 0.04);
      say('glide');
      const fold = play(0.78, (k) => {
        if (!strip) return;
        strip.visible = true;
        const u = strip.material.uniforms;
        u.uFade.value = smooth(ramp(k, 0, 0.25));
        before(0.16, vB);
        vA.set(look.x, cordY(look.x) - 0.022, -0.236);
        const s = smooth(ramp(k, 0.3, 0.94));
        strip.position.lerpVectors(vB, vA, s);
        strip.quaternion.slerpQuaternions(cam.quaternion, q1.identity(), s);
        const knot = smooth(ramp(k, 0.86, 1));
        strip.scale.set(lerp(1, 0.3, smooth(ramp(k, 0.1, 0.6))), lerp(1, 1.25, s) * (1 - knot * 0.62), 1);
        strip.position.y += knot * 0.014;
      }, EASE.line);
      await Promise.all([go('cord', 0.78), fold, shut(), play(0.7, (k) => pool(1 - k))]);
      if (strip) strip.visible = false;
      const tie = addMine();
      tie.grow = 0.42;
      pluck.x = tie.x;
      pluck.v = -0.42;
      tie.kick = 0.34;
      say('tie');
      await play(0.34, (k) => { tie.grow = lerp(0.42, 1, k); }, EASE.back);
      await wait(0.5);
      await go('rest', 0.95);
    },
    /** The slip goes between the pages of the book. */
    async keep() {
      if (!book.group) await cabinetReady;
      say('glide');
      const inBook = () => vA.set(BOOK.x - 0.002, 0.064, BOOK.z + 0.018);
      const fly = play(0.74, (k) => {
        if (!strip) return;
        strip.visible = true;
        strip.material.uniforms.uFade.value = smooth(ramp(k, 0, 0.25));
        before(0.17, vB);
        inBook().z += 0.05;
        const s = smooth(ramp(k, 0.3, 1));
        strip.position.lerpVectors(vB, vA, s);
        strip.quaternion.copy(cam.quaternion);
        strip.scale.setScalar(lerp(1, 0.92, s));
      }, EASE.line);
      await Promise.all([go('book', 0.74), fly, shut(), play(0.7, (k) => pool(1 - k))]);
      say('page');
      await play(0.4, (k) => { book.open = k; }, EASE.inOut);
      if (strip) {
        const p0 = strip.position.clone();
        await play(0.3, (k) => {
          strip.position.lerpVectors(p0, inBook(), k);
          strip.rotation.set(-0.28 * k, BOOK.turn * k, 0);
        });
        await play(0.36, (k) => {
          book.open = 1 - k;
          if (k > 0.72) strip.visible = false;
        });
      } else await play(0.36, (k) => { book.open = 1 - k; });
      say('close');
      spark.visible = true;
      spark.position.set(BOOK.x, 0.062, BOOK.z + 0.03);
      play(0.8, (k) => { spark.material.uniforms.uPower.value = Math.sin(k * PI) * 0.5; }, EASE.line).then(() => { spark.visible = false; });
      await wait(0.36);
      await go('rest', 0.95);
    },
    /** The photo from today's drawer joins the others on the cord; the oldest one makes room. */
    async hang(photo) {
      await hung; // on a slow line the older ones may still be on their way
      if (gone || prints.some((p) => p.photo.no === photo.no)) return;
      const p = await addPrint(photo, 0).catch(() => null);
      if (!p) return;
      prints.filter((o) => o !== p).forEach((o) => {
        o.slot++;
        const from = o.x;
        const to = pegs[o.slot];
        if (to === undefined) play(0.3, (k) => { o.grow = 1 - k; }).then(() => unpeg(o));
        else {
          clearFor(o.photo, o.slot, 0.3);
          play(0.5, (k) => { o.x = lerp(from, to, k); });
        }
      });
      clearFor(photo, 0, 0.3);
      await wait(0.25);
      say('tie');
      await peg(p);
    },
    /** Which slots of the cord have room for a photo on this screen. */
    room(list) {
      free = list;
      dirty = true;
    },
    /** Back to the table from wherever the camera is. */
    async home() {
      if (look.to === 'rest' && look.k >= 1) return;
      const p = drawer.pull;
      await Promise.all([go('rest', 0.9), play(0.8, (k) => { pool(1 - k); drawer.pull = p * (1 - k); })]);
    },
    /** Today's drawer again, already open: for reading the slip a second time. */
    async revisit() {
      if (!(await cabinetReady)) return;
      await Promise.all([go('drawer', 0.85), play(0.85, pool, EASE.line), play(0.85, (k) => { drawer.pull = smooth(ramp(k, 0.55, 1)); }, EASE.line)]);
    },
    /** Eli in other clothes (eliLook.js): the light runs down her once and she is changed. */
    async dress({ figure, faces, blinks }) {
      const u = eliM.uniforms;
      changed?.();
      u.uB.value = drawn(figure);
      u.uFacesB.value = drawn(faces);
      changed = () => {
        changed = null;
        [u.uA.value, u.uFacesA.value].forEach((t) => t.dispose());
        u.uA.value = u.uB.value;
        u.uFacesA.value = u.uFacesB.value;
        u.uWipe.value = 0;
        mood.blinks = blinks;
        dirty = true;
      };
      const done = changed;
      if (awake) await play(1.15, (k) => { u.uWipe.value = k; }, EASE.inOut);
      if (gone || changed !== done) return;
      done();
      express(SMILE, 1.8);
      if (awake) rattle(0.5);
      else {
        step(0.001);
        draw();
      }
    },
    /** Eli's face for a while: 'good', 'rare' or 'low'. */
    cheer(kind, seconds = 0) {
      express({ rare: SPARKLE, low: CHEER }[kind] ?? SMILE, seconds);
    },
    /** A tap on Eli: her stand rattles and she smiles. */
    poke() {
      rattle(1.5);
      say('knock', 0.24);
      express(SMILE, 1.7);
    },
    /** A tap on the figure that came by. */
    tapGuest() {
      guest?.tap();
    },
    /** Jump to a state without playing it. */
    async settle(state) {
      jobs.clear(); // whatever was playing is dropped, not finished
      changed?.();
      steady();
      if (state !== 'rest') await cabinetReady;
      Object.assign(box, { x: 0, y: 0, z: 0, roll: 0, pitch: 0, yaw: 0, slide: 0, stick: 0 });
      api.release();
      if (strip) strip.visible = false;
      paper.out = 0;
      book.open = 0;
      drawer.pull = state === 'rest' ? 0 : 1;
      if (state === 'drawer' && strip) {
        const [x, y] = drawerAt(no);
        Object.assign(paper, { x, y, up: 1, out: 1 });
        strip.material.uniforms.uFade.value = 1;
        strip.scale.set(1, 1, 1);
      }
      look.from = look.to = state === 'rest' ? 'rest' : 'drawer';
      look.a = look.b = VIEW[look.to]();
      look.k = 1;
      pool(state === 'rest' ? 0 : 1);
      dirty = true;
    },
    /** Arme changes sticker. */
    async mood(name) {
      if (!STICKERS[name] || face.now === name || face.next === name) return;
      try {
        sheets[name] ??= await pic(`arme-${name}`, A);
      } catch {
        return; // she keeps the sticker she has
      }
      if (gone) return;
      armeM.uniforms.uB.value = sheets[name];
      face.next = name;
      await play(0.35, (k) => { face.mix = k; });
      face.now = name;
      face.next = null;
      face.mix = 0;
      armeM.uniforms.uA.value = sheets[name];
      dirty = true;
    },
    markFound(list) {
      markFound(list);
      dirty = true;
    },
    /** The box hops once, to say what to do. */
    nudge() {
      if (still || jobs.size || shake.on || grab.on) return;
      box.vy = 0.34;
      box.vx = 0.3;
      say2('knock', 0.3, 0.05);
    },
    /** Mouse, −1 to 1 on both axes. */
    look(x, y) {
      point.tx = clamp(x, -1, 1);
      point.ty = clamp(y, -1, 1);
      point.live = 0.8;
    },
    hurry() {
      if (jobs.size) hurried = 2.6;
    },
    /** Behind the slip the scene is only a backdrop: one soft last frame, then it sleeps. */
    sleep(yes) {
      quality = yes ? 0.5 : 1;
      applySize();
      dirty = true;
      awake = !yes;
      if (yes) {
        stop();
        step(0.016);
        draw();
      } else start();
    },
    pause(yes) {
      if (yes) stop();
      else start();
    },
    calm(yes) {
      still = yes;
      petals.visible = !yes;
      dirty = true;
      if (yes) {
        guest?.sit();
        jobs.forEach((j) => { j.step(1); j.done(); });
        jobs.clear();
      }
    },
    resize(w, h) {
      if (!w || !h || (w === W && h === H)) return;
      W = w;
      H = h;
      look.a = VIEW[look.from]();
      look.b = VIEW[look.to]();
      placeEli();
      guest?.sit();
      applySize();
      dirty = true;
      if (!raf && shown) {
        step(0.001);
        draw();
      }
    },
    dispose() {
      if (gone) return;
      gone = true;
      stop();
      canvas.removeEventListener('webglcontextlost', lost);
      jobs.clear();
      scene.traverse((o) => {
        o.geometry?.dispose();
        const m = o.material;
        if (!m) return;
        Object.values(m.uniforms || {}).forEach((u) => u.value?.isTexture && u.value.dispose());
        m.dispose();
      });
      Object.values(sheets).forEach((t) => t.dispose());
      R.dispose();
      R.forceContextLoss();
    },
  };

  applySize();
  // everything on this screen is here before the picture is swapped
  if (wide()) await cabinetReady.catch(() => false);
  await R.compileAsync(scene, cam).catch(() => {});
  if (signal?.aborted) {
    api.dispose();
    return null;
  }
  hung = Promise.all(photos.map(async (photo, i) => {
    const p = await addPrint(photo, i).catch(() => null); // a photo that does not arrive leaves its place empty
    if (p) peg(p);
  }));
  // its figure comes by a moment after everything else, unless the visitor is already reading
  if (visitor) {
    Promise.all([pic(`figure/${visitor}`, A), at === 'rest' && !still ? wait(1.1) : null]).then(([picture]) => {
      if (gone) return;
      guest = makeGuest({ S, put, id: visitor, picture, size: () => [W, H], say, there: () => on.guest?.() });
      if (at === 'rest' && awake && !still) guest.come();
      else on.guest?.();
      dirty = true;
    }).catch(() => {}); // the table does without
  }
  if (at !== 'rest') {
    // a visitor who left with the slip open: the scene is its backdrop, one frame is enough
    await api.settle(at);
    api.sleep(true);
  } else start();
  return api;
}
