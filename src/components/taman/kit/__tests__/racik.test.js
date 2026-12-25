import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { mulaiRacik, sentuhSemua } from '../racik';

const kotak = (nama) => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ name: nama }));

/** Tiruan three + R3F: yang diracik dicatat, yang digambar juga. */
function panggung({ subscribers = [], paralel = true } = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const catatan = [];
  const programs = [];
  let target = null;
  const gl = {
    info: { programs },
    getRenderTarget: () => target,
    setRenderTarget: vi.fn((t) => { target = t; }),
    initTexture: vi.fn((t) => catatan.push(`unggah ${t.name}`)),
    render: vi.fn(() => catatan.push('gambar')),
    compile: vi.fn((bagian) => bagian.traverse((o) => {
      const { material } = o;
      if (!material || programs.some((p) => p.material === material)) return;
      const p = { material, target, siap: !paralel, isReady: () => p.siap, getUniforms: () => catatan.push(`sentuh ${material.name}`), getAttributes() {} };
      programs.push(p);
    })),
  };
  const state = {
    gl, scene, camera,
    clock: { oldTime: 0, elapsedTime: 0 },
    invalidate: vi.fn(),
    internal: { active: true, subscribers },
  };
  state.advance = vi.fn(() => {
    for (const s of subscribers) s.ref.current(state, 0.001);
    if (!subscribers.some((s) => s.priority > 0)) gl.render(scene, camera);
  });
  const store = { getState: () => state };
  for (const s of subscribers) s.store = store;
  return { store, state, gl, scene, camera, programs, catatan, siapkan: () => programs.forEach((p) => { p.siap = true; }) };
}

describe('meracik sebelum gambar pertama', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }));
  afterEach(() => vi.useRealTimers());

  it('menahan frame sampai semua program siap, lalu menggambar', () => {
    const p = panggung();
    p.scene.add(kotak('a'), kotak('b'), kotak('c'));
    const onSiap = vi.fn();
    mulaiRacik(p.store, onSiap);
    vi.advanceTimersByTime(500);
    expect(p.programs.map((q) => q.material.name).sort()).toEqual(['a', 'b', 'c']);
    // Tanpa composer (HP) gambarnya langsung ke layar.
    expect(p.programs.every((q) => q.target === null)).toBe(true);
    expect(p.catatan).toEqual([]);
    expect(p.state.internal.active).toBe(false);

    p.siapkan();
    vi.advanceTimersByTime(500);
    expect(p.catatan.at(-1)).toBe('gambar');
    expect(p.catatan.filter((c) => c === 'gambar')).toHaveLength(1);
    expect(p.catatan.slice(0, -1).sort()).toEqual(['sentuh a', 'sentuh b', 'sentuh c']);
    expect(p.state.internal.active).toBe(true);
    expect(p.state.invalidate).toHaveBeenCalled();
    expect(onSiap).toHaveBeenCalledTimes(1);
  });

  it('isi yang datang selagi meracik ikut diracik, yang tersembunyi tidak', () => {
    const p = panggung();
    const rahasia = kotak('rahasia');
    rahasia.visible = false;
    p.scene.add(kotak('a'), rahasia);
    mulaiRacik(p.store);
    vi.advanceTimersByTime(200);
    p.scene.add(kotak('susulan'));
    p.siapkan();
    vi.advanceTimersByTime(200);
    expect(p.programs.map((q) => q.material.name)).toEqual(['a', 'susulan']);
    expect(p.catatan).not.toContain('gambar');
    p.siapkan();
    vi.advanceTimersByTime(200);
    expect(p.catatan).toContain('gambar');
  });

  it('penyangga milik composer hanya dipasang oleh composer sendiri', () => {
    const penyangga = new THREE.WebGLRenderTarget(4, 4);
    // Seperti lapisan efek: satu mesh, bahannya diganti sebelum tiap gambar.
    const lapisan = kotak('kabur');
    const [kabur, akhir] = [lapisan.material, new THREE.MeshBasicMaterial({ name: 'akhir' })];
    const biasa = vi.fn();
    const composer = vi.fn(({ gl, scene, camera }) => {
      gl.setRenderTarget(penyangga);
      gl.render(scene, camera);
      lapisan.material = kabur;
      gl.render(lapisan, camera);
      gl.setRenderTarget(null);
      lapisan.material = akhir;
      gl.render(lapisan, camera);
    });
    const p = panggung({ subscribers: [{ priority: 0, ref: { current: biasa } }, { priority: 1, ref: { current: composer } }] });
    p.scene.add(kotak('a'), kotak('b'), kotak('c'), kotak('d'));
    mulaiRacik(p.store);
    vi.advanceTimersByTime(300);
    const untuk = Object.fromEntries(p.programs.map((q) => [q.material.name, q.target]));
    expect(untuk.akhir).toBeNull();
    for (const n of ['a', 'b', 'c', 'd', 'kabur']) {
      expect(untuk[n]).not.toBeNull();
      expect(untuk[n]).not.toBe(penyangga);
    }
    expect(p.gl.setRenderTarget.mock.calls.filter(([t]) => t === penyangga)).toHaveLength(composer.mock.calls.length);
    expect(p.gl.getRenderTarget()).toBeNull();
    expect(biasa).toHaveBeenCalled();
    expect(p.catatan).not.toContain('gambar');
  });

  it('tekstur diunggah satu per satu sebelum gambar pertama', () => {
    const p = panggung();
    const o = kotak('a');
    const [peta, kosong] = [new THREE.CanvasTexture({ width: 4, height: 4 }), new THREE.Texture()];
    Object.assign(peta, { name: 'peta' });
    Object.assign(o.material, { map: peta, alphaMap: kosong });
    p.scene.add(o, new THREE.Mesh(o.geometry, o.material));
    mulaiRacik(p.store);
    vi.advanceTimersByTime(200);
    p.siapkan();
    vi.advanceTimersByTime(200);
    expect(p.catatan).toEqual(['unggah peta', 'sentuh a', 'gambar']);
  });

  it('yang tidak kunjung siap tidak menahan gambar selamanya', () => {
    const p = panggung();
    p.scene.add(kotak('a'));
    mulaiRacik(p.store);
    vi.advanceTimersByTime(19000);
    expect(p.state.internal.active).toBe(false);
    vi.advanceTimersByTime(2000);
    expect(p.state.internal.active).toBe(true);
    expect(p.catatan).toContain('gambar');
  });

  it('kalau gagal, frame biasa tetap jalan dan gl.render kembali seperti semula', () => {
    const rusak = vi.fn(() => { throw new Error('coba'); });
    const p = panggung({ subscribers: [{ priority: 1, ref: { current: rusak } }] });
    const { render } = p.gl;
    p.state.advance = vi.fn();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mulaiRacik(p.store);
    expect(p.gl.render).toBe(render);
    expect(p.state.internal.active).toBe(true);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('berhenti kalau halamannya ditutup', () => {
    const p = panggung();
    p.scene.add(kotak('a'));
    const berhenti = mulaiRacik(p.store);
    berhenti();
    p.siapkan();
    vi.advanceTimersByTime(30000);
    expect(p.catatan).toEqual([]);
  });

  it('sentuhSemua melewati yang belum siap dan memberi jeda sesudah yang lama', async () => {
    const program = (nama, siap, lama) => ({ isReady: () => siap, getAttributes() {}, getUniforms: vi.fn(() => { vi.advanceTimersByTime(lama); urut.push(nama); }) });
    const urut = [];
    const gl = { info: { programs: [program('berat', true, 60), program('belum', false, 0), program('ringan', true, 0)] } };
    const beres = sentuhSemua(gl);
    expect(urut).toEqual(['berat']);
    await vi.advanceTimersByTimeAsync(16);
    await beres;
    expect(urut).toEqual(['berat', 'ringan']);
  });
});
