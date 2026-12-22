/**
 * Peta — Lapisan latar: prasasti, pohon mati, rumah, langit dan kehidupan yang kembali.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import React from 'react';
import { TierReveal } from '../TierReveal';
import { DeadTrees } from '../town/trees';
import { RestoredHouses } from '../town/houses';
import { BirdsFlock, Moon, ShootingStar, Stars } from './sky';
import { ApricotPetals, Butterflies, Fireflies } from './life';
import { PrasastiQuotes } from './PrasastiQuotes';

export const PetaBackdropLayer = React.memo(function PetaBackdropLayer({
  modalOpen,
  golden,
  isMobile,
}) {
  return (
    <>
      {/* Prasasti quotes — 3 fragmen worldbuilding scattered di scene.
          Hidden saat modal open biar gak overlap text dengan card. */}
      {!modalOpen && <PrasastiQuotes />}
      {/* Pohon mati (sisa hutan) tetap tampil setelah kota pulih: luka
          kota tidak dihapus ("yang bertahan, bukan yang utuh dari awal"). */}
      <DeadTrees isMobile={isMobile} />
      {/* m6 — Fireflies + Butterflies (water-area life saat telaga pulih). */}
      <TierReveal
        unlocked
        duration={2}
      >
        <Fireflies isMobile={isMobile} />
        <Butterflies isMobile={isMobile} />
      </TierReveal>
      {/* m65 — RestoredHouses + BirdsFlock (rumah pulih + kawanan
              burung balik). */}
      <TierReveal
        unlocked
        duration={2.2}
      >
        <RestoredHouses night={1 - golden} />
        <BirdsFlock />
      </TierReveal>
      {/* m7 — ApricotPetals (delicate floating celebration, full
              purified only). */}
      <TierReveal unlocked duration={2.5}>
        <ApricotPetals count={isMobile ? 30 : 50} />
      </TierReveal>
      {/* Bintang hanya saat langit pulau sudah gelap. */}
      {(golden < 0.45) && <Stars count={isMobile ? 50 : 90} />}
      <Moon />
      {/* Self-scheduled shooting star — fires 12-37s antar shots,
          random arc across sky perimeter. Existing component yang
          udah well-built tapi belum di-render. */}
      <ShootingStar />
    </>
  );
});
