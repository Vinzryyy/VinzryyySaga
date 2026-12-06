/**
 * Peta — Lapisan kota: tanah, tanaman, taman Jepang, jalan, festival dan warga, muncul per tingkat pemulihan.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import React, { Suspense, lazy } from 'react';
import QuadrantFill from '../QuadrantFill';
import ReturningResidents from '../ReturningResidents';
import TownVillagers from '../TownVillagers';
import AtmosphericFireflies from '../AtmosphericFireflies';
import FestivalDecorations from '../FestivalDecorations';
import MiracleStreetLamps from '../MiracleStreetLamps';
import JapaneseFestivalDecor from '../JapaneseFestivalDecor';
import GroundDetails from '../GroundDetails';
import FallingLeaves from '../FallingLeaves';
import { MAP_THRESHOLDS } from '../constants';
import PetaIsland from '../PetaIsland';
import { TierReveal } from '../TierReveal';
import {
  FirstBloom,
  FlowerClusters,
  GrassBlades,
  MossyBoulders,
  MushroomClusters,
  SaplingCluster,
  VineCreeps,
  WildflowerBushes,
} from './greenery';
import { DeadTreeRevival, ProgressiveTrees } from './trees';
import { PetaWindClock } from './petaLeaf';
import { FestivalGlowClock } from './festivalKit';
import PetaMeadow from '../PetaMeadow';
import { BakedPropsProvider } from '../../kit/BakedProps';
import {
  BambooCluster,
  Cattails,
  JizoStatue,
  KoiShadows,
  LotusPads,
  MossyRimStones,
  SteppingStones,
  StoneBirdbath,
  Tsukubai,
  WaterMist,
  WaterRipples,
  WoodenSignpost,
  WoodenTorii,
} from './garden';
import {
  AmbientProps,
  CobblestonePath,
  MarketStalls,
  PathWaymarkers,
  PetaFootprintTrails,
  StoneLanterns,
  StringLights,
  TownBell,
  TownSignpost,
  WaterWell,
  WoodenBenches,
} from './street';
import { ChimneySmoke } from './houses';
import {
  FestivalLanternPoles,
  FestivalLanterns,
  FestivalPetals,
  FloatingPaperLanterns,
  Hammock,
  HopeEcho,
  LegacyMonument,
  MilestoneBurst,
  OmikujiRack,
  OmikujiStrips,
  WindChimes,
} from './festival';
import { WateringDroplets, WindDriftParticles } from './particles';
import Linimasa from '../linimasa/Linimasa';
// Lantai era kering dimuat terpisah, hanya selama kota belum pulih.
const DroughtGround = lazy(() => import('../drought/DroughtLayers').then((m) => ({ default: m.DroughtGround })));

// Fase 1.5 (performa): isi kota yang tidak bergantung pada hover atau klik
// dipisah ke dua lapisan React.memo. Dulu tiap hover landmark merender
// ulang semua komponen di bawah ini (satu frame 50–130 ms di dev); kini
// hover hanya menyentuh landmark-nya, halo, tooltip dan OrbitControls.
// Membungkus komponen tidak menambah objek three, jadi urutan adegan sama.
export const PetaTownLayer = React.memo(function PetaTownLayer({
  islandMode,
  golden,
  isMobile,
  purified,
  purifyProgress,
  armeniacaCount,
  armeniacaLoaded,
  omikujiDrawn,
  onOmikujiClick,
}) {
  return (
    // Properti festival Blender (scripts/blender/peta_festival.py): yatai,
    // kios, shōrō, tiang tirai, torii, tiang lentera dan lampu jalan. Dimuat
    // setelah kota mulai pulih; sebelumnya dan selama memuat = versi kit.
    <BakedPropsProvider
      name="peta-festival"
      relief={0.5}
      enabled={purified || armeniacaCount >= MAP_THRESHOLDS.r5Restore}
    >
      {/* Perabot jalan Blender (scripts/blender/peta_jalan.py): sumur,
          papan arah, bangku, kursi, peti, rak omikuji, lonceng angin,
          hammock, monumen, lentera apung, karangan, penanda, tali umbul. */}
      <BakedPropsProvider name="peta-jalan" relief={0.6} enabled={purified || armeniacaCount >= 4500}>
      {/* Tanaman kecil dan batu Blender (scripts/blender/peta_tanaman.py). */}
      <BakedPropsProvider
        name="peta-tanaman"
        relief={0.6}
        enabled={purified || armeniacaCount >= MAP_THRESHOLDS.r4Unlock}
      >
      {/* Revamp: pulau diorama (dataran + teras + pantai + air + langit)
          menggantikan lantai 40×40 bergrid + cincin padang. Keadaan
          kering (dev/arsip) tetap memakai lantai lama. */}
      {/* Angin daun pohon kit (pohon kota, pohon teras, pohon mati yang bertunas). */}
      {islandMode && <PetaWindClock />}
      {/* Nyala chōchin kios festival (redup di sore, penuh malam hari). */}
      {islandMode && <FestivalGlowClock golden={golden} />}
      {/* Padang rumput di dataran pulau (menghindari jalan, bangunan, temuan). */}
      {islandMode && <PetaMeadow isMobile={isMobile} golden={golden} />}
      {/* Jalan Linimasa: perjalanan Eli di seberang selat (kota pulih). */}
      {islandMode && purified && <Linimasa isMobile={isMobile} />}
      {islandMode ? (
        <PetaIsland isMobile={isMobile} golden={golden} />
      ) : (
        // Era kering: lantai lama + cincin kering + siluet hutan (r 18–30,
        // di pulau di atas air, diganti rumpun pohon teras PetaIsland).
        <Suspense fallback={null}>
          <DroughtGround purified={purified} purifyProgress={purifyProgress} count={armeniacaCount} />
        </Suspense>
      )}
      {/* Ground details — break uniform green grid feel:
          Tier A: 6 dirt paths radial dari Pohon → landmarks + trampled
                  circle di base Pohon
          Tier B: 36 grass variation patches (lush/dry mix) + 20 pebbles
          Tier C: 8 leaf piles (apricot/yellow palette) near Pohon + paths
          Render BAREN TamanFloor supaya overlay di atas grass tapi
          di bawah landmark elements. */}
      <GroundDetails loaded={armeniacaLoaded} isMobile={isMobile} />
      {/* Falling leaves — atmospheric daun jatuh always-on, 18 leaves
          desktop / 10 mobile, autumn colors, tumble rotation + sway. */}
      <FallingLeaves loaded={armeniacaLoaded} isMobile={isMobile} />
      {/* MossOverlay sengaja gak di-render — DroughtRing purified udah
          ngasih lush meadow carpet yg lebih lebar, MossOverlay patches
          jadi keliatan banding spot di atasnya. */}
      {/* === Milestone-gated reveals (Phase 2 hybrid) === */}
      {/* Tiap milestone "unlock" elemen baru sesuai narrative tier.
          Variabel mN dideklarasi inline: m3 = count >=3000 OR purified,
          m4 = >=4000, m5 = >=5000, m6 = >=6000, m65 = >=6500,
          m7 = >=7000 (purified). Drought=true purify shortcut ke max. */}
      {/* m2.5 — first bloom (count >=2500): 4 sprout kecil sepanjang
              path gerbang→plaza. Hook visual buat user pertama masuk
              peta (di 2000) — sebelumnya gap sampai r4 di 3000. */}
      <FirstBloom count={armeniacaCount} />
      {/* m3 — Menara Jam unlock; kota mulai inget waktu. Rumput tipis
              + lumut di reruntuhan = sinyal "kehidupan kecil mulai
              kembali". */}
      <TierReveal unlocked={purified || armeniacaCount >= MAP_THRESHOLDS.r4Unlock}>
        <GrassBlades isMobile={isMobile} />
        <MossyBoulders isMobile={isMobile} />
        <SaplingCluster />
      </TierReveal>
      {/* Taman Jepang versi Blender (scripts/blender/peta_taman.py):
          batu, lentera, jizo, tsukubai, tempayan, bambu, teratai, ekor
          kucing, papan, kabel lampu. Selama memuat = versi kit. Torii di
          luar provider ini (modelnya di peta-festival). */}
      <BakedPropsProvider
        name="peta-taman"
        relief={0.6}
        enabled={purified || armeniacaCount >= MAP_THRESHOLDS.r1Restore}
      >
      {/* m4 — Lorong restored + Telaga unlock; bunga liar + vines
              reclaiming ruins. */}
      <TierReveal unlocked={purified || armeniacaCount >= MAP_THRESHOLDS.r1Restore}>
        <WildflowerBushes isMobile={isMobile} />
        <VineCreeps />
        <MossyRimStones />
      </TierReveal>
      {/* m5 — Menara restored + Perpustakaan unlock; paths + light
              fixtures hadir. Kota udah bisa "dilewatin" properly. */}
      <TierReveal unlocked={purified || armeniacaCount >= MAP_THRESHOLDS.r4Restore}>
        <CobblestonePath />
        <SteppingStones />
        <StoneLanterns />
        {!isMobile && <StringLights />}
      </TierReveal>
      {/* m6 — Telaga pulih; air kembali (teratai, koi, ripples, mist,
              tsukubai japanese cuci tangan, birdbath). */}
      <TierReveal unlocked={purified || armeniacaCount >= MAP_THRESHOLDS.r3Restore}>
        <LotusPads />
        <Cattails />
        <KoiShadows />
        <WaterRipples />
        {!isMobile && <WaterMist />}
        <Tsukubai />
        <StoneBirdbath pos={[-1.8, 0, 1.5]} />
      </TierReveal>
      {/* m65 — Panggung restored; shrine elements + bamboo + signposts. */}
      <TierReveal unlocked={purified || armeniacaCount >= MAP_THRESHOLDS.r5Restore}>
        <JizoStatue />
        <WoodenSignpost />
        {!isMobile && <BambooCluster />}
      </TierReveal>
      </BakedPropsProvider>
      <TierReveal unlocked={purified || armeniacaCount >= MAP_THRESHOLDS.r5Restore}>
        <WoodenTorii purified={purified} />
      </TierReveal>
      {/* m7 — Full pulih (purified); delicate touches: floating
              lanterns, festive flowers, fortunes, chimes, hammock. */}
      <TierReveal unlocked={purified}>
        <FlowerClusters isMobile={isMobile} />
        <FloatingPaperLanterns />
        <MushroomClusters />
        <OmikujiRack isMobile={isMobile} onClick={onOmikujiClick}>
          <OmikujiStrips drawn={omikujiDrawn} />
        </OmikujiRack>
        {!isMobile && <WindChimes pos={[-6.5, 1.6, -3.5]} />}
        {!isMobile && <Hammock start={[-7, 1.4, 6]} end={[-4, 1.4, 8]} />}
      </TierReveal>
      <PetaFootprintTrails />
      <PathWaymarkers purified={purified} />
      <HopeEcho count={armeniacaCount} loaded={armeniacaLoaded} />
      {/* LandmarkAuras (4 glow discs di Telaga/Arsip/Menara/Panggung) di-
          disable per user feedback — circle marker ngeganggu, cuma Pohon
          (CenterTree) yg masih punya halo rings. */}
      {/* AulaLandmark di-disable 2026-05-31 — r6 (Aula Galeri) tidak jadi
          rilis. Component, route /armeniacaTown/r6, TamanAula.jsx, dan
          dialog 'aula-reveal' sengaja dibiarkan utuh supaya gampang
          dihidupkan lagi kalau di kemudian hari diaktifkan. */}
      {/* <AulaLandmark /> */}
      {/* Warga balik — post-purified populace ramp. Spawn dari 7500
          (sosok jauh di edge), peak di 10000 (ramai plaza). Bayar
          janji narasi Arme "yang lain butuh waktu balik". */}
      <ReturningResidents
        count={armeniacaCount}
        loaded={armeniacaLoaded}
        isMobile={isMobile}
      />
      {/* Kunang-kunang ambient post-purified (count >= 7000) — fixed
          density 14 (8 mobile), drift+blink di sekitar plaza area.
          Kasih "kota hidup" feeling diluar warga + Pohon. */}
      <AtmosphericFireflies
        count={armeniacaCount}
        loaded={armeniacaLoaded}
        isMobile={isMobile}
        glow={islandMode ? 0.3 + 0.7 * (1 - golden) : 1}
      />
      {/* Festival decorations — banners + gerbang wreath (8000+),
          plaza dance rings (9000+), fireworks + confetti + audience
          silhouettes (9000+). Lengkapin festival vibes existing
          (FestivalLanterns + FestivalPetals). */}
      <FestivalDecorations
        count={armeniacaCount}
        loaded={armeniacaLoaded}
        isMobile={isMobile}
      />
      {/* Lampu jalan miracle — 3 lamp cascade dari 8500-8900, sinkron
          dgn dialog Arme `lampu-pertama` (8500). Bukti silent presence
          warga lain di kota mendekati legacy phase. */}
      <MiracleStreetLamps
        count={armeniacaCount}
        glow={islandMode ? 0.25 + 0.75 * (1 - golden) : 1}
      />
      {/* Japanese matsuri-themed decor — Yatai food stalls + kohaku-maku
          + tanzaku (8000+), TaikoDrum + festival masks + sky lanterns
          (9000+). Tone: rural matsuri (kota kecil yang akhirnya rame
          lagi), bukan Akihabara neon. */}
      <JapaneseFestivalDecor count={armeniacaCount} loaded={armeniacaLoaded} />
      <MilestoneBurst count={armeniacaCount} loaded={armeniacaLoaded} />
      {/* === Reforestation system (A, B, C) === */}
      <ProgressiveTrees count={armeniacaCount} loaded={armeniacaLoaded} purified={purified} />
      <DeadTreeRevival count={armeniacaCount} purified={purified} />
      {/* NE + E quadrant fill — dried bush, rubble pile, burnt stump
          scattered antara CenterTree, Menara, Arsip. Drought-compatible,
          purified-aware (bush bloom, rubble lichen, stump sapling). */}
      <QuadrantFill purified={purified} purifyProgress={purifyProgress} />
      {/* === Bundle 2 — watering payoff + wind drift === */}
      <WateringDroplets purifyProgress={purifyProgress} loaded={armeniacaLoaded} />
      <WindDriftParticles
        purifyProgress={purifyProgress}
        loaded={armeniacaLoaded}
        isMobile={isMobile}
      />
      {/* === Bundle 4 — town populated: market stalls === */}
      <MarketStalls count={armeniacaCount} purified={purified} />
      {/* Bangku kayu + ambient props (kursi lipat, kotak, tumpukan
          crate) — scattered around plaza/market/gerbang. Threshold
          4500-7000 sesuai tier. */}
      <WoodenBenches count={armeniacaCount} />
      <AmbientProps count={armeniacaCount} />
      {/* === Bundle 5 — village life signs: NPCs + chimney smoke === */}
      {/* Warga desa yang pulang selama pemulihan (4000 → 7000): biksu,
          tukang kebun, pengetuk pintu, pembawa air, lansia, pembeli, dua
          anak. Sosok kit + kegiatan masing-masing (TownVillagers). */}
      <TownVillagers count={armeniacaCount} loaded={armeniacaLoaded} isMobile={isMobile} />
      <ChimneySmoke count={armeniacaCount} golden={golden} />
      {/* === Bundle 6 — town infrastructure === */}
      <WaterWell count={armeniacaCount} />
      <TownBell count={armeniacaCount} purified={purified} />
      <TownSignpost count={armeniacaCount} />
      {/* === Bundle 7 — Post-restore legacy tiers (m8, m9, m10) === */}
      {/* Pole anchor harus render SEBELUM FestivalLanterns (strings)
          supaya pole di-paint di belakang lanterns di alpha sort. */}
      <FestivalLanternPoles count={armeniacaCount} />
      <FestivalLanterns count={armeniacaCount} />
      <FestivalPetals count={armeniacaCount} isMobile={isMobile} />
      <LegacyMonument count={armeniacaCount} />
      </BakedPropsProvider>
      </BakedPropsProvider>
    </BakedPropsProvider>
  );
});
