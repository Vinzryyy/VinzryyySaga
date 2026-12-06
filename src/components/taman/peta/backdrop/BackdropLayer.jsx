/**
 * Peta — Lapisan latar: prasasti, pohon mati, rumah, langit dan kehidupan yang kembali.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import React, { Suspense, lazy } from 'react';
import { MAP_THRESHOLDS } from '../constants';
import { TierReveal } from '../TierReveal';
import { DeadTrees } from '../town/trees';
import { RestoredHouses } from '../town/houses';
import { BirdsFlock, Moon, ShootingStar, Stars } from './sky';
import { ApricotPetals, Butterflies, Fireflies } from './life';
import { PrasastiQuotes } from './PrasastiQuotes';
// Set era kering dimuat terpisah, hanya selama kota belum pulih.
const DroughtBackdrop = lazy(() => import('../drought/DroughtLayers').then((m) => ({ default: m.DroughtBackdrop })));

export const PetaBackdropLayer = React.memo(function PetaBackdropLayer({
  modalOpen,
  islandMode,
  golden,
  isMobile,
  purified,
  armeniacaCount,
  onOmikujiClick,
}) {
  return (
    <>
      {/* Prasasti quotes — 3 fragmen worldbuilding scattered di scene.
          Hidden saat modal open biar gak overlap text dengan card. */}
      {!modalOpen && <PrasastiQuotes />}
      {/* Pohon mati (sisa hutan) SELALU tampil, kering maupun pulih: luka
          kota tidak dihapus ("yang bertahan, bukan yang utuh dari awal").
          Semua yang lain dari era kering (reruntuhan cakrawala, debu,
          kembaran rusak taman, puing badai, rumah runtuh, burung nasar)
          ada di drought/DroughtLayers dan dimuat hanya saat belum pulih. */}
      <DeadTrees isMobile={isMobile} purified={purified} />
      {!purified && (
        <Suspense fallback={null}>
          <DroughtBackdrop isMobile={isMobile} armeniacaCount={armeniacaCount} onOmikujiClick={onOmikujiClick} />
        </Suspense>
      )}
      {/* m6 — Fireflies + Butterflies (water-area life saat telaga pulih). */}
      <TierReveal
        unlocked={purified || armeniacaCount >= MAP_THRESHOLDS.r3Restore}
        duration={2}
      >
        <Fireflies isMobile={isMobile} />
        <Butterflies isMobile={isMobile} />
      </TierReveal>
      {/* m65 — RestoredHouses + BirdsFlock (rumah pulih + kawanan
              burung balik). */}
      <TierReveal
        unlocked={purified || armeniacaCount >= MAP_THRESHOLDS.r5Restore}
        duration={2.2}
      >
        <RestoredHouses night={islandMode ? 1 - golden : 0} />
        <BirdsFlock />
      </TierReveal>
      {/* m7 — ApricotPetals (delicate floating celebration, full
              purified only). */}
      <TierReveal unlocked={purified} duration={2.5}>
        <ApricotPetals count={isMobile ? 30 : 50} />
      </TierReveal>
      {/* Bintang hanya saat langit pulau sudah gelap. */}
      {(!islandMode || golden < 0.45) && <Stars count={isMobile ? 50 : 90} />}
      <Moon />
      {/* Self-scheduled shooting star — fires 12-37s antar shots,
          random arc across sky perimeter. Existing component yang
          udah well-built tapi belum di-render. */}
      <ShootingStar />
    </>
  );
});
