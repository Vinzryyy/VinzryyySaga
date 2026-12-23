/**
 * Reaksi benda di Pulau Bandung (bandungSentuh.js), kepulan uap dan nada,
 * mural di dinding samping toko, poster lorong stasiun, dan bunga koleksinya.
 */
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { playSfx } from '../../../../lib/townSfx';
import KelopakTerbang from '../../kit/KelopakTerbang';
import PotBunga, { bentukKelopak } from '../../kit/PotBunga';
import { NADA_KELOPAK, RUANG_KELOPAK, ambilKelopak, jumlahKelopak, kabarKelopakBaru, sudah, totalKelopak } from '../../kit/kelopakRuang';
import { getJelajah, kabari, setJelajah } from '../walk/jelajah';
import { BANDUNG, CRATER, DEK, GEROBAK, JPO, LUKISAN_BRAGA, PESAN_ARMENIACA, TOKO, TOKO_Z, bandungInset, bandungToWorld, worldToBandung } from './bandung';
import { KELOPAK_BANDUNG, LAGU, LAMA_LAGU, POT, catat, sentuhBandung, sentuhan } from './bandungSentuh';
import { lampLit, uNight } from './cahayaBandung';

const SOFT = { walkIgnore: true, noCast: true };
const ayem = () => null;

// ------------------------------------------------------------ gerak

const GERAK = {
  mentul: (o, t, e) => {
    o.position.y += 0.05 * e * Math.abs(Math.sin(t * 11));
    o.rotation.x = 0.03 * e * Math.sin(t * 11);
  },
  goyang: (o, t, e) => (o.rotation.z = 0.05 * e * Math.sin(t * 15)),
  angguk: (o, t, e) => {
    o.rotation.z = 0.2 * e * Math.sin(t * 12);
    o.rotation.x = 0.12 * e * Math.cos(t * 10);
  },
  payung: (o, t) => {
    const k = 1 - (1 - Math.min(1, t / 3)) ** 3;
    o.rotation.y += k * Math.PI * 4;
    o.position.y += 0.05 * Math.sin(Math.PI * k);
  },
  piringan: (o, t) => (o.rotation.z = -t * 3.4 * Math.min(1, (LAMA_LAGU - t) * 1.5)),
};
const LAMA = { piringan: LAMA_LAGU };

/** Grup yang bergerak di porosnya saat `id` disentuh; r = putaran diamnya. */
export function Reaksi({ id, gerak, pos, r = 0, sentuh = true, children, ...rest }) {
  const ref = useRef();
  const diam = useRef(false);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime - sentuhan(id);
    const lama = LAMA[gerak] ?? 3.2;
    const main = t < lama && !isMotionOff();
    if (!main && diam.current) return;
    const o = ref.current;
    o.position.set(...pos);
    o.rotation.set(0, r, 0);
    if (main) GERAK[gerak](o, t, Math.exp(-1.5 * t) * Math.min(1, (lama - t) * 3));
    diam.current = !main;
  });
  return (
    <group
      ref={ref}
      position={pos}
      rotation={[0, r, 0]}
      onClick={
        sentuh
          ? (e) => {
              if (e.delta > 6 || e.distance > 6) return;
              e.stopPropagation();
              sentuhBandung(id);
            }
          : undefined
      }
      {...rest}
    >
      {children}
    </group>
  );
}

// ------------------------------------------------------------ uap & nada

const lukis = (w, h, fn) => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) return null;
  fn(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const UAP = lukis(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,255,.7)');
  r.addColorStop(0.45, 'rgba(255,255,255,.26)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
});
const NADA = lukis(64, 64, (g) => {
  g.fillStyle = '#fff3d6';
  g.strokeStyle = '#4a2c1c';
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(24, 47, 12, 9, -0.4, 0, 7);
  g.rect(32, 10, 5, 36);
  g.moveTo(37, 10);
  g.quadraticCurveTo(52, 18, 46, 32);
  g.quadraticCurveTo(48, 22, 37, 20);
  g.stroke();
  g.fill();
});

/** Kepulan yang naik dari `pos`: terus-menerus (id kosong) atau beberapa detik setelah disentuh. */
function Kepul({ map, pos, n, lebar, naik, besar, tebal, id, lama = 3, tumbuh = 1, redup = true }) {
  const refs = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const umur = id ? t - sentuhan(id) : 1;
    const main = !isMotionOff() && (!id || umur < lama);
    refs.current.forEach((s, i) => {
      if (!s) return;
      s.visible = main;
      if (!main) return;
      const k = ((id ? umur : t) * 0.33 + i / n) % 1;
      const a = i * 2.4;
      s.position.set(pos[0] + Math.cos(a) * lebar * (0.4 + 0.6 * ((i * 0.37) % 1)) + 0.05 * Math.sin(t + a), pos[1] + k * naik, pos[2] + Math.sin(a) * lebar);
      s.scale.setScalar(besar * (0.5 + tumbuh * k));
      s.material.color.setScalar(redup ? 1 - 0.62 * uNight.value : 1);
      s.material.opacity = tebal * Math.sin(Math.PI * k) * (id ? Math.min(1, umur * 3, (lama - umur) * 2) : 1);
    });
  });
  if (!map) return null;
  return Array.from({ length: n }, (_, i) => (
    <sprite key={i} ref={(s) => (refs.current[i] = s)} visible={false} raycast={ayem} userData={SOFT}>
      <spriteMaterial map={map} transparent opacity={0} depthWrite={false} />
    </sprite>
  ));
}

// ------------------------------------------------------------ mural & poster

const kembang = (g, x, y, r, warna, inti = '#ffd34d') => {
  g.save();
  g.translate(x, y);
  for (let i = 0; i < 5; i++) {
    g.rotate((Math.PI * 2) / 5);
    g.fillStyle = warna;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-r * 0.62, -r * 0.35, -r * 0.5, -r, 0, -r * 0.92);
    g.bezierCurveTo(r * 0.5, -r, r * 0.62, -r * 0.35, 0, 0);
    g.fill();
  }
  g.strokeStyle = '#c4271a';
  g.lineWidth = r * 0.045;
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(i * r * 0.1, -r * 0.6, i * r * 0.2, -r * 1.25);
    g.stroke();
  }
  g.fillStyle = inti;
  g.beginPath();
  g.arc(0, 0, r * 0.16, 0, 7);
  g.fill();
  g.restore();
};
const bukit = (g, w, h, y, a, f, warna) => {
  g.fillStyle = warna;
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w; x += 8) g.lineTo(x, y - a * Math.sin(x * 0.009 + f) - a * 0.4 * Math.sin(x * 0.021 + f * 2));
  g.lineTo(w, h);
  g.fill();
};
const daun = (g, x, y, l, rot, warna) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.strokeStyle = g.fillStyle = warna;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -l);
  g.stroke();
  for (let i = 1; i < 9; i++)
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(s * 17, (-l * i) / 9, 17, 8, s * -0.35, 0, 7);
      g.fill();
    }
  g.restore();
};
const pudar = (g, w, h) => {
  // Cat tembok yang menua: bercak tipis dan tepi yang luntur.
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 420; i++) {
    const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * w;
    const y = (Math.sin(i * 47.3 + 2) * 0.5 + 0.5) * h;
    g.fillStyle = `rgba(0,0,0,${0.05 + 0.12 * ((i * 0.618) % 1)})`;
    g.beginPath();
    g.ellipse(x, y, 3 + ((i * 7) % 15), 2 + ((i * 3) % 7), i, 0, 7);
    g.fill();
  }
  g.globalCompositeOperation = 'source-over';
};
const HURUF = '"Fraunces Variable", Georgia, serif';
const teks = (g, s, x, y, px, warna, lebar) => {
  g.font = `700 ${px}px ${HURUF}`;
  g.textAlign = 'center';
  g.fillStyle = warna;
  g.fillText(s, x, y, lebar);
};

const LUKISAN = [
  // Dinding Kopi Pagi: selendang melintasi kebun teh.
  (g, w, h) => {
    g.fillStyle = '#f3b56b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fbe3a4';
    g.beginPath();
    g.arc(w * 0.68, h * 0.3, 92, 0, 7);
    g.fill();
    bukit(g, w, h, h * 0.5, 46, 1.1, '#7d9a86');
    bukit(g, w, h, h * 0.62, 34, 3.2, '#5a8a5c');
    bukit(g, w, h, h * 0.74, 22, 5, '#3f7148');
    g.strokeStyle = '#8fbf72';
    g.lineWidth = 9;
    g.setLineDash([22, 9]);
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      for (let x = -10; x <= w; x += 10) g.lineTo(x, h * (0.79 + k * 0.038) - 18 * Math.sin(x * 0.009 + 5));
      g.stroke();
    }
    g.setLineDash([]);
    [['#c42a2a', 0], ['#ef8d1e', 74]].forEach(([c, d]) => {
      for (const [lw, warna] of [[52, '#f7d27a'], [40, c]]) {
        g.strokeStyle = warna;
        g.lineWidth = lw;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-30, h * 0.6 + d);
        g.bezierCurveTo(w * 0.35, h * 0.2 + d, w * 0.45, h * 0.86 + d * 0.4, w * 0.72, h * 0.52 + d);
        g.bezierCurveTo(w * 0.9, h * 0.32 + d, w, h * 0.42 + d, w + 40, h * 0.36 + d);
        g.stroke();
      }
    });
    teks(g, 'Kota', w / 2, h * 0.115, 92, '#7a2a1c', w * 0.9);
    teks(g, 'Kembang', w / 2, h * 0.2, 92, '#7a2a1c', w * 0.9);
  },
  // Dinding Piringan Hitam: patrakomala.
  (g, w, h) => {
    g.fillStyle = '#23435c';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) daun(g, w * (0.08 + 0.105 * i), h * (1.02 - 0.05 * (i % 3)), 330 + 60 * (i % 4), -0.5 + i * 0.13, i % 2 ? '#4f8a62' : '#6fa86f');
    [[0.3, 0.27, 100, '#f0572f'], [0.72, 0.4, 118, '#f58a2c'], [0.27, 0.56, 112, '#e23d2a'], [0.74, 0.7, 92, '#f0572f'], [0.7, 0.17, 62, '#f5b13c'], [0.4, 0.78, 66, '#f5b13c']].forEach(([x, y, r, c]) => kembang(g, w * x, h * y, r, c));
    teks(g, 'Patrakomala', w / 2, h * 0.94, 70, '#fbe9c8', w * 0.88);
  },
];
const X = (n) => TOKO.find((t) => t[0] === n)[1];
// [x, y, z, lebar, tinggi, arah]: menempel di sisi toko (lebar 1,45 dan 1,5).
const LETAK = [
  [X('KopiPagi') + 0.731, 1.12, TOKO_Z, 0.9, 1.68, Math.PI / 2],
  [X('PiringanHitam') - 0.756, 1.12, TOKO_Z, 0.9, 1.68, -Math.PI / 2],
];
const DATAR = new THREE.PlaneGeometry(1, 1);

/** Tekstur dibuat sesudah huruf siap, supaya judulnya tidak memakai huruf cadangan. */
function useLukisan(w, h, daftar, usang) {
  const mats = useMemo(() => daftar.map(() => lampLit(new THREE.MeshStandardMaterial({ roughness: 0.92, transparent: !!usang, polygonOffset: true, polygonOffsetFactor: -2 }))), [daftar, usang]);
  useEffect(() => {
    let batal = false;
    const peta = [];
    const isi = () => {
      if (batal) return;
      daftar.forEach((fn, i) => {
        const t = lukis(w, h, (g) => {
          fn(g, w, h);
          if (usang === true) pudar(g, w, h);
        });
        if (!t) return;
        peta.push(t);
        mats[i].map = t;
        mats[i].needsUpdate = true;
      });
    };
    const siap = document.fonts?.load?.(`700 40px ${HURUF}`);
    if (siap) siap.then(isi, isi);
    else isi();
    return () => {
      batal = true;
      peta.forEach((t) => t.dispose());
    };
  }, [w, h, daftar, usang, mats]);
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  return mats;
}
export function Mural() {
  const mats = useLukisan(512, 960, LUKISAN, true);
  return LETAK.map(([x, y, z, w, h, r], i) => <mesh key={i} geometry={DATAR} material={mats[i]} position={[x, y, z]} rotation={[0, r, 0]} scale={[w, h, 1]} receiveShadow raycast={ayem} userData={SOFT} />);
}

const bingkaiPoster = (g, w, h, latar) => {
  g.fillStyle = '#f7ead0';
  g.fillRect(0, 0, w, h);
  g.fillStyle = latar;
  g.fillRect(16, 16, w - 32, h - 32);
};
const POSTER = [
  (g, w, h) => {
    bingkaiPoster(g, w, h, '#f0a35c');
    g.save();
    g.beginPath();
    g.rect(16, 16, w - 32, h - 120);
    g.clip();
    bukit(g, w, h, h * 0.46, 40, 1, '#8a6f86');
    bukit(g, w, h, h * 0.6, 26, 3, '#4f8058');
    g.fillStyle = '#4a2433';
    g.fillRect(0, h * 0.68, w, 12);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = ['#7a2a1c', '#c4472e', '#c4472e'][i];
      g.beginPath();
      g.roundRect(34 + i * 122, h * 0.585, 112, 62, 10);
      g.fill();
      g.fillStyle = '#fbe3a4';
      for (let q = 0; q < 3; q++) g.fillRect(46 + i * 122 + q * 33, h * 0.61, 22, 22);
    }
    g.restore();
    g.fillStyle = '#4a2433';
    g.fillRect(16, h - 104, w - 32, 88);
    teks(g, 'Kereta Kenangan', w / 2, h - 48, 40, '#f7ead0', w - 60);
  },
  (g, w, h) => {
    bingkaiPoster(g, w, h, '#2f6b66');
    kembang(g, w * 0.5, h * 0.36, 128, '#f0572f');
    daun(g, w * 0.2, h * 0.74, 210, -0.5, '#8fbf72');
    daun(g, w * 0.8, h * 0.74, 210, 0.5, '#8fbf72');
    teks(g, 'Bandung', w / 2, h * 0.83, 66, '#fbe9c8', w - 60);
    teks(g, 'Kota Kembang', w / 2, h * 0.91, 34, '#f5b13c', w - 60);
  },
  (g, w, h) => {
    bingkaiPoster(g, w, h, '#bfe0dc');
    bukit(g, w, h - 16, h * 0.42, 44, 2.2, '#cbb98e');
    g.fillStyle = '#6fc7c9';
    g.beginPath();
    g.ellipse(w / 2, h * 0.58, w * 0.36, 62, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.arc(w * (0.32 + i * 0.06), h * (0.5 - 0.045 * i), 20 + i * 5, 0, 7);
      g.fill();
    }
    g.fillStyle = '#5a4634';
    g.fillRect(16, h - 104, w - 32, 88);
    teks(g, 'Naik ke kawah', w / 2, h - 48, 42, '#f7ead0', w - 60);
  },
  (g, w, h) => {
    bingkaiPoster(g, w, h, '#7a2a3c');
    for (const [c, d] of [['#ef8d1e', 0], ['#d8342c', 60]]) {
      g.strokeStyle = '#f7d27a';
      for (const [lw, k] of [[46, '#f7d27a'], [34, c]]) {
        g.lineWidth = lw;
        g.strokeStyle = k;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(w * 0.2, h * 0.2 + d);
        g.bezierCurveTo(w * 1.1, h * 0.12 + d, w * -0.1, h * 0.56 + d, w * 0.78, h * 0.5 + d);
        g.stroke();
      }
    }
    teks(g, 'Tari sore', w / 2, h * 0.82, 60, '#fbe9c8', w - 60);
    teks(g, 'di panggung kecil', w / 2, h * 0.9, 34, '#f5b13c', w - 60);
  },
];
/** Poster di lorong stasiun (bingkai stasiun: dinding x ±0,42, z −1,6…−0,35). */
export function Poster() {
  const mats = useLukisan(400, 560, POSTER, false);
  return [[-1, -1.4], [-1, -0.55], [1, -1.4], [1, -0.55]].map(([s, z], i) => (
    <mesh key={i} geometry={DATAR} material={mats[i]} position={[s * 0.411, 0.775, z]} rotation={[0, -s * (Math.PI / 2), 0]} scale={[0.25, 0.35, 1]} raycast={ayem} userData={SOFT} />
  ));
}

// Lukisan yang dijajakan di kaki lima Jalan Braga: sapuan kuas tebal.
const sapuan = (g, w, h, n, warna, gambar) => {
  for (let i = 0; i < n; i++) {
    // Sebaran merata dua sumbu (deret R2).
    const x = ((i * 0.7549) % 1) * w - 20;
    const y = ((i * 0.5698) % 1) * h;
    g.strokeStyle = warna(x / w, y / h, i);
    g.lineWidth = 9 + (i % 5) * 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 26 + (i % 7) * 5, y + 6 * Math.sin(i * 1.7));
    g.stroke();
  }
  gambar?.(g);
};
const BRAGA = [
  // Jalan toko sore hari sesudah hujan.
  (g, w, h) => {
    sapuan(g, w, h, 900, (_, y, i) => (y < 0.55 ? ['#f0a65a', '#f6c67a', '#e98a5a'][i % 3] : ['#7a5a6a', '#94707a', '#e9a878'][i % 3]));
    for (const s of [0, 1])
      for (let k = 0; k < 4; k++) {
        const l = 110 - k * 24;
        const x = s ? w - [0, 110, 196, 258][k] - l : [0, 110, 196, 258][k];
        const t = h * (0.12 + k * 0.09);
        g.fillStyle = ['#8a4438', '#d8b890', '#4f6a72', '#b9735a'][(k + s * 2) % 4];
        g.fillRect(x, t, l + 2, h * (0.72 - k * 0.045) - t);
        g.fillStyle = '#ffe0a0';
        for (let q = 0; q < 2; q++) for (let r = 0; r < 3; r++) g.fillRect(x + l * (0.18 + q * 0.4), t + 22 + r * (54 - k * 9), l * 0.2, 26 - k * 4);
      }
    g.fillStyle = '#3a2a3a';
    [[250, 250, 1], [285, 258, 1.2], [215, 246, 0.9]].forEach(([x, y, k]) => {
      g.fillRect(x, y, 9 * k, 40 * k);
      g.beginPath();
      g.arc(x + 4.5 * k, y - 4, 22 * k, Math.PI, 0);
      g.fill();
    });
  },
  // Gunung dan sawah pagi.
  (g, w, h) => {
    sapuan(g, w, h, 700, (_, y, i) => (y < 0.5 ? ['#a9d4dc', '#cfe6dc', '#f6e6c0'][i % 3] : ['#6f9e4e', '#8fb95c', '#c9c860'][i % 3]));
    bukit(g, w, h * 0.66, h * 0.42, 60, 0.6, '#5d7f96');
    bukit(g, w, h * 0.68, h * 0.55, 26, 2.4, '#4a7a5a');
    g.strokeStyle = '#e9e3a0';
    g.lineWidth = 5;
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      for (let x = 0; x <= w; x += 10) g.lineTo(x, h * (0.7 + k * 0.052) + (6 + k * 2) * Math.sin(x * 0.014 + k));
      g.stroke();
    }
  },
  // Bunga dalam jambangan.
  (g, w, h) => {
    sapuan(g, w, h, 700, (_, y, i) => (y < 0.76 ? ['#274b5a', '#2f5c66', '#1f3e52'][i % 3] : ['#a8643c', '#bf7a48', '#92532f'][i % 3]));
    g.fillStyle = '#e8dcc0';
    g.beginPath();
    g.ellipse(w / 2, h * 0.74, 62, 74, 0, 0, 7);
    g.rect(w / 2 - 34, h * 0.5, 68, 60);
    g.fill();
    [[0.5, 0.26, 66, '#f0572f'], [0.34, 0.36, 54, '#f5b13c'], [0.67, 0.36, 56, '#e9839a'], [0.43, 0.48, 40, '#fbe9c8'], [0.6, 0.5, 42, '#e23d2a']].forEach(([x, y, r, c]) => kembang(g, w * x, h * y, r, c));
  },
];
const MIRING = (12 * Math.PI) / 180;
export function Lukisan() {
  const mats = useLukisan(512, 372, BRAGA, false);
  return LUKISAN_BRAGA.map(([x, z], i) => (
    <group key={x} position={[x, 0, z]} rotation={[0, Math.PI, 0]}>
      <mesh geometry={DATAR} material={mats[i]} position={[0, 0.5 + 0.017 * Math.sin(MIRING), 0.05 + 0.017]} rotation={[-MIRING, 0, 0]} scale={[0.44, 0.32, 1]} raycast={ayem} userData={SOFT} />
    </group>
  ));
}

/** Pesan Armeniaca di dinding kolong jembatan, huruf hitam seperti di jembatan aslinya. */
const PESAN = PESAN_ARMENIACA.map((baris, k) => (g, w, h) => {
  const px = k ? 66 : 84;
  g.font = `600 ${px}px ${HURUF}`;
  g.textAlign = 'left';
  g.fillStyle = '#23201d';
  // Huruf timbul: bayangan tipis di bawah kanan.
  g.shadowColor = 'rgba(40,36,30,.4)';
  g.shadowOffsetX = 3;
  g.shadowOffsetY = 4;
  g.shadowBlur = 3;
  const x = 60;
  const atas = h / 2 - ((baris.length - 1) * px * 1.25) / 2 - 10;
  baris.forEach((b, i) => g.fillText(`${i ? '' : '\u201c'}${b}${i === baris.length - 1 ? '\u201d' : ''}`, x, atas + i * px * 1.25, w - 2 * x));
  g.font = `600 34px ${HURUF}`;
  g.textAlign = 'right';
  g.fillText('- Armeniaca', w - x, atas + baris.length * px * 1.25);
});
export function Pesan() {
  const mats = useLukisan(1280, 560, PESAN, 'bening');
  return [1, -1].map((s, i) => (
    <mesh key={s} geometry={DATAR} material={mats[i]} position={[JPO.x, 0.8, JPO.z + s * (JPO.dalam - 0.007)]} rotation={[0, s > 0 ? Math.PI : 0, 0]} scale={[1.24, 0.5425, 1]} receiveShadow raycast={ayem} userData={SOFT} />
  ));
}

// ------------------------------------------------------------ koleksi

const RUANG = 'bandung';
const DEKAT = { in: -3.2, out: -4.6 }; // jarak dari tepi pulau

/** Suara, kelopak, dan pot bunga. Pasang di luar grup pulau (koordinat dunia). */
export default function KoleksiBandung({ play }) {
  const clock = useThree((s) => s.clock);
  const R = RUANG_KELOPAK[RUANG];
  const terbang = useRef([]);
  const dekat = useRef(false);
  const warna = useMemo(() => new THREE.MeshStandardMaterial({ color: R.cat, emissive: R.pijar, emissiveIntensity: 0.14, roughness: 0.6, side: THREE.DoubleSide }), [R]);
  useEffect(() => () => warna.dispose(), [warna]);

  const lepas = useCallback((nama) => {
    const K = KELOPAK_BANDUNG[nama];
    if (!K || sudah(RUANG, K.id) || terbang.current.some((k) => k.id === K.id)) return;
    const [x, y, z] = K.dari();
    const p = bandungToWorld(x, z);
    terbang.current.push({ id: K.id, dari: new THREE.Vector3(p.x, y, p.z), t: 0 });
  }, []);
  useEffect(() => {
    let lagu = [];
    const on = (e) => {
      const id = e.detail;
      const kini = clock.elapsedTime;
      if (kini - sentuhan(id) < 0.35) return;
      if (id === 'piringan') {
        if (kini - sentuhan(id) < LAMA_LAGU) return;
        lagu.forEach(clearTimeout);
        lagu = LAGU.map(([at, f]) => setTimeout(() => play('piringan', X('PiringanHitam'), 0.6, TOKO_Z - 0.4, f), at * 1000));
      } else if (id === 'gerobak') play('hiss', GEROBAK.x, 0.6, GEROBAK.z);
      else if (id.startsWith('payung')) playSfx('paperSlide');
      else if (id.startsWith('pot')) playSfx('tap');
      catat(id, kini);
      lepas(id);
    };
    window.addEventListener('arme:bandung', on);
    return () => {
      lagu.forEach(clearTimeout);
      window.removeEventListener('arme:bandung', on);
    };
  }, [clock, play, lepas]);
  useEffect(
    () => () => {
      if (getJelajah().koleksi === RUANG) setJelajah({ koleksi: null });
    },
    [],
  );

  useFrame(({ camera }) => {
    const q = worldToBandung(camera.position.x, camera.position.z);
    const kini = bandungInset(q.x, q.z) > (dekat.current ? DEKAT.out : DEKAT.in) && camera.position.y < 7;
    if (kini !== dekat.current) {
      dekat.current = kini;
      setJelajah({ koleksi: kini ? RUANG : null });
    }
    // Kelopak kawah: hadiah sesampainya di dek.
    if (kini && camera.position.y > DEK.y && camera.position.y < DEK.y + 1.2) {
      const p = worldToBandung(camera.position.x, camera.position.z);
      if (Math.hypot(p.x - DEK.x, p.z - DEK.z) < 0.6) lepas('kawah');
    }
  });

  const dapat = useCallback((id) => {
    if (!ambilKelopak(RUANG, id)) return false;
    const n = jumlahKelopak(RUANG);
    play('angklung', POT[0], 0.6, POT[2], NADA_KELOPAK[n - 1]);
    kabari(...kabarKelopakBaru(RUANG, id));
    if (n < totalKelopak(RUANG)) return false;
    playSfx('chime');
    return true;
  }, [play]);

  return (
    <>
      <group position={[BANDUNG.x, 0, BANDUNG.z]} rotation={[0, BANDUNG.rotY, 0]} userData={SOFT}>
        <group position={POT} rotation={[0, 0.7 + Math.PI, 0]} scale={0.85}>
          <PotBunga ruang={RUANG} pos={[0, 0, 0]} warna={warna} />
        </group>
        <Kepul map={UAP} pos={[CRATER.x, CRATER.y + 0.05, CRATER.z]} n={30} lebar={1.8} naik={0.95} besar={1.0} tebal={0.34} />
        <Kepul map={UAP} pos={[GEROBAK.x - 0.28, 0.72, GEROBAK.z]} n={7} lebar={0.07} naik={0.7} besar={0.24} tebal={0.8} id="gerobak" lama={4} />
        <Kepul map={NADA} pos={[X('PiringanHitam') - 0.2, 0.7, TOKO_Z - 0.62]} n={5} lebar={0.34} naik={0.65} besar={0.13} tebal={1} tumbuh={0.3} redup={false} id="piringan" lama={LAMA_LAGU} />
      </group>
      <KelopakTerbang terbangRef={terbang} bentuk={bentukKelopak(R.runcing)} warna={warna} skala={0.3} onKelopak={dapat} />
    </>
  );
}
