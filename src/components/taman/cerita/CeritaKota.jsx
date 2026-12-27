/**
 * Benda dan tokoh cerita Tas Pos di kota (mode jalan kaki): petugas di peron
 * Stasiun Kota, tas di bangkunya sampai dibawa, dan setumpuk daun di bawah pohon
 * kampung sesudah surat pertama sampai.
 */
import React, { useEffect, useLayoutEffect, useMemo, useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { merge, place, roundedBox, taperedTube } from '../kit/geometry';
import { paint } from '../kit/paint';
import { makeRng } from '../kit/rng';
import { linimasaActive } from '../peta/linimasa/layout';
import { islandGroundY } from '../peta/PetaIsland';
import { BANGKU_KAMPUNG, KAMPUNG, KIOS } from '../peta/town/tataLetak';
import { playSfx } from '../../../lib/townSfx';
import { kabari } from '../peta/walk/jelajah';
import LenteraDepan from './LenteraDepan';
import PenutupKota from './PenutupKota';
import { KOTAK_MEJA } from './mejaPanjang';
import { tiangTasGeo } from './mejaKit';
import { halangi } from '../peta/wargaNav';
import LoncengSumur from './LoncengSumur';
import StoplesLabel from './StoplesLabel';
import Tokoh from './Tokoh';
import { PETUGAS_DI, TAS_DI, adeganPetugas } from './tempat';
import { SURAT } from './naskah';
import { bukaAdegan, getAdegan, getTas, subscribeTas } from './tasPos';

const KEEP = ['position', 'normal', 'color'];
const DIAM = { walkIgnore: true, noBatch: true };
const noRay = () => null;
const SAPA = { walkHint: 'Sapa', walkActor: 0.17 };
const PETUGAS_SPEC = {
  body: 'stout',
  outfit: 'shirt',
  top: '#3f6f8f',
  bottom: '#2f3a4a',
  cuff: '#e0b860',
  skin: '#d8b090',
  hair: '#4a3a30',
  hairStyle: 'short',
  gear: ['beret'],
  hatColor: '#2f4a63',
  shoes: '#2a2220',
  seed: 71,
};

/** Tas kulit kecil dengan tali yang disambung rami dan ujung amplop yang mengintip. */
function tasGeo() {
  const b = (w, h, d, r, c, p, rot = [0, 0, 0]) => paint(place(roundedBox(w, h, d, r), { p, r: rot }), c);
  const tali = [[-0.075, 0.09, 0], [-0.06, 0.15, 0.004], [0, 0.178, 0.008], [0.06, 0.15, 0.004], [0.075, 0.09, 0]].map((p) => new THREE.Vector3(...p));
  return merge(
    [
      b(0.17, 0.115, 0.06, 0.016, '#a4683c', [0, 0.0575, 0]),
      b(0.176, 0.07, 0.016, 0.007, '#8a5230', [0, 0.088, 0.031]),
      b(0.176, 0.016, 0.07, 0.007, '#8a5230', [0, 0.118, 0.0]),
      b(0.022, 0.026, 0.01, 0.004, '#e0b45c', [0, 0.056, 0.04]),
      b(0.09, 0.05, 0.004, 0.0015, '#fbf3e0', [-0.025, 0.137, -0.012], [0.05, 0, 0.12]),
      b(0.085, 0.05, 0.004, 0.0015, '#f3d9c4', [0.03, 0.132, -0.004], [0.02, 0, -0.1]),
      paint(taperedTube(tali, 0.005, 0.005, { segments: 24, radial: 7, lump: 0.05 }), '#8a5230'),
      paint(taperedTube([tali[2].clone().add(new THREE.Vector3(-0.02, 0, 0)), tali[2], tali[2].clone().add(new THREE.Vector3(0.02, -0.001, 0))], 0.0085, 0.0085, { segments: 8, radial: 7 }), '#e6d2a0'),
    ],
    KEEP,
  );
}

const DAUN = ['#d98a3c', '#e6b24a', '#c4673a', '#9fae56'];
/** Setumpuk daun: tiap helai melengkung, bertumpuk rapat di tengah. */
function daunGeo() {
  const rng = makeRng(83);
  const list = [];
  for (let i = 0; i < 70; i++) {
    const a = rng() * Math.PI * 2;
    const r = 0.21 * Math.sqrt(rng());
    const s = new THREE.Shape();
    const w = 0.02 + rng() * 0.008;
    s.moveTo(0, -0.045);
    s.quadraticCurveTo(w * 1.4, -0.005, 0, 0.045);
    s.quadraticCurveTo(-w * 1.4, -0.005, 0, -0.045);
    const g = new THREE.ShapeGeometry(s, 5);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) p.setZ(k, 9 * p.getX(k) ** 2 + 2.2 * p.getY(k) ** 2);
    g.computeVertexNormals();
    const y = 0.012 + 0.1 * (1 - r / 0.21) ** 1.3 * (0.35 + 0.65 * rng());
    list.push(paint(place(g, { p: [Math.cos(a) * r, y, Math.sin(a) * r], r: [-Math.PI / 2 + (rng() - 0.5) * 0.7, (rng() - 0.5) * 0.7, rng() * 6.28] }), DAUN[Math.floor(rng() * DAUN.length)]));
  }
  return merge(list, KEEP);
}

function Benda({ buat, at, yaw = 0, dua = false, onClick }) {
  const geo = useMemo(() => buat(), [buat]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} position={at} rotation={[0, yaw, 0]} castShadow receiveShadow userData={onClick ? { ...DIAM, walkHint: 'Lihat tas' } : DIAM} {...(onClick ? { onClick } : { raycast: noRay })}>
      <meshStandardMaterial vertexColors roughness={0.72} side={dua ? THREE.DoubleSide : THREE.FrontSide} />
    </mesh>
  );
}

// Setumpuk daun di sisi timur laut bangku melingkar, di luar jalan sapu.
const DAUN_DI = [KAMPUNG.x + Math.cos(-2.3) * (BANGKU_KAMPUNG.r + 0.42), 0, KAMPUNG.z + Math.sin(-2.3) * (BANGKU_KAMPUNG.r + 0.42)];
// Stoples berlabel di meja lapak selai, di sela dua peti buah, menghadap pembeli.
const LAPAK_SELAI = KIOS[2];
const STOPLES_DI = new THREE.Vector3(0.135, 0.422, 0.27).applyAxisAngle(new THREE.Vector3(0, 1, 0), LAPAK_SELAI.rot).add(new THREE.Vector3(...LAPAK_SELAI.pos)).toArray();
let diajak = false;

export default function CeritaKota() {
  const tas = useSyncExternalStore(subscribeTas, getTas);
  const adegan = useSyncExternalStore(subscribeTas, getAdegan);
  // Undangan pertama, sekali per kunjungan dan hanya bila belum pernah diambil.
  useEffect(() => {
    if (tas.mulai || diajak) return undefined;
    const t = setTimeout(() => {
      diajak = true;
      kabari('Petugas stasiun mencari seseorang', 'Katanya ada tas yang ketinggalan di kereta.');
    }, 26000);
    return () => clearTimeout(t);
  }, [tas.mulai]);
  const y = linimasaActive() ? islandGroundY(PETUGAS_DI.x, PETUGAS_DI.z) : null;
  const mulai = () => bukaAdegan(adeganPetugas(), 'petugas');
  const meja = tas.sampai.length === SURAT.length;
  // Warga berjalan memutari mejanya.
  useLayoutEffect(() => {
    halangi(meja ? KOTAK_MEJA : null);
  }, [meja]);
  return (
    <>
      {y !== null && <Tokoh spec={PETUGAS_SPEC} at={[PETUGAS_DI.x, y, PETUGAS_DI.z]} yaw={PETUGAS_DI.yaw} bicara={adegan?.dengan === 'petugas'} onSapa={mulai} data={SAPA} />}
      {y !== null && !tas.mulai && <Benda buat={tasGeo} at={[TAS_DI.x, y + 0.178, TAS_DI.z]} yaw={TAS_DI.yaw + 0.15} onClick={(e) => { e.stopPropagation(); mulai(); }} />}
      {meja && <PenutupKota tas={tas} />}
      {y !== null && tas.tamat && (
        <group position={[TAS_DI.x, y + 0.178, TAS_DI.z]} rotation={[0, TAS_DI.yaw, 0]}>
          <Benda buat={tiangTasGeo} at={[0, 0, -0.03]} />
          <Benda buat={tasGeo} at={[0, 0.365, 0.075]} onClick={(e) => { e.stopPropagation(); playSfx('paperSlide'); kabari('Satu amplop di dalam tas', tas.tulisan || 'Amplopnya kosong. Isi sendiri, ya.'); }} />
        </group>
      )}
      {tas.sampai.includes('daun') && <Benda buat={daunGeo} at={DAUN_DI} dua />}
      {tas.sampai.includes('sumur') && <LoncengSumur />}
      {tas.warna !== null && <LenteraDepan warna={tas.warna} />}
      {tas.label !== null && <StoplesLabel at={STOPLES_DI} yaw={LAPAK_SELAI.rot} skala={0.48} label={tas.label} />}
    </>
  );
}
