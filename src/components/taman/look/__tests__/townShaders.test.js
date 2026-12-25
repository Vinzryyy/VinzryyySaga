import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { TOWN_DEFAULTS, townDefines } from '../townShaders';
import { townMaterial } from '../../kit/materials';

// Urutan three: kunci program dulu, lalu (kalau programnya baru) onBeforeCompile.
const racik = (m) => {
  const kunci = m.customProgramCacheKey();
  const shader = { uniforms: { uTown: { value: new THREE.Vector4(...TOWN_DEFAULTS) } }, vertexShader: '', fragmentShader: '' };
  m.onBeforeCompile(shader);
  return { kunci: JSON.stringify(m.defines) + kunci, town: shader.uniforms.uTown.value };
};

describe('angka look per material', () => {
  it('beda angka tetap satu program, angkanya sampai lewat uniform', () => {
    const a = racik(townMaterial('#ffffff', { amp: 0.12, dirt: 0.4, scale: 2.4, grime: 0.15 }));
    const b = racik(townMaterial('#ffffff', { amp: 0.05, dirt: 0.08, scale: 3, grime: 0 }));
    expect(a.kunci).toBe(b.kunci);
    expect(a.kunci).not.toContain('TOWN_AMP');
    expect(a.town.toArray()).toEqual([0.12, 0.4, 2.4, 0.15]);
    expect(b.town.toArray()).toEqual([0.05, 0.08, 3, 0]);
  });

  it('tanpa angka memakai angka bawaan', () => {
    expect(racik(new THREE.MeshStandardMaterial()).town.toArray()).toEqual(TOWN_DEFAULTS);
  });

  it('angka yang diganti belakangan ikut terpakai di program yang sama', () => {
    const m = townMaterial('#ffffff', { amp: 0.12, dirt: 0.4, scale: 2.4, grime: 0.15 });
    const { town, kunci } = racik(m);
    m.defines.TOWN_DIRT = '0.9000';
    expect(racik(m).kunci).toBe(kunci);
    expect(town.toArray()).toEqual([0.12, 0.9, 2.4, 0.15]);
  });

  it('material dengan onBeforeCompile sendiri tetap memakai define', () => {
    const m = townMaterial('#ffffff', { amp: 0.12, dirt: 0.4, scale: 2.4, grime: 0.15 });
    const dasar = m.onBeforeCompile;
    // Beberapa pengait memanggil yang sebelumnya sebagai fungsi biasa.
    m.onBeforeCompile = (shader) => dasar(shader);
    const { kunci, town } = racik(m);
    expect(kunci).toContain('"TOWN_DIRT":"0.4000"');
    expect(town.toArray()).toEqual(TOWN_DEFAULTS);
  });

  it('nilai per titik milik StaticBatch tidak disentuh', () => {
    const m = new THREE.MeshStandardMaterial();
    m.defines.TOWN_AMP = 'vBatchTown.x';
    expect(racik(m).kunci).toContain('vBatchTown.x');
  });

  it('townDefines sama sebelum dan sesudah angkanya dipindah', () => {
    const m = townMaterial('#ffffff', { amp: 0.12, dirt: 0.4, scale: 2.4, grime: 0.15 });
    const sebelum = townDefines(m);
    racik(m);
    expect(m.defines).toEqual({ STANDARD: '' });
    expect(townDefines(m)).toEqual(sebelum);
  });

  it('shader bawaan three membaca uTown', () => {
    for (const { fragmentShader, uniforms } of [THREE.ShaderLib.standard, THREE.ShaderLib.physical]) {
      expect(fragmentShader).toContain('uniform vec4 uTown;');
      expect(uniforms.uTown.value.toArray()).toEqual(TOWN_DEFAULTS);
    }
  });
});
