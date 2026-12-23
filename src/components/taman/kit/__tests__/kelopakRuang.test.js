import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BENDA_LUCU } from '../../sanggar/layout';
import { boleh as bolehSanggar } from '../../sanggar/layout';
import { BUNGA, LENTERA_SENTUH, SOROT, TIRAI_SENTUH, boleh as bolehTeater, lantaiY, penontonSentuh } from '../../teater/layout';
import { RUANG_KELOPAK, ambilKelopak, jumlahKelopak, kabarKelopak, kabarKelopakBaru } from '../kelopakRuang';
import { pisahGeometri } from '../pisahGeometri';

const TEATER = [...BUNGA, ...SOROT, ...LENTERA_SENTUH, ...TIRAI_SENTUH, ...penontonSentuh([0, 7, 14, 21, 28])];

/** Ada tempat berdiri yang cukup dekat untuk menyentuh benda ini? */
const terjangkau = (b, boleh, lantai, eye) => {
  const [x, y, z] = b.pusat ?? b.poros;
  for (let i = -70; i <= 70; i += 2) for (let k = -90; k <= 90; k += 2) if (boleh(i / 10, k / 10, false) && Math.hypot(i / 10 - x, lantai(i / 10, k / 10) + eye - y, k / 10 - z) < (b.jangkau ?? 4) - 0.3) return true;
  return false;
};

describe('kelopak di dalam ruangan', () => {
  it('tiap kelopak disimpan tepat satu benda, dan bendanya terjangkau', () => {
    for (const [ruang, daftar, boleh, lantai, eye] of [['sanggar', BENDA_LUCU, bolehSanggar, () => 0, 1.45], ['teater', TEATER, bolehTeater, lantaiY, 1.5]]) {
      expect(daftar.filter((b) => b.kelopak).map((b) => b.kelopak).sort()).toEqual(RUANG_KELOPAK[ruang].isi.map((k) => k.id).sort());
      expect(new Set(daftar.map((b) => b.id)).size).toBe(daftar.length);
      for (const b of daftar.filter((q) => q.kelopak)) expect(terjangkau(b, boleh, lantai, eye), b.id).toBe(true);
    }
  });

  it('dihitung sekali, dan yang tidak dikenal ditolak', () => {
    expect(ambilKelopak('sanggar', 'gong')).toBe(true);
    expect(ambilKelopak('sanggar', 'gong')).toBe(false);
    expect(ambilKelopak('teater', 'gong')).toBe(false);
    expect(jumlahKelopak('sanggar')).toBe(1);
    expect(kabarKelopak('sanggar')).toContain('1 dari 5');
    expect(kabarKelopakBaru('sanggar', 'gong')[0]).toBe('Kelopak gong');
    for (const k of RUANG_KELOPAK.sanggar.isi) ambilKelopak('sanggar', k.id);
    expect(kabarKelopakBaru('sanggar', 'tas')).toEqual(['Bunga Selendang mekar', RUANG_KELOPAK.sanggar.penutup]);
  });

  it('pisahGeometri: segitiga di dalam kotak keluar, sisanya utuh', () => {
    const a = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    const b = new THREE.BoxGeometry(1, 1, 1).toNonIndexed().translate(5, 0, 0);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a.attributes.position.array, ...b.attributes.position.array], 3));
    const { sisa, potong } = pisahGeometri(g, [{ id: 'b', kotak: [4, -1, -1, 6, 1, 1], poros: [5, 0, 0] }]);
    expect(sisa.index.count).toBe(36);
    expect(potong.b.index.count).toBe(36);
    potong.b.computeBoundingBox();
    expect(potong.b.boundingBox.min.x).toBeCloseTo(-0.5);
  });
});
