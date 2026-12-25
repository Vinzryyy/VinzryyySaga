/**
 * A small ceramic figure that comes to the table: the superstition of the day
 * (data/omikujiOmens.js), or the black cat of 2027. It hops in from the
 * right, stands at the front edge, jumps when the box lands and answers a
 * tap. Rendered in Blender in this table's own light; one flat picture is
 * enough at its size.
 */

import { PlaneGeometry } from 'three';
import { FIGURES } from '../figures.js';
import { EYE, GUEST_Z, guestAt, windowFor } from './layout.js';
import { paperMaterial, shadeMaterial } from './shaders.js';

const HOP = 0.27; // seconds in the air
const REST = 0.05; // and on the ground between two hops

/** id: which figure. put: adds a mesh to the scene. size: the screen's width and height. say: plays a sound. there: called once it stands. */
export function makeGuest({ S, put, id, picture, size, say, there }) {
  const [w, h, foot, base] = FIGURES[id];
  const voice = id === 'cat' ? 'bell' : 'china';
  const glaze = paperMaterial(S, picture);
  glaze.depthWrite = false;
  const shade = put(new PlaneGeometry(Math.max(0.034, base * w * 1.8), 0.034).rotateX(-Math.PI / 2), shadeMaterial(S), 22);
  const body = put(new PlaneGeometry(w, h).translate((0.5 - foot) * w, h / 2, 0), glaze, 23);
  const near = EYE[2] - GUEST_Z;
  const seat = () => guestAt(...size(), w) * near;
  const me = { x: seat(), hops: [], t: 0, flat: 0, roll: 0, v: 0, idle: 9 };
  const hop = (dx, up) => me.hops.push({ dx, up });
  const place = (x, y, lean = 0) => {
    const at = x + (foot - 0.5) * w; // x is the middle of the picture; it turns on its feet
    body.position.set(at, y, GUEST_Z);
    body.scale.set(1 + me.flat * 0.1, 1 - me.flat * 0.13, 1);
    body.rotation.z = me.roll + lean;
    shade.position.set(at + 0.004 + y * 0.3, 0.0006, GUEST_Z + 0.002);
    shade.material.uniforms.uPower.value = 0.8 / (1 + y * 90);
  };
  place(me.x, 0);

  return {
    /** From outside the picture, in as many hops as it takes. */
    come() {
      const way = windowFor(...size()).x1 * near + w - seat();
      const n = Math.max(2, Math.round(way / 0.062));
      me.x = seat() + way;
      for (let i = 0; i < n; i++) hop(-way / n, 0.013);
      me.hops[n - 1].last = true;
    },
    get busy() { return me.hops.length > 0 || me.flat > 0.02 || Math.abs(me.v) > 0.02; },
    /** Something landed on the table: k from 0 to 1. */
    startle(k) {
      if (!me.hops.length && k > 0.45) hop(0, 0.007 * k);
    },
    tap() {
      if (me.hops.length < 2) hop(0, 0.011);
      say(voice);
    },
    step(dt) {
      let y = 0;
      let lean = 0;
      let x = me.x;
      const now = me.hops[0];
      if (now) {
        me.t += dt;
        const k = Math.min(1, me.t / HOP);
        y = 4 * now.up * k * (1 - k);
        x += now.dx * k;
        lean = now.dx ? Math.sin(k * Math.PI * 2) * 0.13 : 0;
        if (k >= 1 && !now.down) {
          now.down = true;
          me.flat = 1;
          me.v += now.dx ? 0.5 : 1.1;
        }
        if (me.t >= HOP + REST) {
          me.x += now.dx;
          me.t = 0;
          me.hops.shift();
          if (now.last) {
            say(voice);
            there();
          }
        }
      } else if ((me.idle -= dt) < 0) {
        me.idle = 7 + Math.random() * 7;
        me.v += 1.2; // rocks a little, like the ceramic it is
      }
      me.flat *= Math.exp(-dt * 13);
      const n = Math.max(1, Math.ceil(dt / 0.006));
      for (let i = 0; i < n; i++) {
        me.v += (-me.roll * 900 - me.v * 9) * (dt / n);
        me.roll += me.v * (dt / n);
      }
      place(x, y, lean);
    },
    /** Straight to its place: without motion, or when the screen changes. */
    sit() {
      if (me.hops.some((one) => one.last)) there();
      Object.assign(me, { x: seat(), hops: [], t: 0, flat: 0, roll: 0, v: 0 });
      place(me.x, 0);
    },
  };
}
