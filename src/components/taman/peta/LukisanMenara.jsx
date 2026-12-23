/**
 * Lukisan di dinding belakang Menara Jam: pohon aprikot di tepi laut saat
 * matahari terbit. Mengisi bidang putih berbingkai merah pada model Blender,
 * menghadap taman di utaranya. Dilukis di kanvas, satu bidang satu tekstur.
 */
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

const W = 640;
const H = 520;

/** Acak tetap: lukisannya sama di setiap kunjungan. */
const acak = (benih) => () => {
  benih = (benih * 16807) % 2147483647;
  return benih / 2147483647;
};

function lukis(g) {
  const r = acak(48);
  const bulat = (x, y, q, warna) => {
    g.fillStyle = warna;
    g.beginPath();
    g.arc(x, y, q, 0, Math.PI * 2);
    g.fill();
  };

  // Langit fajar, matahari, dan awan tipis.
  const langit = g.createLinearGradient(0, 0, 0, 340);
  langit.addColorStop(0, '#8fc3d8');
  langit.addColorStop(0.55, '#f6dcb8');
  langit.addColorStop(1, '#f8b98c');
  g.fillStyle = langit;
  g.fillRect(0, 0, W, H);
  bulat(468, 268, 74, 'rgba(255,240,205,0.45)');
  bulat(468, 268, 50, '#fff0c8');
  g.lineCap = 'round';
  for (const [x, y, p] of [[60, 74, 110], [105, 92, 80], [470, 96, 100], [520, 114, 70], [430, 168, 60]]) {
    g.strokeStyle = 'rgba(255,250,238,0.75)';
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + p, y);
    g.stroke();
  }

  // Laut dengan pantulan matahari.
  g.fillStyle = '#4d8fae';
  g.fillRect(0, 318, W, 100);
  for (let i = 0; i < 46; i++) {
    const y = 324 + r() * 74;
    const dekat = r() < 0.45;
    g.strokeStyle = dekat ? 'rgba(255,226,170,0.85)' : 'rgba(160,208,222,0.6)';
    g.lineWidth = 3;
    const x = dekat ? 468 + (r() - 0.5) * 90 : r() * W;
    g.beginPath();
    g.moveTo(x - 14, y);
    g.lineTo(x + 14, y);
    g.stroke();
  }

  // Bukit rumput dan bunga kecil.
  g.fillStyle = '#86ad58';
  g.beginPath();
  g.moveTo(0, 384);
  g.quadraticCurveTo(250, 336, W, 432);
  g.lineTo(W, H);
  g.lineTo(0, H);
  g.fill();
  g.fillStyle = '#6d9648';
  g.beginPath();
  g.moveTo(0, 452);
  g.quadraticCurveTo(300, 420, W, 484);
  g.lineTo(W, H);
  g.lineTo(0, H);
  g.fill();
  for (let i = 0; i < 40; i++) bulat(r() * W, 452 + r() * 60, 3 + r() * 2, ['#fff4e4', '#f4b8c0', '#f6d070'][i % 3]);

  // Batang dan cabang.
  g.strokeStyle = '#5c3d2a';
  for (const [tebal, ...t] of [
    [34, 262, 432, 246, 350, 270, 268],
    [22, 266, 300, 220, 240, 158, 206],
    [20, 270, 276, 304, 220, 368, 190],
    [16, 268, 274, 262, 206, 256, 130],
  ]) {
    g.lineWidth = tebal;
    g.beginPath();
    g.moveTo(t[0], t[1]);
    g.quadraticCurveTo(t[2], t[3], t[4], t[5]);
    g.stroke();
  }

  // Tajuk bunga: gelap di bawah, terang di atas, lalu buah aprikot.
  const gumpal = [[150, 200, 62], [212, 158, 66], [264, 112, 68], [326, 148, 66], [380, 194, 58], [264, 184, 60]];
  for (const [x, y, q] of gumpal) bulat(x, y + 8, q, '#dd9a9c');
  for (const [x, y, q] of gumpal) bulat(x - 4, y - 5, q * 0.9, '#f0bdba');
  for (const [x, y, q] of gumpal) {
    for (let i = 0; i < 44; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * q;
      bulat(x + Math.cos(a) * d, y + Math.sin(a) * d, 5 + r() * 5, ['#fbe4de', '#f7d0cc', '#e9a9aa', '#fff3ec'][Math.floor(r() * 4)]);
    }
  }
  for (const [x, y] of [[128, 226], [196, 212], [236, 150], [292, 196], [318, 118], [352, 212], [404, 206], [172, 164]]) {
    bulat(x, y, 13, '#d9702f');
    bulat(x - 1, y - 1, 11.5, '#f0943f');
    bulat(x - 4, y - 5, 3.5, '#ffd08a');
  }

  // Kelopak yang terbawa angin ke arah laut.
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? '#fbe0da' : '#f3b9b8';
    g.beginPath();
    g.ellipse(390 + r() * 220, 210 + r() * 210, 6, 3.4, r() * 3, 0, Math.PI * 2);
    g.fill();
  }

  // Tepi krem seperti kertas lukisan.
  g.strokeStyle = '#f4e8d0';
  g.lineWidth = 20;
  g.strokeRect(10, 10, W - 20, H - 20);
}

/** Dipasang di dalam grup menara, jadi ikut terangkat saat menara disorot. */
export default function LukisanMenara() {
  const peta = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    if (g) lukis(g);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  useEffect(() => () => peta.dispose(), [peta]);
  return (
    <mesh position={[0.0015, 0.4485, -0.105]} rotation={[0, Math.PI, 0]} userData={{ noBatch: true, noCast: true, walkIgnore: true }} receiveShadow>
      <planeGeometry args={[0.444, 0.361]} />
      <meshStandardMaterial map={peta} roughness={0.9} />
    </mesh>
  );
}
