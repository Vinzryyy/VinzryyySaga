/* Gerbang diorama for the revamp concept.
   Left half: the Town as it is built today (raw primitives, flat colour,
   no shadows, square particles). Right half: the concept (hand-made
   shapes, one low sun + real sky, soft shadows, materials with noise,
   dirt and roughness variation, round dust). Same layout, same camera:
   eye level 1.6 m, 22 mm lens (57 deg vertical). Drag to compare. */
{
  const fig = document.getElementById('study');
  const note = fig.querySelector('.note');
  const range = document.getElementById('split');
  let split = 0.5;
  let requestDraw = () => {};

  const setSplit = (v) => {
    const c = Math.min(96, Math.max(4, v));
    range.value = String(Math.round(c));
    fig.style.setProperty('--s', c + '%');
    split = c / 100;
    requestDraw();
  };
  let dragging = false;
  const fromX = (x) => {
    const r = fig.getBoundingClientRect();
    setSplit(((x - r.left) / r.width) * 100);
  };
  fig.addEventListener('pointerdown', (e) => { dragging = true; fig.setPointerCapture(e.pointerId); fromX(e.clientX); });
  fig.addEventListener('pointermove', (e) => { if (dragging) fromX(e.clientX); });
  fig.addEventListener('pointerup', () => { dragging = false; });
  fig.addEventListener('pointercancel', () => { dragging = false; });
  range.addEventListener('input', () => setSplit(Number(range.value)));

  function build(T, renderer) {
    const small = Math.min(innerWidth, innerHeight) < 600;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const V = T.Vector3;
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const n3 = (x, y, z) => Math.sin(x * 1.7 + y * 3.1) * Math.cos(y * 1.3 + z * 2.3) * Math.sin(z * 1.9 + x * 0.7);
    const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const height = (x, z) => {
      const f = sstep(1.3, 2.6, Math.abs(x));
      return (0.22 * n3(x * 0.23, 0.5, z * 0.23) + 0.07 * n3(x * 0.9, 1.3, z * 0.9)) * f - (1 - f) * 0.02;
    };
    const pv = new V(), sv = new V(), m4 = new T.Matrix4(), q = new T.Quaternion(), e3 = new T.Euler(), tmp = new T.Color();

    const cam = new T.PerspectiveCamera(57, 1, 0.1, 220);
    const look = new V(0, 2.15, -4);
    cam.position.set(0, 1.6, 9);
    cam.lookAt(look);

    /* Concept material: world-space value noise on colour, dirt in the
       crevices of the noise, and roughness that follows both. The fine
       grain fades out where it would shimmer (fwidth). */
    const NOISE = `
      varying vec3 vWp;
      float hsh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float vn(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hsh(i), hsh(i + vec3(1,0,0)), f.x), mix(hsh(i + vec3(0,1,0)), hsh(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hsh(i + vec3(0,0,1)), hsh(i + vec3(1,0,1)), f.x), mix(hsh(i + vec3(0,1,1)), hsh(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ return vn(p) * 0.5 + vn(p * 2.03 + 7.1) * 0.3 + vn(p * 4.1 + 3.3) * 0.2; }
    `;
    const mat = (color, o = {}) => {
      const m = new T.MeshStandardMaterial({
        color, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, vertexColors: !!o.vc,
        emissive: o.em || '#000000', emissiveIntensity: o.ei ?? 1,
      });
      const amp = o.amp ?? 0.18, dirt = o.dirt ?? 0.35, sc = o.sc ?? 1;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uN = { value: new V(amp, dirt, sc) };
        sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
          vec4 wq = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wq = instanceMatrix * wq;
          #endif
          vWp = (modelMatrix * wq).xyz;`);
        sh.fragmentShader = 'uniform vec3 uN;\n' + NOISE + sh.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
            float nB = fbm(vWp * 0.9 * uN.z);
            float nG = vn(vWp * 11.0 * uN.z);
            nG = mix(nG, 0.5, smoothstep(0.4, 1.2, length(fwidth(vWp * 11.0 * uN.z))));
            diffuseColor.rgb *= 1.0 + (nB - 0.5) * 2.0 * uN.x + (nG - 0.5) * 0.5 * uN.x;
            float dirtM = smoothstep(0.58, 0.85, nB) * uN.y;
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.78, 0.7, 0.6), dirtM);`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
            roughnessFactor = clamp(roughnessFactor + (nB - 0.5) * 0.35 + dirtM * 0.15, 0.08, 1.0);`);
      };
      return m;
    };

    /* Rounded box: grid vertices pushed onto a box with radius r, with
       exact normals, so every beam has a soft edge instead of a CG corner. */
    const rbox = (w, h, d, r, sx = 2, sy = 2, sz = 2) => {
      const g = new T.BoxGeometry(w, h, d, sx, sy, sz);
      const p = g.attributes.position, n = g.attributes.normal, c = new V();
      const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
      for (let i = 0; i < p.count; i++) {
        pv.fromBufferAttribute(p, i);
        c.set(Math.min(hw, Math.max(-hw, pv.x)), Math.min(hh, Math.max(-hh, pv.y)), Math.min(hd, Math.max(-hd, pv.z)));
        pv.sub(c).setLength(r);
        n.setXYZ(i, pv.x / r, pv.y / r, pv.z / r);
        pv.add(c);
        p.setXYZ(i, pv.x, pv.y, pv.z);
      }
      return g;
    };
    const bend = (g, k) => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + k * (p.getX(i) / 3.3) ** 2);
      return g;
    };
    /* Tapered, slightly lumpy tube along a curve: trunks and branches. */
    const tube = (pts, r0, r1, seg = 20, rad = 8) => {
      const curve = new T.CatmullRomCurve3(pts);
      const g = new T.TubeGeometry(curve, seg, 1, rad, false);
      const p = g.attributes.position, c = new V();
      for (let i = 0; i < p.count; i++) {
        const ring = Math.floor(i / (rad + 1)), j = i % (rad + 1), t = ring / seg;
        curve.getPointAt(t, c);
        const k = (r0 + (r1 - r0) * t) * (1 + 0.1 * Math.sin((j / rad) * 6.2832 * 3 + ring * 0.8));
        pv.fromBufferAttribute(p, i).sub(c).multiplyScalar(k).add(c);
        p.setXYZ(i, pv.x, pv.y, pv.z);
      }
      return g;
    };
    /* Foliage clump: a sphere pushed in and out by noise. */
    const blob = (r, sd) => {
      const g = new T.SphereGeometry(r, 22, 16), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        pv.fromBufferAttribute(p, i);
        const k = 1 + 0.16 * n3((pv.x / r) * 1.6 + sd, (pv.y / r) * 1.6, (pv.z / r) * 1.6);
        p.setXYZ(i, pv.x * k, pv.y * k * 0.85, pv.z * k);
      }
      g.computeVertexNormals();
      return g;
    };
    const dustGeo = (count) => {
      const a = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) { a[i * 3] = (rnd() - 0.5) * 14; a[i * 3 + 1] = rnd() * 4.5; a[i * 3 + 2] = 6 - rnd() * 16; }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(a, 3));
      return g;
    };
    const TREES = [[-4.2, -1.5, 1.15], [4.6, -6, 1.0], [-7.5, -9, 1.3], [6.8, 2.5, 0.95]];

    /* ---------- Sekarang: built the way the Town is built today ---------- */
    const before = new T.Scene();
    before.background = new T.Color('#4a3a2f');
    before.fog = new T.Fog('#4a3a2f', 12, 42);
    before.add(new T.AmbientLight('#ffe0b8', 1.1));
    const bSun = new T.DirectionalLight('#ffe6c8', 1.0);
    bSun.position.set(6, 10, 4);
    before.add(bSun);
    const flat = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.9 });
    const addB = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); before.add(o); return o; };
    addB(new T.PlaneGeometry(90, 90), flat('#5e4b3b'), 0, 0, 0).rotation.x = -Math.PI / 2;
    addB(new T.BoxGeometry(2.4, 0.02, 24), flat('#77614d'), 0, 0.01, -2);
    const darkWood = flat('#2e231c');
    for (const sx of [-1, 1]) addB(new T.BoxGeometry(0.5, 4.2, 0.5), darkWood, sx * 1.85, 2.1, -3);
    addB(new T.BoxGeometry(6.4, 0.4, 0.5), darkWood, 0, 4.35, -3);
    addB(new T.BoxGeometry(5.0, 0.28, 0.3), darkWood, 0, 3.3, -3);
    for (const [x, z, s] of TREES) {
      addB(new T.CylinderGeometry(0.15 * s, 0.15 * s, 2.2 * s, 8), flat('#4b3a2c'), x, 1.1 * s, z);
      addB(new T.SphereGeometry(1.1 * s, 16, 12), flat('#56703f'), x, 2.6 * s, z);
    }
    addB(new T.BoxGeometry(0.12, 3, 0.12), darkWood, 2.4, 1.5, 1.2);
    addB(new T.BoxGeometry(0.35, 0.35, 0.35), darkWood, 2.25, 3.1, 1.2);
    addB(new T.CircleGeometry(2.4, 40), new T.MeshBasicMaterial({ color: '#f3c49a', fog: false }), 6, 7, -30);
    addB(new T.RingGeometry(2.6, 3.6, 40), new T.MeshBasicMaterial({ color: '#b98a6a', fog: false, transparent: true, opacity: 0.5 }), 6, 7, -30.01);
    const bDust = new T.Points(dustGeo(220), new T.PointsMaterial({ color: '#f4e8c8', size: 0.09, transparent: true, opacity: 0.6, depthWrite: false }));
    before.add(bDust);

    /* ---------- Konsep ---------- */
    const after = new T.Scene();
    const sunDir = new V(0.45, 0.3, -0.84).normalize();
    after.fog = new T.Fog('#d7a483', 14, 75);
    const skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: {
        sunDir: { value: sunDir },
        top: { value: new T.Color('#3a3253') }, mid: { value: new T.Color('#b98a8f') }, hor: { value: new T.Color('#f4b47c') },
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 sunDir; uniform vec3 top; uniform vec3 mid; uniform vec3 hor; varying vec3 vDir;
        void main(){
          float h = vDir.y;
          vec3 c = mix(hor, mid, smoothstep(0.0, 0.2, h));
          c = mix(c, top, smoothstep(0.2, 0.8, h));
          c = mix(c, hor * 0.85, smoothstep(0.0, -0.25, h));
          float s = max(dot(normalize(vDir), sunDir), 0.0);
          c += vec3(1.0, 0.72, 0.45) * (pow(s, 600.0) * 6.0 + pow(s, 12.0) * 0.35);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    after.add(new T.Mesh(new T.SphereGeometry(150, 32, 16), skyMat));
    const envScene = new T.Scene();
    envScene.add(new T.Mesh(new T.SphereGeometry(150, 32, 16), skyMat));
    const pmrem = new T.PMREMGenerator(renderer);
    after.environment = pmrem.fromScene(envScene, 0.02, 0.1, 400).texture;
    pmrem.dispose();

    after.add(new T.HemisphereLight('#c9c0e0', '#5c4630', 0.45));
    const sun = new T.DirectionalLight('#ffc48a', 3.2);
    sun.position.copy(sunDir).multiplyScalar(40).add(new V(0, 0, -2));
    sun.target.position.set(0, 0, -2);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 5, far: 80 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    after.add(sun, sun.target);

    const add = (geo, m, x, y, z, parent = after, cast = true) => {
      const o = new T.Mesh(geo, m);
      o.position.set(x, y, z);
      o.castShadow = cast;
      o.receiveShadow = true;
      parent.add(o);
      return o;
    };

    // Ground: gentle relief, a dirt path whose edge wanders into the grass.
    const seg = small ? 110 : 180;
    const gGeo = new T.PlaneGeometry(90, 90, seg, seg);
    gGeo.rotateX(-Math.PI / 2);
    const gp = gGeo.attributes.position, cols = new Float32Array(gp.count * 3);
    const grass = new T.Color('#6f7f45'), grass2 = new T.Color('#8c8a4e'), dirt = new T.Color('#a8865f');
    for (let i = 0; i < gp.count; i++) {
      const x = gp.getX(i), z = gp.getZ(i);
      gp.setY(i, height(x, z));
      const edge = sstep(1.0, 2.1, Math.abs(x) + 0.45 * n3(x * 1.3, 0, z * 1.1));
      tmp.copy(grass).lerp(grass2, 0.5 + 0.5 * n3(x * 0.4, 2, z * 0.4)).lerp(dirt, 1 - edge);
      cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
    }
    gGeo.setAttribute('color', new T.BufferAttribute(cols, 3));
    gGeo.computeVertexNormals();
    add(gGeo, mat('#ffffff', { vc: true, rough: 0.95, amp: 0.16, dirt: 0.4 }), 0, 0, 0, after, false);

    // Stepping stones through the gate.
    const stoneGeo = new T.DodecahedronGeometry(0.3, 1);
    stoneGeo.scale(1, 0.32, 0.85);
    const stones = new T.InstancedMesh(stoneGeo, mat('#ffffff', { rough: 0.9, amp: 0.25, dirt: 0.5, sc: 2 }), 26);
    for (let i = 0; i < 26; i++) {
      const z = 8 - i * 0.62 + (rnd() - 0.5) * 0.2, x = (i % 2 ? 0.45 : -0.45) + (rnd() - 0.5) * 0.35;
      e3.set((rnd() - 0.5) * 0.1, rnd() * 6.28, (rnd() - 0.5) * 0.1);
      const s = 0.8 + rnd() * 0.5;
      stones.setMatrixAt(i, m4.compose(pv.set(x, height(x, z) + 0.015, z), q.setFromEuler(e3), sv.set(s, s, s)));
      stones.setColorAt(i, tmp.set('#9b958b').offsetHSL(0, 0, (rnd() - 0.5) * 0.12));
    }
    stones.castShadow = true;
    stones.receiveShadow = true;
    after.add(stones);

    // Grass and flowers, instanced, never on the path.
    const bladeGeo = new T.ConeGeometry(0.045, 0.3, 3, 1);
    bladeGeo.translate(0, 0.15, 0);
    const N = small ? 1300 : 3000;
    const blades = new T.InstancedMesh(bladeGeo, mat('#ffffff', { rough: 0.9, amp: 0.12, dirt: 0.2 }), N);
    const gc = ['#5f7f34', '#748f3d', '#8d9a48', '#56732f'];
    for (let i = 0; i < N; i++) {
      let x, z;
      do { x = (rnd() - 0.5) * 24; z = 9 - rnd() * 21; } while (Math.abs(x) < 1.6 + rnd() * 0.5);
      e3.set((rnd() - 0.5) * 0.5, rnd() * 6.28, (rnd() - 0.5) * 0.5);
      const s = 0.6 + rnd() * 0.9;
      blades.setMatrixAt(i, m4.compose(pv.set(x, height(x, z), z), q.setFromEuler(e3), sv.set(s, s * (0.8 + rnd() * 0.6), s)));
      blades.setColorAt(i, tmp.set(gc[i % 4]));
    }
    blades.receiveShadow = true;
    after.add(blades);
    const flowers = new T.InstancedMesh(new T.SphereGeometry(0.05, 8, 6), mat('#ffffff', { rough: 0.7, amp: 0.1 }), 90);
    const fc = ['#f6d3cf', '#f2b6b0', '#fbeee6', '#f3c86a'];
    for (let i = 0; i < 90; i++) {
      let x, z;
      do { x = (rnd() - 0.5) * 16; z = 6 - rnd() * 14; } while (Math.abs(x) < 1.5);
      const s = 0.8 + rnd() * 0.7;
      flowers.setMatrixAt(i, m4.compose(pv.set(x, height(x, z) + 0.3 + rnd() * 0.12, z), q.identity(), sv.set(s, s, s)));
      flowers.setColorAt(i, tmp.set(fc[i % 4]));
    }
    after.add(flowers);

    // The gate: tapered posts leaning in, stone bases, a top beam whose ends lift, rope and paper.
    const gate = new T.Group();
    gate.position.set(0, height(0, -3), -3);
    after.add(gate);
    const red = mat('#8a3a28', { rough: 0.72, amp: 0.22, dirt: 0.55 });
    const ink = mat('#2a2220', { rough: 0.6, amp: 0.15, dirt: 0.3 });
    const stoneM = mat('#8f877c', { rough: 0.92, amp: 0.25, dirt: 0.5, sc: 1.5 });
    for (const sx of [-1, 1]) {
      add(new T.CylinderGeometry(0.19, 0.25, 4.1, 20, 4), red, sx * 1.85, 2.3, 0, gate).rotation.z = sx * 0.022;
      add(rbox(0.74, 0.44, 0.74, 0.07), stoneM, sx * 1.85, 0.22, 0, gate);
      add(rbox(0.52, 0.16, 0.52, 0.05), ink, sx * 1.85, 0.5, 0, gate);
    }
    add(rbox(5.1, 0.26, 0.24, 0.04, 16, 2, 2), red, 0, 3.35, 0, gate);
    add(bend(rbox(6.6, 0.3, 0.44, 0.06, 24, 2, 2), 0.26), red, 0, 4.18, 0, gate);
    add(bend(rbox(6.9, 0.13, 0.52, 0.05, 24, 1, 2), 0.28), ink, 0, 4.4, 0, gate);
    add(rbox(0.24, 0.8, 0.2, 0.03), red, 0, 3.78, 0, gate);
    add(rbox(0.6, 0.62, 0.07, 0.03), ink, 0, 3.8, 0.13, gate);
    const rope = new T.CatmullRomCurve3([new V(-1.66, 2.95, 0.05), new V(0, 2.72, 0.12), new V(1.66, 2.95, 0.05)]);
    add(new T.TubeGeometry(rope, 40, 0.055, 8, false), mat('#cdb88a', { rough: 0.95, amp: 0.2 }), 0, 0, 0, gate);
    const paper = mat('#f1ece2', { rough: 0.8, amp: 0.06, dirt: 0.1 });
    for (const x of [-0.85, 0, 0.85]) add(new T.BoxGeometry(0.1, 0.34, 0.01), paper, x, 2.55 + Math.abs(x) * 0.08, 0.12, gate).rotation.z = (rnd() - 0.5) * 0.3;

    // Apricot trees: tapered bent trunks, branches, clumps of blossom, a few fruits.
    const bark = mat('#5a4335', { rough: 0.95, amp: 0.25, dirt: 0.4, sc: 2 });
    const bloom = ['#f3c6c0', '#f7dcd3', '#ecb2ab', '#f9e9e2'].map((c) => mat(c, { rough: 0.8, amp: 0.14, dirt: 0.1 }));
    const leaf = mat('#869c55', { rough: 0.85, amp: 0.2 });
    const fruitGeo = new T.SphereGeometry(0.07, 10, 8);
    const fruit = mat('#ef8a3a', { rough: 0.55, amp: 0.1, em: '#5a2200', ei: 0.4 });
    const sway = [];
    for (const [x, z, s] of TREES) {
      const g = new T.Group();
      g.position.set(x, height(x, z) - 0.05, z);
      g.scale.setScalar(s);
      g.rotation.y = rnd() * 6.28;
      after.add(g);
      const l = (rnd() - 0.5) * 0.5;
      const top = new V(l, 2.25, 0.05);
      add(tube([new V(0, 0, 0), new V(l * 0.25, 0.8, 0.12), new V(l * 0.6, 1.6, -0.05), top], 0.21, 0.08), bark, 0, 0, 0, g);
      const crown = new T.Group();
      crown.position.copy(top);
      g.add(crown);
      sway.push(crown);
      for (let b = 0; b < 4; b++) {
        const a = (b / 4) * 6.28 + rnd();
        const end = new V(Math.cos(a) * 0.95, 0.55 + rnd() * 0.4, Math.sin(a) * 0.95);
        add(tube([new V(0, -0.35, 0), end.clone().multiplyScalar(0.5).add(new V(0, 0.05, 0)), end], 0.075, 0.025, 10, 6), bark, 0, 0, 0, crown);
      }
      for (let k = 0; k < 9; k++) {
        const a = rnd() * 6.28, r = 0.35 + rnd() * 0.75;
        add(blob(0.45 + rnd() * 0.35, k + x), rnd() < 0.18 ? leaf : bloom[k % 4], Math.cos(a) * r, 0.55 + rnd() * 0.55, Math.sin(a) * r, crown);
      }
      for (let f = 0; f < 6; f++) {
        const a = rnd() * 6.28;
        add(fruitGeo, fruit, Math.cos(a) * 0.85, 0.35 + rnd() * 0.4, Math.sin(a) * 0.85, crown);
      }
    }

    // Street lamp with a lit lantern, and a stone lantern by the gate.
    const iron = mat('#2c2a2e', { rough: 0.5, metal: 0.6, amp: 0.15, dirt: 0.4 });
    const glass = new T.MeshStandardMaterial({ color: '#ffe2b0', emissive: '#ffb45e', emissiveIntensity: 2.4, roughness: 0.3 });
    const lamp = new T.Group();
    lamp.position.set(2.45, height(2.45, 1.2), 1.2);
    lamp.rotation.y = Math.PI;
    after.add(lamp);
    add(rbox(0.34, 0.3, 0.34, 0.05), iron, 0, 0.15, 0, lamp);
    add(new T.CylinderGeometry(0.045, 0.07, 3.0, 12), iron, 0, 1.75, 0, lamp);
    add(new T.TubeGeometry(new T.CatmullRomCurve3([new V(0, 3.15, 0), new V(0.25, 3.32, 0), new V(0.52, 3.2, 0)]), 16, 0.025, 6), iron, 0, 0, 0, lamp);
    add(new T.CylinderGeometry(0.15, 0.11, 0.34, 6), glass, 0.52, 2.95, 0, lamp, false);
    add(new T.ConeGeometry(0.22, 0.16, 6), iron, 0.52, 3.2, 0, lamp);
    const bulb = new T.PointLight('#ffb36a', 5, 7, 2);
    bulb.position.set(0.52, 2.92, 0);
    lamp.add(bulb);
    const toro = new T.Group();
    toro.position.set(-3.0, height(-3, -1.4), -1.4);
    toro.rotation.y = 0.3;
    after.add(toro);
    add(rbox(0.55, 0.18, 0.55, 0.05), stoneM, 0, 0.09, 0, toro);
    add(new T.CylinderGeometry(0.11, 0.14, 0.62, 10), stoneM, 0, 0.49, 0, toro);
    add(rbox(0.58, 0.12, 0.58, 0.04), stoneM, 0, 0.86, 0, toro);
    add(rbox(0.36, 0.34, 0.36, 0.04), stoneM, 0, 1.09, 0, toro);
    add(new T.BoxGeometry(0.2, 0.18, 0.37), glass, 0, 1.1, 0, toro, false);
    add(new T.ConeGeometry(0.48, 0.3, 4), stoneM, 0, 1.41, 0, toro).rotation.y = Math.PI / 4;
    add(new T.SphereGeometry(0.07, 10, 8), stoneM, 0, 1.6, 0, toro);

    // Depth: hills and a far tree line that the warm haze swallows.
    const hillM = mat('#6f7148', { rough: 1, amp: 0.15 });
    for (const [x, z, r] of [[-28, -48, 18], [6, -60, 26], [34, -46, 16], [-6, -38, 10]]) add(new T.SphereGeometry(r, 28, 14), hillM, x, -r * 0.82, z, after, false);
    const far = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), mat('#ffffff', { rough: 0.9, amp: 0.2 }), 50);
    const farC = ['#76835a', '#86906a', '#e0b4ad', '#8f9868'];
    for (let i = 0; i < 50; i++) {
      let x;
      do { x = (rnd() - 0.5) * 70; } while (Math.abs(x) < 3);
      const z = -24 - rnd() * 16, s = 1.4 + rnd() * 1.2;
      far.setMatrixAt(i, m4.compose(pv.set(x, height(x, z) + 1.4 * s, z), q.identity(), sv.set(s, s * 1.1, s)));
      far.setColorAt(i, tmp.set(farC[i % 4]));
    }
    after.add(far);

    // Dust in the low sun: round, soft, glowing.
    const dc = document.createElement('canvas');
    dc.width = dc.height = 64;
    const dx = dc.getContext('2d');
    const grd = dx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(255,255,255,.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    dx.fillStyle = grd;
    dx.fillRect(0, 0, 64, 64);
    const dotTex = new T.CanvasTexture(dc);
    dotTex.colorSpace = T.SRGBColorSpace;
    const aDust = new T.Points(dustGeo(small ? 160 : 280), new T.PointsMaterial({
      color: '#ffd9a8', size: 0.07, map: dotTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.85,
    }));
    after.add(aDust);

    /* ---------- Rendering: one camera, two scenes, split by a scissor ---------- */
    const size = () => {
      renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
      renderer.setSize(fig.clientWidth, fig.clientHeight, false);
      cam.aspect = fig.clientWidth / Math.max(1, fig.clientHeight);
      cam.updateProjectionMatrix();
    };
    const draw = () => {
      const W = fig.clientWidth, H = fig.clientHeight, x = Math.round(W * split);
      renderer.setScissorTest(true);
      renderer.setViewport(0, 0, W, H);
      renderer.setScissor(0, 0, x, H);
      renderer.toneMappingExposure = 1.3;
      renderer.render(before, cam);
      renderer.setScissor(x, 0, W - x, H);
      renderer.toneMappingExposure = 0.95;
      renderer.render(after, cam);
    };
    const drift = (attr, dt, t) => {
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) + dt * (0.06 + (i % 7) * 0.01);
        if (y > 4.6) y = 0.1;
        attr.setY(i, y);
        attr.setX(i, attr.getX(i) + Math.sin(t * 0.7 + i) * dt * 0.03);
      }
      attr.needsUpdate = true;
    };
    const dustA = aDust.geometry.attributes.position, dustB = bDust.geometry.attributes.position;
    let running = false, raf = 0, last = 0, t = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      t += dt;
      cam.position.x = Math.sin(t * 0.12) * 0.55;
      cam.position.y = 1.6 + Math.sin(t * 0.21) * 0.025;
      cam.lookAt(look);
      for (let i = 0; i < sway.length; i++) sway[i].rotation.z = Math.sin(t * 0.6 + i) * 0.012;
      drift(dustA, dt, t);
      drift(dustB, dt, t);
      draw();
    };
    const start = () => { if (running || reduce) return; running = true; last = 0; raf = requestAnimationFrame(loop); };
    const halt = () => { running = false; cancelAnimationFrame(raf); };
    requestDraw = () => { if (!running) draw(); };

    size();
    renderer.compile(after, cam);
    draw();
    note.hidden = true;
    const studyResize = new ResizeObserver(() => { size(); draw(); });
    studyResize.observe(fig);
    const studyView = new IntersectionObserver((entries) => { if (entries[0].isIntersecting) start(); else halt(); });
    studyView.observe(fig);
  }

  const T = window.THREE;
  let renderer = null;
  if (!T) {
    note.textContent = 'Diorama butuh three.js dan skripnya tidak termuat. Coba muat ulang halaman.';
  } else {
    try {
      renderer = new T.WebGLRenderer({ canvas: fig.querySelector('canvas'), antialias: true, powerPreference: 'high-performance' });
    } catch {
      note.textContent = 'Browser ini tidak bisa menjalankan WebGL, jadi diorama tidak tampil.';
    }
  }
  if (renderer) {
    try {
      build(T, renderer);
    } catch (err) {
      note.hidden = false;
      note.textContent = 'Diorama gagal dimuat: ' + err.message;
      console.error(err);
    }
  }
}
