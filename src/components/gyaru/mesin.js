/* HP Gyaru Eli (/mini-games/hp-gyaru): HP lipat yang didandani seperti outfit Eli di Jogja. Di tutupnya ada satu permata untuk tiap show teater Eli.
   HP, pita, bulu, dan permatanya dihitung langsung oleh kartu grafis. Foto Eli hanya digunting dan diberi tepi putih, isinya tidak diubah. */
import {
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { buatHP, HP2, permataBesar, TB } from './hp.js';
import { FOTO, LOGO, TULISAN_ELI } from './gambar.js';
import { studio } from './bahan.js';
import { kanvas, tekstur } from '../wrapped/bahan.js';
import { CAHAYA } from '../wrapped/permata.js';
import { papan } from '../wrapped/bentuk.js';
import { ARAH, GLITTER, tulisan } from './tinta.js';
import { kacamata, makeUp, softlens } from './benda.js';

const rad = (d) => (d * Math.PI) / 180;
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
  tanggal = (t) => {
    const [y, m, d] = t.split('-');
    return `${+d} ${BULAN[m - 1]} ${y}`;
  };

// Foto. t: tinggi dalam cm, x: geser ke samping, z: ke depan, r: miring (derajat). Untuk foto peace: di mana dan kapan
const FIG = {
  peace: { t: 9.1, x: -0.45 },
  outfit: { t: 9.3, x: -0.05 },
  dekat: { t: 8.7, x: 0.05 },
  kibas: { t: 8.9, x: -0.55 },
  kedip: { t: 5.7, x: 0.1 },
  geng2: { t: 8.0, x: 0.05, z: -0.1, r: 0, di: 'Semilir Japan Matsuri 3', kapan: 'Mei 2024' },
  geng4: { t: 6.9, x: -1.75, z: -0.02, r: -15, di: 'HUT GTV Amazing 24', kapan: '9 Oktober 2026' },
  geng3: { t: 6.9, x: 1.75, z: 0.02, r: 15, di: 'Cherrypop Festival', kapan: '10 Agustus 2025' },
  geng1: { t: 4.7, x: -1.35, z: 0.1, r: -7, di: 'Car free day Jakarta', kapan: '1 Oktober 2023' },
  geng6: { t: 4.3, x: 1.45, z: 0.14, r: 7, di: 'Don’t Play-Play GenZFest', kapan: '29 November 2025' },
  geng7: { t: 3.0, x: 0.05, z: 0.22, r: -1, di: 'Jakarta Fair', kapan: '25 Juni 2026' },
};
// Babak. kotak: [lebar, tinggi] benda dalam cm yang harus muat di sebelah tulisan; t: titik yang dilihat; az, el: arah kamera; putar: arah HP
const susunBabak = (N) => [
  {
    f: ['peace'],
    lihat: 'Eli menjulurkan peace ke arah kamera. Rambutnya pakai pita macan, telinganya anting hoop besar.',
    judul: ['“gyaruuu', 'giwl is', 'heweee”'],
    t: 'Armeniaca menulis ini waktu Eli sampai di bandara Solo, [6 Desember 2025](https://x.com/armeniaca15/status/1997155597436047761). Tujuh bulan kemudian Eli datang ke Jogja pakai pita macan dan kerah bulu.',
    tombol: 'Cek outfitnya',
    kertas: '#ff5fa8',
    lcd: ['#ffe2ef', '#ff9ccb'],
    jam: '5 Juli 2026',
    pc: { kotak: [9.4, 13.0], t: [0.1, 5.72, 0.4], az: -3, el: 11, putar: 9 },
    hp: { kotak: [7.7, 13.6], t: [0, 4.75, 0.4], az: -2, el: 5, putar: 7 },
  },
  {
    f: ['outfit'],
    lihat: 'Eli melambaikan tangan. Bajunya putih dengan kerah bulu dan ikat pinggang macan.',
    h: '“Outfit check”',
    t: 'Jogja, [5 Juli 2026](https://x.com/armeniaca15/status/2073643209331478919). Tulisan di bajunya: Who do you think you are. HP ini didandani pakai barang yang sama.',
    kertas: '#ffa24a',
    lcd: ['#ffe9c9', '#ffbf6e'],
    jam: '5 Juli 2026',
    pc: { kotak: [11.4, 12.3], t: [0.2, 5.5, 0.4], az: 3, el: 10, putar: -6 },
    hp: { kotak: [8.7, 13.8], t: [0, 4.65, 0.4], az: 0, el: 5, putar: 0 },
  },
  {
    f: ['dekat'],
    lihat: 'Eli menatap lurus ke kamera dari dekat, satu tangannya terangkat.',
    h: '“Dede butuh makan. Tapi, Dede juga butuh softlens. Dede butuh melihat.”',
    t: 'Eli di IDN Live, 22 Desember 2026. Waktu ke Tokyo Idol Festival, Eli sekalian borong softlens.',
    kertas: '#c9a2ff',
    lcd: ['#f1e5ff', '#cfa9ff'],
    jam: '5 Juli 2026',
    benda: 'softlens',
    pc: { kotak: [10.6, 13.0], t: [0.9, 5.6, 0.4], az: 5, el: 13, putar: 6 },
    hp: { kotak: [8.2, 13.9], t: [0.1, 4.6, 0.4], az: 2, el: 6, putar: 5 },
  },
  {
    f: ['kibas'],
    lihat: 'Eli mengangkat mikrofon tinggi, rambut panjangnya terkibas ke samping.',
    h: '“Udah kibas rambut sana-sini, terpelanting itu kacamata ke muka kalian.”',
    t: 'Masih di live yang sama, Eli membayangkan show pakai kacamata.',
    kertas: '#ff5fa8',
    lcd: ['#ffe2ef', '#ff9ccb'],
    jam: '9 Juni 2024',
    benda: 'kacamata',
    pc: { kotak: [9.8, 12.3], t: [0, 5.5, 0.4], az: -7, el: 9, putar: 4 },
    hp: { kotak: [8.4, 13.8], t: [0, 4.65, 0.4], az: -3, el: 5, putar: 3 },
  },
  {
    f: ['kedip'],
    lihat: 'Eli mengedipkan satu mata sambil menunjuk ke kamera, bajunya pink.',
    h: '“Kayaknya aku bisa deh jadi beauty influencer.”',
    t: 'Eli di IDN Live, 24 November 2026. Make up yang dibawa Eli sendiri beratnya [sekitar 3 kilo](https://youtu.be/twGgT1J_GMA?t=1253).',
    kertas: '#ffa07a',
    lcd: ['#ffeadf', '#ffc1a3'],
    jam: '21 Oktober 2026',
    benda: 'makeUp',
    pc: { kotak: [11.0, 12.9], t: [1.0, 5.55, 0.4], az: 6, el: 14, putar: 5 },
    hp: { kotak: [8.6, 13.9], t: [0.2, 4.6, 0.4], az: 3, el: 7, putar: 4 },
  },
  {
    f: ['geng2', 'geng4', 'geng3', 'geng1', 'geng6', 'geng7'],
    lihat: 'Enam foto Eli dari acara yang berbeda, semuanya dengan pose peace.',
    h: 'Peace di mana-mana',
    t: 'Di car free day, di festival, di panggung TV. Sentuh satu foto untuk lihat kapan dan di mana.',
    kertas: '#ff5fa8',
    lcd: ['#ffe2ef', '#ff9ccb'],
    jam: '',
    pc: { kotak: [10.8, 12.9], t: [0, 5.65, 0.4], az: 0, el: 11, putar: 0 },
    hp: { kotak: [9.7, 13.9], t: [0, 4.65, 0.4], az: 0, el: 5, putar: 0 },
  },
  {
    jelajah: 1,
    h: `${N} permata, satu untuk satu show`,
    t: `Sentuh satu permata untuk lihat shownya, atau geser ke samping untuk memutar HP ini. Yang besar itu show ${permataBesar(N)
      .join(', ')
      .replace(/, (\d+)$/, ', dan $1')}.`,
    kertas: '#ff9cc9',
    lcd: ['#ffe2ef', '#ff9ccb'],
    jam: '5 Juli 2026',
    pc: { kotak: [11.6, 11.0], t: [0.95, 1.2, 4.75], az: 0, el: 62, putar: 9 },
    hp: { kotak: [6.6, 12.0], t: [0, 1.2, 5.1], az: 0, el: 66, putar: 0 },
  },
  {
    purikura: 1,
    lihat: 'Eli tertawa lebar sambil melambaikan tangan, di atas panggung di Belitung.',
    h: 'Simpan di balik tutup baterai',
    t: 'Dulu di Jepang, purikura paling rahasia ditempel di balik tutup baterai HP. Tulis sesuatu untuk Eli, lalu tutup.',
    tombol: 'Tutup dan simpan',
    kertas: '#ff5fa8',
    lcd: ['#ffe2ef', '#ff9ccb'],
    jam: '5 Juli 2026',
    pc: { kotak: [10.2, 8.8], t: [0.1, 1.9, 5.45], az: 0, el: 80, putar: 5 },
    hp: { kotak: [5.3, 8.2], t: [0, 1.9, 6.45], az: 0, el: 82, putar: 0 },
  },
];
const PENA = [
  ['Putih', '#fff4fa', '#a1084f'],
  ['Pink', '#ff2f8e', '#ffffff'],
  ['Emas', '#ffcf5c', '#7a3508'],
  ['Toska', '#5ff0e4', '#0b4a66'],
];

/**
 * Menyalakan halamannya di dalam `akar`.
 * data: { show: [[tanggal, nomor setlist, , unit song]], setlist: [nama], lagi: { tgl, setlist } | null } (lib/hpGyaru.js)
 * mulaiDari: babak yang dibuka lebih dulu. mulaiPada: kapan pembukaannya boleh jalan (performance.now).
 * rata: tanpa 3D. saatHilang, saatGagal: kartu grafisnya lepas, atau 3D-nya tidak jadi.
 */
export function bukaGyaru(akar, { data, mulaiDari = 0, mulaiPada = 0, rata = false, saatHilang = () => {}, saatGagal = () => {} }) {
  const SHOW = data.show,
    SETLIST = data.setlist,
    lagi = data.lagi,
    N = SHOW.length,
    B = susunBabak(N);
  const wadah = document.createElement('div');
  wadah.className = 'isi';
  wadah.innerHTML = `<canvas role="img" aria-label="HP lipat berpita macan dan berkerah bulu, penuh permata, dengan foto Eli yang berdiri keluar dari dalamnya"></canvas><div class="gulir" tabindex="0" role="region" aria-label="${B.length} babak, geser ke atas untuk lanjut"></div><ol class="titik"></ol><div class="tanda" aria-live="polite"></div>`;
  akar.append(wadah);
  const $ = (s) => wadah.querySelector(s),
    C = $('canvas'),
    Q = $('.gulir'),
    tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const warnaTema = document.querySelector('meta[name=theme-color]'),
    temaAsal = warnaTema?.content;

  // ---------- membereskan: semua pendengar dan bingkai yang dipasang di sini dilepas lagi
  let mati = false,
    kini = -1,
    bereskan3D = () => {},
    menyusun = Promise.resolve();
  const putus = new AbortController(),
    dengar = (e, n, f) => e.addEventListener(n, f, { signal: putus.signal });
  function berhenti() {
    if (mati) return;
    mati = true;
    putus.abort();
    menyusun.then(bereskan3D);
    wadah.remove();
    if (warnaTema) warnaTema.content = temaAsal;
    akar.classList.remove('tanpa-gl');
    delete akar.dataset.siap;
  }

  // ---------- isi halaman
  const ISENG = 'Halaman iseng buatan penggemar. ';
  const kredit = (b) =>
      b.purikura
        ? `Foto Armeniaca, ${FOTO.dadah.k}. Tulisan tangan Eli dari [cheki 19 Juni 2026](https://x.com/armeniaca15/status/2067975985430155582).`
        : b.f
          ? b.f.length > 1
            ? 'Foto Armeniaca'
            : `Foto Armeniaca, ${FOTO[b.f[0]].k}`
          : '',
    tautan = (t) => t.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  Q.innerHTML = B.map(
    (b, i) =>
      `<section>${b.purikura ? '<div class="kertas" role="img" aria-label="Purikura Eli. Geser di sini untuk menulis"></div>' : ''}<div class="teks">${b.judul ? `<h1><span class="sr">${b.judul.join(' ')}</span></h1>` : `<h2${b.h.length > 60 ? ' class="panjang"' : ''}>${b.h}</h2>`}<p>${tautan(b.t)}</p>${b.lihat ? `<p class="sr">Fotonya: ${b.lihat}</p>` : ''}${b.purikura ? `<div class="pena"><fieldset><legend class="sr">Warna pena glitter</legend>${PENA.map(([n, w], k) => `<label><input type="radio" name="pena" value="${k}"${k ? '' : ' checked'}><i style="--w:${w}"></i><span class="sr">${n}</span></label>`).join('')}</fieldset><button class="urung" disabled>Urungkan</button></div>` : ''}${b.tombol ? `<button class="tombol" data-b="${i}">${b.tombol}</button>` : ''}${kredit(b) ? `<p class="kredit">${b.judul || b.purikura ? ISENG : ''}${tautan(kredit(b))}</p>` : ''}</div></section>`,
  ).join('');
  $('.titik').innerHTML = B.map(
    (b, i) => `<li><button aria-label="Babak ${i + 1}: ${(b.judul ? b.judul.join(' ') : b.h).replace(/[“”]/g, '')}"><i></i></button></li>`,
  ).join('');
  const babak = [...Q.children],
    titik = [...wadah.querySelectorAll('.titik button')],
    tanda = $('.tanda'),
    h1 = $('h1');

  // ---------- panggung
  let R;
  if (!rata) {
    try {
      R = new WebGLRenderer({ canvas: C, antialias: true, powerPreference: 'high-performance' });
    } catch {
      /* browser tanpa WebGL2: foto dan tulisannya saja */
    }
  }
  if (R) {
    bereskan3D = () => {
      R.dispose();
      R.forceContextLoss();
    };
    try {
      mulai();
    } catch (e) {
      gagal(e);
    }
  } else tanpaGL();
  return {
    berhenti,
    get babak() {
      return kini < 0 ? mulaiDari : kini;
    },
  };

  /** 3D-nya tidak jadi: halamannya diminta menyalakan versi tanpa 3D. */
  function gagal(e) {
    if (mati) return;
    console.error('HP Gyaru:', e);
    saatGagal();
  }

  function tanpaGL() {
    // browser lama: foto dan tulisannya saja
    akar.classList.add('tanpa-gl');
    C.remove();
    h1.innerHTML = B[0].judul.join(' ');
    babak.forEach((x, i) => {
      const b = B[i],
        f = b.f?.[0] || (b.purikura && 'dadah');
      if (b.jelajah) {
        x.remove();
        return;
      }
      x.style.background = b.kertas;
      x.insertAdjacentHTML('afterbegin', `<img class="foto" src="${FOTO[f].g}" alt="${b.lihat}">`);
      x.querySelector('.kertas')?.remove();
      x.querySelector('.pena')?.remove();
      if (b.purikura) {
        x.querySelector('.tombol').remove();
        x.querySelector('.kredit').textContent = `${ISENG}Foto Armeniaca, ${FOTO.dadah.k}`;
        x.querySelector('p').textContent =
          'Dulu di Jepang, purikura yang paling rahasia ditempel di balik tutup baterai HP. Untuk menulis di fotonya, buka halaman ini di browser yang lebih baru.';
      }
      if (b.f?.length > 1) x.querySelector('p').textContent = 'Di car free day, di festival, di panggung TV.';
    });
    titik[B.findIndex((b) => b.jelajah)].parentNode.remove();
    [...wadah.querySelectorAll('.titik button')].forEach((x, i) => {
      x.onclick = () => Q.scrollTo({ top: i * Q.clientHeight });
    });
    $('.tombol').onclick = () => Q.scrollTo({ top: Q.clientHeight });
    akar.dataset.siap = 1;
  }

  function mulai() {
    R.toneMapping = NeutralToneMapping;
    R.shadowMap.enabled = true;
    R.shadowMap.type = PCFShadowMap;
    R.shadowMap.autoUpdate = false;
    R.localClippingEnabled = true;
    R.autoClear = false;
    const S = new Scene(),
      K = new PerspectiveCamera(22, 1, 2, 240),
      LAPIS = new Scene(),
      KL = new OrthographicCamera(0, 1, 1, 0, -1, 1),
      layarRasio = { value: 1 };
    S.environment = studio(R);
    S.environmentIntensity = 0.62;
    const lampu = new DirectionalLight('#fff6ee', 2.7);
    lampu.position.copy(CAHAYA.uL.value).multiplyScalar(42);
    lampu.castShadow = true;
    lampu.shadow.mapSize.set(2048, 2048);
    Object.assign(lampu.shadow.camera, { left: -13, right: 13, top: 14, bottom: -12, near: 8, far: 80 });
    lampu.shadow.radius = 3.2;
    lampu.shadow.normalBias = 0.03;
    lampu.shadow.bias = -0.0004;
    S.add(lampu, lampu.target);

    // kertas studio: satu warna polos, sedikit lebih terang di dekat benda
    const latar = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { uW: { value: new Color() }, uP: { value: new Vector2() }, uA: layarRasio },
        vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = vec4(position.xy, 1., 1.); }',
        fragmentShader: `uniform vec3 uW; uniform vec2 uP; uniform float uA; varying vec2 q; float h(vec2 p) { vec3 a = fract(vec3(p.xyx)*.1031); a += dot(a, a.yzx+33.33); return fract((a.x+a.y)*a.z); } void main() { vec2 d = (q-uP)*vec2(uA, 1.); float r = length(d); vec3 c = mix(uW, min(vec3(1.), uW*1.04+.075), exp(-r*r*1.15)); c = mix(c, uW*vec3(.955, .90, .93), smoothstep(.9, 2.6, r)); gl_FragColor = vec4(c+(h(gl_FragCoord.xy)-.5)/170., 1.); }`,
      }),
    );
    latar.frustumCulled = false;
    latar.renderOrder = -10;
    S.add(latar);
    const bayang = new ShadowMaterial({ color: '#9c0f57', opacity: 0.6, toneMapped: false }),
      lantai = new Mesh(new PlaneGeometry(120, 120).rotateX(-HP2), bayang);
    lantai.receiveShadow = true;
    lantai.renderOrder = -5;
    S.add(lantai);
    const [kb, cb] = kanvas(256, 256);
    {
      const g = cb.createRadialGradient(128, 128, 20, 128, 128, 128);
      for (let i = 0; i <= 12; i++) {
        const t = i / 12,
          v = Math.round(255 * Math.pow(1 - t * t, 2));
        g.addColorStop(t, `rgb(${v},${v},${v})`);
      }
      cb.fillStyle = g;
      cb.fillRect(0, 0, 256, 256);
    }
    const tapak = new Mesh(
      new PlaneGeometry(1, 1).rotateX(-HP2),
      new MeshBasicMaterial({
        alphaMap: new CanvasTexture(kb),
        color: '#8a0c4c',
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    tapak.position.set(0, 0.004, 4.8);
    tapak.scale.set(10.5, 1, 16);
    tapak.renderOrder = -4;
    S.add(tapak);

    const logo = new Image();
    let H;
    const badanHP = new Group();
    S.add(badanHP);

    // ---------- keadaan
    const s = { buka: { x: 0, v: 0 }, balik: { x: 0, v: 0 }, penutup: { x: 1, v: 0 }, masuk: 1 },
      G = { jam: 0, tx: 0, ty: 0, mx: 0, my: 0, pilih: -1, putar: 0, laju: 0, gelombang: N + 40, redup: 0, foto: -1, lempar: 9, tutupBat: 0 };
    const camp = (a, b, t) => a + (b - a) * t,
      halus = (x) => {
        x = Math.max(0, Math.min(1, x));
        return x * x * (3 - 2 * x);
      },
      pegas = (o, tuju, dt, k, c) => {
        const n = Math.max(1, Math.ceil(dt / 0.006)),
          h = dt / n;
        for (let i = 0; i < n; i++) {
          o.v += ((tuju - o.x) * k - o.v * c) * h;
          o.x += o.v * h;
        }
        if (Math.abs(tuju - o.x) < 2e-4 && Math.abs(o.v) < 2e-3) {
          o.x = tuju;
          o.v = 0;
        }
      };

    // ---------- foto yang melompat keluar dari kerah bulu
    const potong = new Plane(new Vector3(0, 1, 0), -(TB + 0.12)),
      figur = {},
      dudukan = new Group();
    badanHP.add(dudukan);
    function muatFoto(n) {
      return (figur[n] ??= {
        x: 0,
        v: 0,
        g: 0,
        gv: 0,
        janji: (async () => {
          const F = FOTO[n],
            A = FIG[n],
            g = new Image();
          g.src = F.g;
          await g.decode();
          const T = new Texture(g);
          T.colorSpace = SRGBColorSpace;
          T.anisotropy = 8;
          T.minFilter = LinearMipmapLinearFilter;
          T.needsUpdate = true;
          const w = (A.t * F.w) / F.h,
            m = new Mesh(
              new PlaneGeometry(w, A.t).translate(0, A.t / 2, 0),
              new MeshBasicMaterial({ map: T, transparent: true, alphaTest: 0.02, toneMapped: false, clippingPlanes: [potong], clipShadows: true }),
            );
          m.castShadow = true;
          m.renderOrder = 5 + (A.z || 0);
          const [k, c] = kanvas(64, Math.round((64 * F.h) / F.w));
          c.drawImage(g, 0, 0, k.width, k.height);
          const px = c.getImageData(0, 0, k.width, k.height).data;
          Object.assign(figur[n], {
            m,
            w,
            isi: (u, v) =>
              px[(Math.min(k.height - 1, Math.floor((1 - v) * k.height)) * k.width + Math.min(k.width - 1, Math.floor(u * k.width))) * 4 + 3] > 90,
          });
          R.initTexture(T);
          dudukan.add(m);
          m.visible = false;
        })(),
      }).janji;
    }

    // ---------- tulisan glitter: judul di atas layar, catatan kecil di dekat fotonya
    const judul = tulisan(B[0].judul, { tinggi: 220, layar: true, butir: 3 });
    LAPIS.add(judul);
    const CM = 1 / 235,
      catatan = [],
      catat = (b, baris, o, di) => {
        const m = tulisan(baris, { skala: 1, butir: 2.6, ...o });
        m.scale.set(m.userData.w * CM * (o.besar || 1), m.userData.h * CM * (o.besar || 1), 1);
        dudukan.add(m);
        catatan.push({ b, m, di, r: rad(o.putar || 0), maju: 0, tunda: o.tunda || 0, s: [m.scale.x, m.scale.y], bh: o.bh || 1 });
        return m;
      };
    const panah = (b, a, c, k, o = {}) => {
      const U = 235,
        x0 = a[0],
        y0 = a[1],
        x1 = c[0],
        y1 = c[1],
        mx = (x0 + x1) / 2 + (y1 - y0) * k,
        my = (y0 + y1) / 2 - (x1 - x0) * k,
        t = Math.atan2(y1 - my, x1 - mx),
        q = (d) => `${(x1 - 0.42 * Math.cos(t + d)) * U},${-(y1 - 0.42 * Math.sin(t + d)) * U}`;
      const m = catat(
        b,
        [],
        {
          jalur: [`M${x0 * U},${-y0 * U} Q${mx * U},${-my * U} ${x1 * U},${-y1 * U}`, `M${q(0.55)} L${x1 * U},${-y1 * U} L${q(-0.55)}`],
          tebal: 15,
          lebarTepi: 10,
          ...o,
        },
        null,
      );
      const u = m.userData,
        z = catatan.at(-1);
      z.di = () => [u.x * CM, -u.y * CM, 1.0];
      return m;
    };

    // ---------- barang tiap babak
    const benda = { softlens: softlens(), kacamata: kacamata(), makeUp: makeUp() },
      skalaBenda = { softlens: 0, makeUp: 0, tali: 1 };
    for (const k in benda) {
      S.add(benda[k]);
      benda[k].visible = false;
    }

    // ---------- purikura di balik tutup baterai
    const PW = 4.02,
      PH = 5.95,
      kP = 1024 / PW,
      PX = 1024,
      PY = Math.round(PH * kP),
      purikura = buatPurikura(),
      penutup = new Group();

    function buatPurikura() {
      const [ka, a] = kanvas(PX, PY),
        [kd, d] = kanvas(PX, PY),
        [kt, t] = kanvas(PX, PY),
        [ki, i] = kanvas(PX, PY),
        [kg, g] = kanvas(PX, PY),
        T = [ka, kd, kg].map((k) => {
          const x = new CanvasTexture(k);
          x.anisotropy = 8;
          x.minFilter = LinearMipmapLinearFilter;
          return x;
        }),
        goresan = [];
      const segar = () => {
        g.clearRect(0, 0, PX, PY);
        g.drawImage(kt, 0, 0);
        g.drawImage(ki, 0, 0);
        T[2].needsUpdate = true;
      };
      const ruas = ({ p, w }, n0) => {
        for (const [c, l, k] of [
          [t, 54, 2],
          [i, 34, 1],
        ]) {
          c.lineCap = c.lineJoin = 'round';
          c.lineWidth = l;
          c.strokeStyle = PENA[w][k];
          c.beginPath();
          const m = Math.max(0, n0 - 2);
          c.moveTo(...p[m]);
          if (p.length - m < 3) {
            c.lineTo(...p[p.length - 1]);
            if (p.length === 1) c.lineTo(p[0][0] + 0.1, p[0][1]);
          } else {
            for (let j = m + 1; j < p.length - 1; j++) c.quadraticCurveTo(...p[j], (p[j][0] + p[j + 1][0]) / 2, (p[j][1] + p[j + 1][1]) / 2);
            c.lineTo(...p[p.length - 1]);
          }
          c.stroke();
        }
      };
      return {
        ka,
        a,
        kd,
        d,
        kg,
        T,
        goresan,
        mulai(x, y, w) {
          goresan.push({ p: [[x, y]], w });
          ruas(goresan.at(-1), 0);
          segar();
        },
        lanjut(x, y) {
          const q = goresan.at(-1),
            z = q.p.at(-1);
          if (Math.hypot(x - z[0], y - z[1]) < 5) return;
          q.p.push([x, y]);
          ruas(q, q.p.length - 1);
          segar();
        },
        ulang() {
          t.clearRect(0, 0, PX, PY);
          i.clearRect(0, 0, PX, PY);
          for (const q of goresan) ruas(q, 0);
          segar();
        },
      };
    }
    async function isiPurikura() {
      const { a, d, T } = purikura,
        f = new Image(),
        e = new Image();
      f.src = FOTO.dadah.g;
      e.src = TULISAN_ELI;
      await Promise.all([f.decode(), e.decode()]);
      const g = a.createLinearGradient(0, 0, PX * 0.3, PY);
      g.addColorStop(0, '#ffd9ea');
      g.addColorStop(0.55, '#ff9fcd');
      g.addColorStop(1, '#ff6fb1');
      a.fillStyle = g;
      a.fillRect(0, 0, PX, PY);
      a.save();
      a.globalAlpha = 0.34;
      a.fillStyle = '#fff';
      a.translate(PX / 2, PY * 0.6);
      for (let i = 0; i < 18; i++) {
        a.rotate(Math.PI / 9);
        a.beginPath();
        a.moveTo(0, 0);
        a.lineTo(-150, -1900);
        a.lineTo(150, -1900);
        a.fill();
      }
      a.restore();
      {
        const z = 44,
          pola = a.createPattern(H.B.kMacan, 'repeat');
        a.save();
        a.beginPath();
        a.rect(0, 0, PX, PY);
        a.roundRect(z, z, PX - 2 * z, PY - 2 * z, 54);
        a.clip('evenodd');
        a.scale(0.42, 0.42);
        a.fillStyle = pola;
        a.fillRect(0, 0, PX / 0.42, PY / 0.42);
        a.restore();
        a.strokeStyle = '#fff';
        a.lineWidth = 9;
        a.beginPath();
        a.roundRect(z, z, PX - 2 * z, PY - 2 * z, 54);
        a.stroke();
      }
      const w = PX * 0.8,
        h = (w * FOTO.dadah.h) / FOTO.dadah.w,
        x = (PX - w) / 2 - 6,
        y = PY - h - 46;
      d.save();
      d.beginPath();
      d.roundRect(48, 48, PX - 96, PY - 96, 50);
      d.clip();
      d.drawImage(f, x, y, w, h);
      d.restore();
      {
        // tulisan tangan Eli dari cheki: warna pink dengan tepi putih
        const lw = PX * 0.66,
          lh = (lw * e.height) / e.width,
          X = PX * 0.17,
          Y = PY - lh - 74,
          [k, c] = kanvas(Math.ceil(lw), Math.ceil(lh));
        c.drawImage(e, 0, 0, lw, lh);
        const D = c.getImageData(0, 0, k.width, k.height),
          o = c.createImageData(k.width, k.height);
        for (let i = 0; i < D.data.length; i += 4) {
          o.data[i] = 255;
          o.data[i + 1] = 255;
          o.data[i + 2] = 255;
          o.data[i + 3] = D.data[i];
        }
        c.putImageData(o, 0, 0);
        const warna = (f) => {
            const [q, z] = kanvas(k.width, k.height);
            z.drawImage(k, 0, 0);
            z.globalCompositeOperation = 'source-in';
            z.fillStyle = f;
            z.fillRect(0, 0, k.width, k.height);
            return q;
          },
          putih = warna('#ffffff'),
          pink = warna('#ff1f86');
        for (let i = 0; i < 24; i++) {
          const t = (i / 24) * 6.2832;
          d.drawImage(putih, X + Math.cos(t) * 7, Y + Math.sin(t) * 7);
        }
        d.drawImage(pink, X, Y);
      }
      T.forEach((t) => {
        t.needsUpdate = true;
      });
      purikura.jadi = true;
    }

    // ---------- ukuran layar dan letak tulisan
    let Lw = 1,
      Lh = 1,
      skala = 1,
      letak = [],
      hp = false,
      kotakJudul = [0, 0, 1, 1];
    function ukur() {
      Lw = akar.clientWidth;
      Lh = akar.clientHeight;
      const d = Math.min(Math.min(devicePixelRatio || 1, 2) * skala, Math.sqrt(4.2e6 / (Lw * Lh)));
      R.setPixelRatio(d);
      R.setSize(Lw, Lh, false);
      layarRasio.value = Lw / Lh;
      CAHAYA.uRasio.value = Lh / Lw;
      hp = matchMedia('(max-width: 760px), (max-aspect-ratio: 95/100)').matches;
      const pendek = Lh <= 520 && Lw >= Lh;
      letak = B.map((b, i) => {
        const k = babak[i].querySelector('.teks'),
          kn = k.offsetLeft + k.offsetWidth,
          a = k.offsetTop;
        return hp ? { x0: 6, x1: Lw - 6, y0: 56, y1: a - 6 } : { x0: kn + (pendek ? 8 : 16), x1: Lw - (pendek ? 40 : 64), y0: 0, y1: Lh };
      });
      const u = judul.userData,
        w = h1.offsetWidth,
        k = babak[0].querySelector('.teks');
      h1.style.height = '';
      const hh = (w * u.h) / u.w;
      h1.style.height = hh + 'px';
      kotakJudul = [k.offsetLeft + h1.offsetLeft, k.offsetTop + h1.offsetTop, w, hh];
      if (hp) letak[0].y1 = k.offsetTop + hh * 0.2;
      KL.right = Lw;
      KL.top = 0;
      KL.bottom = Lh;
      KL.updateProjectionMatrix();
      letakKertas();
    }
    const bidik = (i) => {
      const b = B[i],
        q = b[hp ? 'hp' : 'pc'],
        L = letak[i],
        [w, h] = q.kotak,
        px = Math.min((L.x1 - L.x0) / w, (L.y1 - L.y0) / h);
      return { t: q.t, T: Lh / px, az: q.az, el: q.el, putar: q.putar, sx: (L.x0 + L.x1) / Lw - 1, sy: 1 - (L.y0 + L.y1) / Lh };
    };
    const campBidik = (a, b, m) => ({
      t: a.t.map((x, i) => camp(x, b.t[i], m)),
      T: camp(a.T, b.T, m),
      az: camp(a.az, b.az, m),
      el: camp(a.el, b.el, m),
      putar: camp(a.putar, b.putar, m),
      sx: camp(a.sx, b.sx, m),
      sy: camp(a.sy, b.sy, m),
    });
    function kamera(q) {
      const i = Math.max(0, Math.min(B.length - 1, Math.floor(q))),
        f = Math.min(1, Math.max(0, q - i));
      let c = campBidik(bidik(i), bidik(Math.min(B.length - 1, i + 1)), halus(f));
      if (s.masuk < 1) {
        const a = { ...c, t: [0, 1.4, 4.4], T: c.T * 0.94, az: -26, el: 58, putar: c.putar - 26 };
        c = campBidik(a, c, halus(s.masuk));
      }
      G.c = c;
      const d = c.T / 2 / Math.tan(rad(11)),
        gx = G.tx + 0.3 * Math.sin(G.jam * 0.5),
        gy = G.ty + 0.26 * Math.sin(G.jam * 0.37 + 1),
        a = rad(c.az + gx * 3.2),
        e = rad(Math.max(1.5, c.el - gy * 2.2));
      K.position.set(c.t[0] + d * Math.sin(a) * Math.cos(e), c.t[1] + d * Math.sin(e), c.t[2] + d * Math.cos(a) * Math.cos(e));
      K.up.set(0, 1, 0);
      K.lookAt(c.t[0], c.t[1], c.t[2]);
      K.near = Math.max(1, d - 40);
      K.far = d + 90;
      K.aspect = Lw / Lh;
      K.setViewOffset(Lw, Lh, (-c.sx * Lw) / 2, (c.sy * Lh) / 2, Lw, Lh);
      K.updateMatrixWorld();
      latar.material.uniforms.uP.value.set(c.sx, c.sy - 0.05);
      badanHP.rotation.y = rad(c.putar) + G.putar;
      warnaKertas(i, f);
    }
    const w1 = new Color(),
      w2 = new Color(),
      hex = (h, w) => w.setStyle(h, '');
    function warnaKertas(i, f) {
      hex(B[i].kertas, w1);
      hex(B[Math.min(B.length - 1, i + 1)].kertas, w2);
      w1.lerp(w2, halus(f));
      latar.material.uniforms.uW.value.copy(w1);
      CAHAYA.uKertas.value.copy(w1).convertSRGBToLinear();
      bayang.color
        .copy(w1)
        .convertSRGBToLinear()
        .multiply(w2.setRGB(0.36, 0.1, 0.28));
      tapak.material.color.copy(bayang.color);
    }

    // ---------- layar HP: tanggal fotonya
    const [kl, cl] = kanvas(640, 1076),
      tL = tekstur(kl);
    let isiL = '';
    function gambarLCD(b) {
      const kunci = b.jam + b.lcd;
      if (kunci === isiL) return;
      isiL = kunci;
      const c = cl,
        g = c.createLinearGradient(0, 0, 0, 1076);
      g.addColorStop(0, b.lcd[0]);
      g.addColorStop(1, b.lcd[1]);
      c.fillStyle = g;
      c.fillRect(0, 0, 640, 1076);
      c.save();
      c.translate(320, 620);
      c.fillStyle = 'rgba(255,255,255,.30)';
      for (let i = 0; i < 16; i++) {
        c.rotate(Math.PI / 8);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(-90, -1100);
        c.lineTo(90, -1100);
        c.fill();
      }
      c.restore();
      const m = b.jam.lastIndexOf(' ');
      if (m > 0) {
        c.fillStyle = '#5a0f33';
        c.textAlign = 'center';
        c.font = "760 58px 'Mona 88', 'Mona Sans', sans-serif";
        c.fillText(b.jam.slice(0, m), 320, 112);
        c.font = "800 104px 'Mona 88', 'Mona Sans', sans-serif";
        c.fillText(b.jam.slice(m + 1), 320, 206);
      }
      tL.needsUpdate = true;
    }

    // ---------- jumlah dan keterangan show
    const urutan = SHOW.map(([, x], i) => SHOW.slice(0, i + 1).filter((y) => y[1] === x).length),
      total = SETLIST.map((_, x) => SHOW.filter((y) => y[1] === x).length);
    const keterangan = (i) => {
      if (i === N) return lagi ? `<b>Show berikutnya</b>${tanggal(lagi.tgl)}<br>${lagi.setlist}` : '<b>Tempat kosong</b>Untuk show berikutnya';
      const [t, x, , unit] = SHOW[i];
      return `<b>Show ke-${i + 1}</b>${tanggal(t)}<br>${SETLIST[x]}, ${total[x] > 1 ? `ke-${urutan[i]} dari ${total[x]}` : 'satu-satunya'}${unit ? `<br>Unit song ${unit}` : ''}`;
    };
    const v3 = new Vector3(),
      keLayar = (v) => {
        v.project(K);
        return [((v.x + 1) / 2) * Lw, ((1 - v.y) / 2) * Lh];
      },
      titikBatu = (i) => {
        const [x, y, z] = i === N ? H.posisiKosong : H.letakPermata[i];
        return keLayar(v3.set(x, y + 0.12, z).applyMatrix4(H.tutup.matrixWorld));
      };
    function cariBatu(x, y) {
      if (s.buka.x > 4 || s.balik.x > 0.05) return -1;
      let d = 1e9,
        k = -1;
      for (let i = 0; i <= N; i++) {
        const [a, b] = titikBatu(i),
          j = Math.hypot(a - x, b - y) - ((H.susun.r[i] - 0.16) * Lh) / G.c.T;
        if (j < d) {
          d = j;
          k = i;
        }
      }
      return d < Math.max(17, (0.3 * Lh) / G.c.T) ? k : -1;
    }
    const sinar = new Raycaster(),
      tikus = new Vector2(),
      arahkan = (x, y) => {
        sinar.setFromCamera(tikus.set((x / Lw) * 2 - 1, 1 - (y / Lh) * 2), K);
        return sinar;
      };
    function cariFoto(x, y) {
      const L = Object.entries(figur).filter(([, f]) => f.m?.visible && f.x > 0.8);
      if (!L.length) return null;
      const t = arahkan(x, y).intersectObjects(L.map(([, f]) => f.m));
      for (const k of t) {
        const e = L.find(([, f]) => f.m === k.object);
        if (e[1].isi(k.uv.x, k.uv.y) && k.point.y > TB + 0.5) return e[0];
      }
      return null;
    }
    let isiTanda = '';
    function pasangTanda() {
      const i = G.pilih,
        b = B[kini];
      let html = '',
        p = null;
      if (b?.jelajah && i >= 0) {
        html = keterangan(i);
        p = titikBatu(i);
      } else if (b?.f?.length > 1 && G.pilihFoto && figur[G.pilihFoto]?.m) {
        const A = FIG[G.pilihFoto],
          f = figur[G.pilihFoto];
        html = `<b>${A.di}</b>${A.kapan}`;
        p = keLayar(v3.set(0, A.t * 0.55, 0.1).applyMatrix4(f.m.matrixWorld));
      }
      if (html !== isiTanda) {
        isiTanda = html;
        if (html) tanda.innerHTML = html;
        tanda.classList.toggle('ada', !!html);
      }
      if (!html) return;
      const w = tanda.offsetWidth,
        h = tanda.offsetHeight;
      let [x, y] = p,
        a,
        c;
      if (G.jari || !b.jelajah) {
        a = x - w / 2;
        c = y - h - 34;
        if (c < 62) c = y + 34;
      } else {
        a = x + 28 + w > Lw - 12 ? x - w - 28 : x + 28;
        c = y - h / 2;
      }
      tanda.style.transform = `translate(${Math.round(Math.max(10, Math.min(Lw - w - 10, a)))}px, ${Math.round(Math.max(62, Math.min(Lh - h - 12, c)))}px)`;
    }

    // ---------- tempat menulis di purikura
    const kertas = $('.kertas'),
      urung = $('.urung'),
      tombolSimpan = $('.pena').parentNode.querySelector('.tombol');
    let pena = 0;
    const dunia = (u, v) => v3.set((0.5 - u) * PW, 0.1, 5.7 + (0.5 - v) * PH * -1).applyMatrix4(H.badan.matrixWorld); // u ke kanan, v ke bawah, dilihat dari belakang HP
    function letakKertas() {
      if (!H || !G.c || kini !== B.length - 1) return;
      const T = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ].map(([u, v]) => keLayar(dunia(u, v))),
        X = T.map((p) => p[0]),
        Y = T.map((p) => p[1]);
      Object.assign(kertas.style, {
        left: Math.min(...X) + 'px',
        top: Math.min(...Y) + 'px',
        width: Math.max(...X) - Math.min(...X) + 'px',
        height: Math.max(...Y) - Math.min(...Y) + 'px',
      });
    }
    const bidangP = new Plane(),
      keKertas = (x, y) => {
        const o = dunia(0.5, 0.5).clone(),
          n = new Vector3(0, -1, 0).transformDirection(H.badan.matrixWorld);
        bidangP.setFromNormalAndCoplanarPoint(n, o);
        const p = arahkan(x, y).ray.intersectPlane(bidangP, new Vector3());
        if (!p) return null;
        H.badan.worldToLocal(p);
        return [(0.5 - p.x / PW) * PX, (0.5 + (p.z - 5.7) / PH) * PY];
      };

    // ---------- jalannya
    let minta = 0,
      siap = false,
      tadi = 0,
      qh = 0,
      lambat = 0,
      hitungan = 0,
      bergerak = 9;
    const posisi = () => Math.max(0, Math.min(B.length - 1, Q.scrollTop / Q.clientHeight));
    function ganti(j) {
      kini = j;
      const b = B[j];
      titik.forEach((x, i) => (i === j ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')));
      if (warnaTema) warnaTema.content = b.kertas;
      babak.forEach((x, i) => {
        x.inert = i !== j;
      });
      G.pilih = -1;
      G.pilihFoto = '';
      if (b.jelajah) G.gelombang = tenang ? N + 40 : -30;
      G.lempar = b.benda === 'kacamata' && !tenang ? -0.55 : 9;
      for (const i of [j, j + 1, j - 1, j + 2]) for (const n of B[i]?.f || []) muatFoto(n).then(gambarkan);
      H.tulisKecil(String(N), 'show');
    }
    function terapkan() {
      // pasang keadaan ke benda-bendanya
      const o = s.buka.x,
        k = s.balik.x,
        a = k * Math.PI,
        tb = 2.25;
      H.tutup.rotation.x = -rad(o);
      badanHP.rotation.z = a;
      badanHP.position.y = 2.1 * Math.sin(a) * 1.4 + tb * halus(k);
      H.B.bulu.material.uniforms.uTekan.value = 1 - Math.min(1, o / 60);
      H.B.pita.forEach((g, i) => {
        g.rotation.y = (i ? 1 : -1) * s.buka.v * 0.0016;
      });
      const c = 1 - s.penutup.x,
        f = halus(c * 1.25);
      const g = halus(c * 1.4 - 0.4);
      penutup.position.set(
        -(hp ? 8.6 : 6.0) * g,
        -0.02 - 0.9 * Math.sin(Math.min(1, c) * Math.PI),
        5.7 + 0.9 * Math.min(1, c * 3) * (1 - g) + (hp ? 1.5 : 4.4) * g,
      );
      penutup.rotation.y = -0.34 * g;
      if (f) penutup.position.y += 0.02;
      for (const n in figur) {
        const q = figur[n];
        if (!q.m) continue;
        const A = FIG[n];
        q.m.visible = q.x > 0.004;
        if (!q.m.visible) continue;
        q.m.position.set(A.x * Math.min(1, q.x), TB + 0.12 - (A.t * 0.5 + 0.2) * Math.max(0, 1 - q.x), 0.34 + (A.z || 0));
        q.m.rotation.set(rad(-2.5), 0, rad(-(A.r || 0) * Math.min(1, q.x)) + q.g);
        const b = 0.5 + 0.5 * q.x;
        q.m.scale.set(b, b, 1);
      }
      for (const z of catatan) {
        const u = z.m.material.uniforms;
        z.m.visible = u.uAda.value > 0.01 && z.maju > 0;
        u.uMaju.value = z.maju * 1.02;
        const [x, y, d] = typeof z.di === 'function' ? z.di() : z.di[hp ? 'hp' : 'pc'] || z.di;
        z.m.position.set(x, TB + y, 0.34 + (d || 0.9));
        z.m.rotation.z = z.r;
        const f = hp ? z.bh : 1;
        z.m.scale.set(z.s[0] * f, z.s[1] * f, 1);
      }
      for (const n of ['softlens', 'makeUp']) {
        const q = skalaBenda[n],
          m = benda[n];
        const [x, z, r, bs, y = 0] = TEMPAT[n][hp ? 'hp' : 'pc'];
        m.visible = q > 0.01;
        m.scale.setScalar(Math.max(0.01, q) * bs);
        m.position.set(x, y, z);
        m.rotation.y = r;
      }
      {
        const q = skalaBenda.tali;
        H.tali.visible = q > 0.02;
        H.tali.scale.setScalar(Math.max(0.02, q));
      }
      lemparan();
    }
    const TEMPAT = {
      softlens: { pc: [5.0, 1.0, -0.22, 0.86], hp: [0.75, 8.3, -0.16, 0.66, TB + 0.22] },
      makeUp: { pc: [3.95, -0.1, -0.12, 0.92], hp: [2.75, 5.2, -0.2, 0.78] },
    }; // x, z, putar, besar
    function lemparan() {
      // kacamata terpelanting ke arah penonton, menempel di layar sebentar, lalu melorot
      const t = G.lempar,
        m = benda.kacamata;
      m.visible = t > 0 && t < 2.6;
      if (!m.visible) return;
      const f = Math.min(1, t / 0.62),
        e = f * f * (3 - 2 * f),
        lepas = Math.max(0, t - 1.25),
        rasio = Lw / Lh,
        tn = Math.tan(rad(11)),
        dk = Math.max(17, 3.35 / rasio / tn),
        tg = tn * dk,
        X = hp ? 0.02 : 0.4,
        Y = hp ? 0.1 : -0.3,
        kena = new Vector3((X - G.c.sx) * rasio * tg, (Y - G.c.sy) * tg - (lepas * lepas * 5.4 * dk) / 17, -dk);
      K.localToWorld(kena);
      const awal = new Vector3(0.2, TB + 6.6, 1.4);
      badanHP.localToWorld(awal);
      m.position.lerpVectors(awal, kena, e);
      m.position.y += Math.sin(f * Math.PI) * 2.2;
      m.quaternion.copy(K.quaternion);
      m.rotateZ((1 - e) * -7.5 - 0.22 - lepas * 0.5);
      m.rotateX((1 - e) * 5.2);
      m.rotateY((1 - e) * 2.4);
      const g = Math.max(0, t - 0.62),
        b = Math.exp(-g * 9) * Math.sin(g * 40) * 0.1;
      m.scale.setScalar(0.92 * (1 + b));
    }
    function langkah(dt) {
      const b = B[kini],
        mauBuka = b.f ? 107 : 0,
        naik = Object.values(figur).some((f) => f.x > 0.12),
        boleh = s.masuk >= 1 || s.masuk > 0.35;
      if (tenang) {
        s.buka.x = mauBuka;
        s.balik.x = b.purikura ? 1 : 0;
        s.penutup.x = b.purikura && !G.tutupBat ? 0 : 1;
      } else {
        const tujuB = b.purikura ? 1 : 0;
        if (tujuB !== s.balik.x) {
          if ((tujuB && s.buka.x < 1.5) || (!tujuB && s.penutup.x > 0.97)) {
            s.balik.x = tujuB > s.balik.x ? Math.min(1, s.balik.x + dt / 0.95) : Math.max(0, s.balik.x - dt / 0.8);
          }
        }
        const tb = mauBuka && s.balik.x < 0.02 && boleh ? mauBuka : !mauBuka && naik && s.buka.x > 20 ? s.buka.x : 0;
        if (mauBuka) pegas(s.buka, tb, dt, 62, 10.5);
        else {
          pegas(s.buka, tb, dt, 70, 15);
          if (s.buka.x < 0) {
            s.buka.x = 0;
            s.buka.v *= -0.22;
          }
        }
        pegas(s.penutup, b.purikura && !G.tutupBat && s.balik.x >= 1 ? 0 : 1, dt, G.tutupBat ? 40 : 26, G.tutupBat ? 12.6 : 10.2);
        s.penutup.x = Math.max(-0.02, Math.min(1, s.penutup.x));
      }
      let lain = false;
      for (const n in figur) if (!b.f?.includes(n) && figur[n].x > 0.3) lain = true;
      for (const n in figur) {
        const q = figur[n],
          i = b.f ? b.f.indexOf(n) : -1,
          mau = i >= 0 && q.m && s.buka.x > mauBuka * 0.74 && !lain ? 1 : 0;
        if (tenang) {
          q.x = i >= 0 && q.m ? 1 : 0;
          q.g = 0;
          continue;
        }
        if (mau) {
          q.tunda = (q.tunda || 0) + dt;
          if (q.tunda > i * 0.085) {
            if (!q.v && q.x < 0.01) q.gv += (i % 2 ? -1 : 1) * 1.5;
            pegas(q, 1, dt, 150, 12.4);
          }
        } else {
          q.tunda = 0;
          pegas(q, 0, dt, 210, 29);
          if (q.x < 0) {
            q.x = 0;
            q.v = 0;
          }
        }
        const n2 = Math.max(1, Math.ceil(dt / 0.006)),
          h = dt / n2;
        for (let k = 0; k < n2; k++) {
          q.gv += (-q.g * 190 - q.gv * 6.5) * h;
          q.g += q.gv * h;
        }
      }
      for (const z of catatan) {
        const f = figur[b.f?.[0]],
          ya = z.b === kini && f && f.x > 0.82;
        const u = z.m.material.uniforms.uAda;
        if (tenang) {
          z.maju = z.b === kini ? 1 : 0;
          u.value = z.maju;
          continue;
        }
        if (ya) {
          u.value = 1;
          z.maju = Math.min(1, z.maju + dt * (z.t0 >= z.tunda ? 1.9 : 0));
          z.t0 = (z.t0 || 0) + dt;
        } else {
          u.value = Math.max(0, u.value - dt * 7);
          if (!u.value) {
            z.maju = 0;
            z.t0 = 0;
          }
        }
      }
      for (const n of ['softlens', 'makeUp']) {
        const t = b.benda === n ? 1 : 0;
        benda[n].userData.q ??= { x: 0, v: 0 };
        const q = benda[n].userData.q;
        if (tenang) q.x = t;
        else {
          pegas(q, t && s.buka.x > 70 ? 1 : 0, dt, t ? 120 : 200, t ? 13 : 28);
          if (q.x < 0) q.x = 0;
        }
        skalaBenda[n] = q.x;
      }
      {
        const t = b.benda === 'softlens' || b.benda === 'makeUp' ? 0 : 1,
          q = (H.tali.userData.q ??= { x: 1, v: 0 });
        if (tenang) q.x = t;
        else {
          pegas(q, t, dt, 110, 19);
          if (q.x < 0) q.x = 0;
        }
        skalaBenda.tali = q.x;
      }
      if ((b.benda === 'kacamata' && figur.kibas?.x > 0.7) || G.lempar > 0) G.lempar += dt;
      else if (b.benda !== 'kacamata') G.lempar = 9;
      if (s.masuk < 1 && performance.now() > mulaiPada) s.masuk = Math.min(1, s.masuk + dt / 1.5);
      // gelombang kilau dari show pertama sampai terakhir, lalu permata yang dipilih
      if (b.jelajah && s.buka.x < 2 && G.gelombang < N + 40) {
        G.gelombang += dt * 290;
        H.tulisKecil(String(Math.max(0, Math.min(N, Math.floor(G.gelombang)))), 'show');
      }
      const kt = H.utama.ket,
        d = kt.array,
        pl = b.jelajah ? G.pilih : -1,
        e = tenang ? 1 : 1 - Math.exp(-dt * 13);
      let ubah = false;
      for (let i = 0; i < N; i++) {
        const k = i * 4,
          a = i === pl ? 1 : pl >= 0 && pl < N && SHOW[i][1] === SHOW[pl][1] ? 0.5 : 0,
          g = Math.max(0, 1 - Math.abs(i - G.gelombang) / 16),
          x = d[k],
          y = d[k + 1],
          z = d[k + 2];
        d[k] += ((i === pl ? 0.16 : a ? 0.03 : 0) + g * 0.05 - d[k]) * e;
        d[k + 1] += (a - d[k + 1]) * e;
        d[k + 2] = Math.max(g, d[k + 2] * (tenang ? 0 : Math.exp(-dt * 5)));
        if (d[k + 2] < 0.004) d[k + 2] = 0;
        if (Math.abs(x - d[k]) + Math.abs(y - d[k + 1]) + Math.abs(z - d[k + 2]) > 1e-5) ubah = true;
      }
      if (ubah) kt.needsUpdate = true;
      G.redup += ((pl >= 0 ? 0.92 : 0) - G.redup) * e;
      H.utama.batu.material.uniforms.uRedup.value = H.utama.bintang.material.uniforms.uRedup.value = G.redup;
    }
    let lamaBayang = '';
    const intiBayang = () =>
      [
        s.buka.x,
        s.balik.x,
        s.penutup.x,
        badanHP.rotation.y,
        skalaBenda.softlens,
        skalaBenda.makeUp,
        skalaBenda.tali,
        G.lempar > 0 && G.lempar < 2.6 ? G.lempar : 0,
        ...Object.values(figur).map((f) => f.x + f.g * 3),
      ]
        .map((x) => x.toFixed(4))
        .join();
    function gambar(q) {
      terapkan();
      kamera(q);
      const k = intiBayang();
      if (k !== lamaBayang) {
        lamaBayang = k;
        R.shadowMap.needsUpdate = true;
      }
      CAHAYA.uT.value = ARAH.uT.value = G.jam;
      ARAH.uArah.value.set(G.tx * 0.5 + 0.12, G.ty * 0.4);
      const [x, y, w, h] = kotakJudul,
        d = Math.min(1, Math.abs(q) * 3);
      judul.visible = d < 1;
      judul.position.set(x + w / 2, y + h / 2, 0);
      judul.scale.set(w, -h, 1);
      judul.material.uniforms.uAda.value = 1 - d;
      R.clear();
      R.render(S, K);
      if (judul.visible) R.render(LAPIS, KL);
    }
    function bingkai(t) {
      minta = 0;
      if (!siap || mati || document.hidden) return;
      const asli = (t - tadi) / 1000,
        dt = Math.min(0.05, asli || 0.016);
      tadi = t;
      const p = posisi();
      qh = tenang ? p : qh + (p - qh) * (1 - Math.exp(-dt * 7.5));
      if (Math.abs(p - qh) < 1e-4) qh = p;
      const j = Math.round(p);
      if (j !== kini) ganti(j);
      gambarLCD(B[j]);
      if (asli < 0.2 && !tenang) {
        lambat += (asli - lambat) * 0.05;
        if (++hitungan > 90 && lambat > 0.026 && skala > 0.5) {
          skala *= 0.8;
          hitungan = 0;
          ukur();
        }
      }
      const e = 1 - Math.exp(-dt * 5);
      G.tx += (G.mx - G.tx) * e;
      G.ty += (G.my - G.ty) * e;
      if (!tenang) G.jam += dt;
      const b = B[j];
      G.laju *= Math.exp(-dt * (G.seret ? 30 : 2.2));
      if (!G.seret) G.putar += G.laju * dt;
      if (!b.jelajah) {
        if (Math.abs(G.putar) > Math.PI) G.putar = Math.atan2(Math.sin(G.putar), Math.cos(G.putar));
        G.putar *= Math.exp(-dt * 5);
      } else if (!tenang && !G.seret && G.pilih < 0 && Math.abs(G.laju) < 0.05) G.putar += Math.sin(G.jam * 0.5) * dt * 0.03;
      if (!tenang && s.masuk >= 1) judul.material.uniforms.uMaju.value = Math.min(1.02, judul.material.uniforms.uMaju.value + dt * 0.95);
      langkah(dt);
      gambar(qh);
      pasangTanda();
      if (j === B.length - 1) letakKertas();
      if (!tenang || --bergerak > 0) minta = requestAnimationFrame(bingkai);
    }
    const gambarkan = () => {
      if (mati) return;
      bergerak = 4;
      minta ||= requestAnimationFrame(bingkai);
    };
    const pergi = (k) => {
      const j = Math.max(0, Math.min(B.length - 1, k));
      Q.scrollTo({ top: j * Q.clientHeight, behavior: tenang || Math.abs(j - kini) > 1 ? 'auto' : 'smooth' });
      gambarkan();
    };
    const goyang = (n, x = 1) => {
      const f = figur[n];
      if (f && !tenang) f.gv += 2.6 * x;
      gambarkan();
    };

    Q.addEventListener('scroll', gambarkan, { passive: true });
    titik.forEach((x, i) => {
      x.onclick = () => pergi(i);
    });
    Q.addEventListener('click', (e) => {
      const t = e.target.closest('.tombol');
      if (!t) return;
      if (+t.dataset.b === 0) pergi(1);
      else tutupSimpan();
    });
    {
      // menyentuh: permata, foto, tuts, dan memutar HP
      let x0 = 0,
        y0 = 0,
        tahan = null,
        geser = 0;
      const tunjuk = (e) => {
        G.mx = (e.clientX / Lw) * 2 - 1;
        G.my = 1 - (e.clientY / Lh) * 2;
        if (e.pointerType !== 'mouse') {
          clearTimeout(G.w);
          G.w = setTimeout(() => {
            G.mx = G.my = 0;
          }, 1500);
        }
      };
      const pilih = (e, tekan) => {
        G.jari = e.pointerType !== 'mouse';
        const b = B[kini],
          bebas = !e.target.closest?.('button, a, label, .kertas');
        let k = false;
        if (b?.jelajah) {
          const p = bebas ? cariBatu(e.clientX, e.clientY) : -1;
          if (p !== G.pilih) {
            G.pilih = p;
            H.tulisKecil(
              p < 0 ? String(N) : p === N ? '?' : String(p + 1),
              p < 0 ? 'show' : p === N ? 'belum' : tanggal(SHOW[p][0]).replace(/ (\S{3})\S* /, ' $1 '),
            );
          }
          k = p >= 0;
        } else if (b?.f && bebas) {
          const n = cariFoto(e.clientX, e.clientY);
          k = !!n;
          if (b.f.length > 1) G.pilihFoto = n || '';
          if (tekan && n) {
            goyang(n, e.clientX > Lw * 0.5 ? -1 : 1);
            if (b.benda === 'kacamata') G.lempar = 0.01;
          }
          if (!n) {
            const t = arahkan(e.clientX, e.clientY).intersectObjects(H.B.tuts)[0]?.object;
            if (t) {
              k = true;
              if (tekan) {
                t.position.y = TB - 0.08;
                setTimeout(() => {
                  t.position.y = TB;
                  R.shadowMap.needsUpdate = true;
                  gambarkan();
                }, 140);
                if (t.userData.tuts < B.length) pergi(t.userData.tuts);
              }
            }
          }
        }
        Q.style.cursor = k ? 'pointer' : '';
        gambarkan();
      };
      Q.addEventListener('pointerdown', (e) => {
        x0 = e.clientX;
        y0 = e.clientY;
        tahan = e.pointerId;
        geser = 0;
        tunjuk(e);
      });
      Q.addEventListener('pointermove', (e) => {
        tunjuk(e);
        if (tahan === e.pointerId && B[kini]?.jelajah) {
          const dx = e.clientX - x0;
          if (!G.seret && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - y0)) {
            G.seret = 1;
            Q.setPointerCapture(tahan);
          }
          if (G.seret) {
            G.putar += (e.clientX - (geser || x0)) * 0.0046;
            G.laju = (e.movementX || 0) * 0.12;
            geser = e.clientX;
            G.pilih = -1;
            gambarkan();
            return;
          }
        }
        if (e.pointerType === 'mouse' && !e.buttons) pilih(e);
      });
      for (const n of ['pointerup', 'pointercancel'])
        Q.addEventListener(n, (e) => {
          if (n === 'pointerup' && !G.seret && Math.hypot(e.clientX - x0, e.clientY - y0) < 10) pilih(e, true);
          G.seret = 0;
          tahan = null;
          geser = 0;
        });
      Q.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse') {
          G.mx = G.my = 0;
          G.pilih = -1;
          G.pilihFoto = '';
        }
      });
      let tulis = null;
      const boleh = () => !G.tutupBat && s.penutup.x < 0.2;
      kertas.addEventListener('pointerdown', (e) => {
        if (!boleh()) return;
        const p = keKertas(e.clientX, e.clientY);
        if (!p) return;
        e.preventDefault();
        tulis = e.pointerId;
        kertas.setPointerCapture(tulis);
        purikura.mulai(...p, pena);
        urung.disabled = false;
        gambarkan();
      });
      kertas.addEventListener('pointermove', (e) => {
        if (tulis !== e.pointerId) return;
        for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
          const p = keKertas(q.clientX, q.clientY);
          if (p) purikura.lanjut(...p);
        }
        gambarkan();
      });
      for (const n of ['pointerup', 'pointercancel'])
        kertas.addEventListener(n, () => {
          tulis = null;
        });
      urung.onclick = () => {
        purikura.goresan.pop();
        purikura.ulang();
        urung.disabled = !purikura.goresan.length;
        gambarkan();
      };
      wadah.querySelectorAll('[name=pena]').forEach((x) => {
        x.onchange = () => {
          pena = +x.value;
        };
      });
    }
    dengar(window, 'keydown', (e) => {
      if (e.key === 'Escape') {
        G.pilih = -1;
        G.pilihFoto = '';
        gambarkan();
        return;
      }
      if (e.target.closest?.('input') || (e.key === ' ' && e.target.closest?.('button, a'))) return;
      if (B[kini]?.jelajah && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        G.jari = false;
        G.pilih = G.pilih < 0 ? 0 : (G.pilih + (e.key === 'ArrowRight' ? 1 : N)) % (N + 1);
        H.tulisKecil(G.pilih === N ? '?' : String(G.pilih + 1), G.pilih === N ? 'belum' : tanggal(SHOW[G.pilih][0]).replace(/ (\S{3})\S* /, ' $1 '));
        gambarkan();
        return;
      }
      const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (d) {
        e.preventDefault();
        pergi(kini + d);
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        pergi(e.key === 'Home' ? 0 : B.length - 1);
      }
    });
    let lama = 0;
    dengar(window, 'resize', () => {
      const k = Math.max(0, kini);
      ukur();
      if (lama !== Q.clientHeight) Q.scrollTop = k * Q.clientHeight;
      lama = Q.clientHeight;
      qh = posisi();
      gambarkan();
    });
    dengar(document, 'visibilitychange', gambarkan);
    dengar(C, 'webglcontextlost', (e) => {
      e.preventDefault();
      if (!mati) saatHilang();
    });

    // ---------- tutup baterainya, lalu simpan gambarnya
    async function tutupSimpan() {
      if (G.tutupBat) {
        G.tutupBat = 0;
        tombolSimpan.textContent = B.at(-1).tombol;
        gambarkan();
        return;
      }
      const g = await buatGambar();
      G.tutupBat = 1;
      tombolSimpan.textContent = 'Buka lagi';
      gambarkan();
      await new Promise((r) => setTimeout(r, tenang ? 0 : 750));
      await bagikan(g);
    }
    async function buatGambar() {
      const w = 1080,
        h = 1920,
        k = document.createElement('canvas'),
        c = k.getContext('2d');
      k.width = w;
      k.height = h;
      await Promise.all([
        logo.decode().catch(() => {}),
        document.fonts.load("800 60px 'Mona 112'", 'm'),
        document.fonts.load("600 30px 'Mona Sans'", 'm'),
      ]);
      const dulu = { x: s.penutup.x, d: R.getPixelRatio(), t: G.tutupBat, tx: G.tx, ty: G.ty, p: G.putar },
        cam0 = G.simpan;
      G.simpan = 1;
      s.penutup.x = 0;
      G.tx = G.ty = 0;
      G.putar = 0;
      const L0 = [Lw, Lh, hp, letak];
      Lw = w;
      Lh = h;
      hp = true;
      letak = B.map(() => ({ x0: 40, x1: w - 40, y0: 150, y1: h - 190 }));
      R.setPixelRatio(1);
      R.setSize(w, h, false);
      layarRasio.value = w / h;
      CAHAYA.uRasio.value = h / w;
      gambar(B.length - 1);
      c.drawImage(C, 0, 0);
      G.simpan = cam0;
      s.penutup.x = dulu.x;
      Object.assign(G, { tx: dulu.tx, ty: dulu.ty, putar: dulu.p });
      [Lw, Lh, hp, letak] = L0;
      ukur();
      gambar(qh);
      gambarkan();
      c.fillStyle = '#2a0e12';
      c.textAlign = 'center';
      c.font = "600 27px 'Mona Sans'";
      c.fillText(`Foto Armeniaca, ${FOTO.dadah.k}. Tulisan tangan Eli dari cheki, 19 Juni 2026.`, w / 2, h - 92);
      c.font = "760 30px 'Mona Sans'";
      c.fillText('Buatan penggemar · armeniaca.online/mini-games/hp-gyaru', w / 2, h - 44);
      const g = await new Promise((r) => k.toBlob(r, 'image/jpeg', 0.93));
      return g;
    }
    async function bagikan(g) {
      const nama = 'purikura-eli.jpg',
        b = new File([g], nama, { type: 'image/jpeg' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [b] })) {
        try {
          await navigator.share({ files: [b] });
          return;
        } catch (e) {
          if (e.name === 'AbortError') return;
        }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(g);
      a.download = nama;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }

    // ---------- mulai
    async function siapkan() {
      logo.src = LOGO;
      await Promise.all([
        logo.decode(),
        ...["800 60px 'Mona Sans'", "760 60px 'Mona 88'", "760 60px 'Mona 112'"].map((f) => document.fonts.load(f, 'E1a')),
      ]);
      H = buatHP({ show: SHOW, gambarLogo: logo });
      badanHP.add(H.akar);
      H.B.layar.map = tL;
      H.B.layar.needsUpdate = true;
      // ruang baterai dan penutupnya
      {
        const { gelap, mutiara } = H.B,
          buat = (g, m, induk) => {
            const o = new Mesh(g, m);
            o.castShadow = o.receiveShadow = true;
            induk.add(o);
            return o;
          };
        buat(new PlaneGeometry(4.3, 6.7).rotateX(HP2), gelap, H.badan).position.set(0, 0.54, 5.7);
        buat(papan(PW + 0.12, PH + 0.12, 0.36, 0.16, 0.06).rotateX(HP2), mutiara, H.badan).position.set(0, 0.5, 5.7);
        const m = new ShaderMaterial({
          uniforms: { ...ARAH, alas: { value: purikura.T[0] }, depan: { value: purikura.T[1] }, gores: { value: purikura.T[2] } },
          vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
          fragmentShader: /* glsl */ `uniform sampler2D alas, depan, gores; varying vec2 vUv; ${GLITTER} void main() { vec3 c = texture2D(alas, vUv).rgb; vec4 g = texture2D(gores, vUv); if (g.a > .003) { vec3 w = g.rgb; c = mix(c, serpih(vUv*vec2(${PX}., ${PY}.)/5.2, w), g.a); } vec4 d = texture2D(depan, vUv); c = mix(c, d.rgb, d.a); float k = dot(vUv, vec2(.8, .6))-.62-uArah.x*.9; c += .10*exp(-k*k*60.)+.05*exp(-(k-.16)*(k-.16)*400.); gl_FragColor = vec4(c, 1.); }`,
        });
        const q = buat(new PlaneGeometry(PW, PH).rotateX(HP2).rotateY(Math.PI), m, H.badan);
        q.position.set(0, 0.135, 5.7);
        q.castShadow = false;
        H.badan.add(penutup);
        const t = tekstur(H.B.kMacan, { ulang: true });
        t.repeat.set(0.8, 1.24);
        const tp = new Mesh(papan(4.5, 6.92, 0.1, 0.42, 0.05).rotateX(HP2), H.B.pita[0].children[0].material.clone());
        tp.material.map = t;
        tp.material.clearcoat = 1;
        tp.material.clearcoatRoughness = 0.05;
        tp.castShadow = tp.receiveShadow = true;
        tp.position.y = 0.03;
        penutup.add(tp);
        const pt = tulisan(['♥'], { goyang: 0, miring: 0, skala: 1.4 });
        pt.scale.set(pt.userData.w * CM * 2.6, pt.userData.h * CM * 2.6, 1);
        const w = new Group();
        w.rotation.set(HP2, 0, Math.PI, 'YXZ');
        w.add(pt);
        w.position.set(0, -0.085, 0);
        penutup.add(w);
      }
      await isiPurikura();
      catatanBabak();
      ukur();
    }
    function catatanBabak() {
      const k = { rata: 'tengah', besar: 0.8, bh: 0.84, tinggi: 180 };
      catat(1, ['pita', 'macan'], k, { pc: [-4.15, 9.35], hp: [-3.25, 9.55] });
      panah(1, [-3.05, 9.0], [-2.0, 8.6], 0.22, { tunda: 0.25 });
      catat(1, ['anting', 'hoop'], { ...k, tunda: 0.35 }, { pc: [-4.55, 6.75], hp: [-3.3, 5.8] });
      panah(1, [-3.45, 6.7], [-1.72, 6.98], -0.22, { tunda: 0.6 });
      catat(1, ['kerah', 'bulu'], { ...k, tunda: 0.7 }, { pc: [4.3, 7.5], hp: [3.35, 7.9] });
      panah(1, [3.35, 7.2], [1.75, 6.15], 0.28, { tunda: 0.95 });
      catat(1, ['ikat', 'pinggang', 'macan'], { ...k, besar: 0.74, tunda: 1.05 }, { pc: [4.6, 3.0], hp: [3.1, 3.2] });
      panah(1, [3.3, 2.35], [1.5, 1.72], -0.22, { tunda: 1.4 });
      catat(2, ['softlens', 'dulu'], { rata: 'tengah', besar: 0.94, putar: 7, tinggi: 188 }, { pc: [4.45, 6.6], hp: [2.55, 1.6, 1.6] });
      catat(3, ['kibas!!'], { besar: 1.4, putar: 9 }, { pc: [-4.1, 7.3], hp: [-2.4, 8.6] });
      catat(4, ['3 kilo!!'], { besar: 1.4, putar: -6 }, { pc: [4.5, 6.9], hp: [2.0, 6.4] });
      catat(5, ['peace!!'], { besar: 1.15, putar: 8 }, { pc: [-3.9, 8.5], hp: [-2.6, 9.3] });
    }
    menyusun = siapkan()
      .then(async () => {
        if (mati) return;
        Q.scrollTop = mulaiDari * Q.clientHeight;
        lama = Q.clientHeight;
        qh = posisi();
        const j = Math.round(qh);
        await Promise.all((B[j].f || []).map(muatFoto));
        if (mati) return;
        ganti(j);
        gambarLCD(B[j]);
        s.masuk = tenang || j ? 1 : 0;
        judul.material.uniforms.uMaju.value = tenang || j ? 1.02 : 0;
        if (j) {
          s.buka.x = B[j].f ? 107 : 0;
          s.balik.x = B[j].purikura ? 1 : 0;
          s.penutup.x = B[j].purikura ? 0 : 1;
        }
        siap = true;
        R.compile(S, K);
        akar.dataset.siap = 1;
        gambarkan();
      })
      .catch(gagal);
    bereskan3D = () => {
      cancelAnimationFrame(minta);
      siap = false;
      for (const x of [S, LAPIS])
        x.traverse((o) => {
          o.geometry?.dispose();
          for (const m of [o.material].flat())
            if (m) {
              for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
              for (const v of Object.values(m.uniforms || {})) if (v?.value?.isTexture) v.value.dispose();
              m.dispose();
            }
        });
      S.environment?.dispose();
      R.dispose();
      R.forceContextLoss();
    };
  }
}
