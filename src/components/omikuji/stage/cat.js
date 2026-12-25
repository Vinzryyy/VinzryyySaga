/**
 * The black ceramic cat of the 2027 table (data/omikujiOmens.js: a black cat
 * that passes is said to be bad luck). It hops in from the right, sits down at
 * the front edge, jumps when the box lands and can be stroked. Rendered in
 * Blender in this table's own light; one flat picture is enough at its size.
 */

import { PlaneGeometry } from 'three';
import { CAT, EYE, catAt, windowFor } from './layout.js';
import { paperMaterial, shadeMaterial } from './shaders.js';

const HOP = 0.27; // seconds in the air
const REST = 0.05; // and on the ground between two hops

/** put: adds a mesh to the scene. size: the screen's width and height. say: plays a sound. there: called once it sits. */
export function makeCat({ S, put, picture, size, say, there }) {
  const w = CAT.h * CAT.ratio;
  const coat = paperMaterial(S, picture);
  coat.depthWrite = false;
  const shade = put(new PlaneGeometry(0.052, 0.034).rotateX(-Math.PI / 2), shadeMaterial(S), 22);
  const body = put(new PlaneGeometry(w, CAT.h).translate((0.5 - CAT.foot) * w, CAT.h / 2, 0), coat, 23);
  const near = EYE[2] - CAT.z;
  const seat = () => catAt(...size()) * near;
  const cat = { x: seat(), hops: [], t: 0, flat: 0, roll: 0, v: 0, idle: 9 };
  const hop = (dx, h) => cat.hops.push({ dx, h });
  const place = (x, y, lean = 0) => {
    body.position.set(x, y, CAT.z);
    body.scale.set(1 + cat.flat * 0.1, 1 - cat.flat * 0.13, 1);
    body.rotation.z = cat.roll + lean;
    shade.position.set(x + 0.004 + y * 0.3, 0.0006, CAT.z + 0.002);
    shade.material.uniforms.uPower.value = 0.8 / (1 + y * 90);
  };
  place(cat.x, 0);

  return {
    /** From outside the picture, in as many hops as it takes. */
    come() {
      const way = windowFor(...size()).x1 * near + w - seat();
      const n = Math.max(2, Math.round(way / 0.062));
      cat.x = seat() + way;
      for (let i = 0; i < n; i++) hop(-way / n, 0.013);
      cat.hops[n - 1].last = true;
    },
    get busy() { return cat.hops.length > 0 || cat.flat > 0.02 || Math.abs(cat.v) > 0.02; },
    /** Something landed on the table: k from 0 to 1. */
    startle(k) {
      if (!cat.hops.length && k > 0.45) hop(0, 0.007 * k);
    },
    pet() {
      if (cat.hops.length < 2) hop(0, 0.011);
      say('bell');
    },
    step(dt) {
      let y = 0;
      let lean = 0;
      let x = cat.x;
      const h = cat.hops[0];
      if (h) {
        cat.t += dt;
        const k = Math.min(1, cat.t / HOP);
        y = 4 * h.h * k * (1 - k);
        x += h.dx * k;
        lean = h.dx ? Math.sin(k * Math.PI * 2) * 0.13 : 0;
        if (k >= 1 && !h.down) {
          h.down = true;
          cat.flat = 1;
          cat.v += h.dx ? 0.5 : 1.1;
        }
        if (cat.t >= HOP + REST) {
          cat.x += h.dx;
          cat.t = 0;
          cat.hops.shift();
          if (h.last) {
            say('bell');
            there();
          }
        }
      } else if ((cat.idle -= dt) < 0) {
        cat.idle = 7 + Math.random() * 7;
        cat.v += 1.2; // rocks a little, like the ceramic it is
      }
      cat.flat *= Math.exp(-dt * 13);
      const n = Math.max(1, Math.ceil(dt / 0.006));
      for (let i = 0; i < n; i++) {
        cat.v += (-cat.roll * 900 - cat.v * 9) * (dt / n);
        cat.roll += cat.v * (dt / n);
      }
      place(x, y, lean);
    },
    /** Straight to its place: without motion, or when the screen changes. */
    sit() {
      if (cat.hops.some((h) => h.last)) there();
      Object.assign(cat, { x: seat(), hops: [], t: 0, flat: 0, roll: 0, v: 0 });
      place(cat.x, 0);
    },
  };
}
