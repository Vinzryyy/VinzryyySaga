/**
 * Bandung Selatan yang tampak (letak dan bentuknya di selatan.js): padang,
 * bukit kebun teh, jalan bata ke peron kereta cepat, dan jalan tanah yang
 * memutar lewat puncaknya. Bingkai lokal Pulau Bandung.
 */
import React, { useEffect, useMemo } from 'react';
import { useBakedProps } from '../../kit/BakedProps';
import { insetLama } from './bandung';
import { SOFT } from './bandungAlat';
import { lampLit } from './cahayaBandung';
import { Perabot, buatBata, buatSetapak, buatTanah, rumpun, useBahanTanah } from './PulauBandungTimur';
import { BANGKU_SELATAN, JALAN_PERON, LAMPU_SELATAN, SELATAN, SETAPAK_SELATAN, selatanH, selatanInset, selatanPlants } from './selatan';
import { timurInset } from './timur';
import { TumbuhanNyata } from './tumbuhanNyata';

const noRay = () => null;
const tanahLain = (x, z) => Math.max(insetLama(x, z), timurInset(x, z));

export default function PulauBandungSelatan() {
  const mat = useBahanTanah();
  const geo = useMemo(() => ({ tanah: buatTanah(SELATAN, selatanInset, selatanH, tanahLain), jalan: buatBata(JALAN_PERON), setapak: SETAPAK_SELATAN.map((P, i) => buatSetapak(P, i + 3, selatanH)) }), []);
  useEffect(() => () => [geo.tanah, geo.jalan, ...geo.setapak].forEach((g) => g.dispose()), [geo]);
  return (
    <>
      <mesh geometry={geo.tanah} material={mat.tanah} receiveShadow userData={SOFT} />
      <mesh geometry={geo.jalan} material={mat.rindang} receiveShadow userData={SOFT} />
      {geo.setapak.map((g, i) => (
        <mesh key={i} geometry={g} material={mat.setapak} receiveShadow userData={SOFT} raycast={noRay} />
      ))}
    </>
  );
}

const bungkus = (m) => lampLit(m);
export function TanamanSelatan({ lite, close }) {
  const baked = useBakedProps();
  const tanaman = useMemo(() => rumpun(selatanPlants(lite), lite, selatanH), [lite]);
  if (!baked) return null;
  return <TumbuhanNyata tanaman={tanaman} lite={lite} dekat={close} kunci="bandung" bungkus={bungkus} />;
}

export const PerabotSelatan = () => <Perabot bangku={BANGKU_SELATAN} lampu={LAMPU_SELATAN} tinggi={selatanH} />;
