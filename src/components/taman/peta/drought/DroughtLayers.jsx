/**
 * Peta — Set era kering, dimuat terpisah (React.lazy di TownLayer dan
 * BackdropLayer) hanya selama kota belum pulih (!purified). Selama kota
 * sudah pulih, pengunjung tidak mengunduh ±2.000 baris reruntuhan, debu
 * dan taman rusak ini: halaman mulai dari hitungan tersimpan
 * (treeCountCache, ditulis treeDb sebelum penjaga rute membuka Peta),
 * jadi purified sudah benar sejak render pertama. Pengecualian: hitungan
 * tersimpan dari sebelum kota pulih memuatnya sekali, sampai hitungan
 * langsung tiba. StaticBatch menunggu isi scene berhenti bertambah, jadi
 * potongan yang tiba belakangan tetap ikut digabung.
 *
 * Keduanya hanya dipasang saat !purified (= !islandMode di TamanScene).
 * - DroughtGround: lantai lama, cincin kering, siluet hutan (pengganti
 *   pulau).
 * - DroughtBackdrop: reruntuhan cakrawala, debu, kembaran rusak taman
 *   Jepang dan kolam, puing badai, rumah runtuh (sampai r5Restore),
 *   burung nasar, asap jauh, gagak.
 */
import { MAP_THRESHOLDS } from '../constants';
import { OmikujiRack } from '../town/festival';
import {
  CrackedGroundPatches,
  DroughtRing,
  ForestSilhouettes,
  SandDrifts,
  ScatteredDebris,
  ScorchedSpots,
  TamanFloor,
} from './ground';
import {
  CityRuins,
  CollapsedWallFragments,
  DistantCityRuins,
  RubbleHouses,
  SnappedDeadTrees,
  TatteredBannerPoles,
  TippedCart,
} from './ruins';
import {
  BrokenBambooCluster,
  CollapsedTorii,
  CrackedRimStones,
  DisplacedSteppingStones,
  DriedLotusHusks,
  DriedPondBasin,
  DriedTsukubai,
  FallenStoneLantern,
  KnockedOverSignpost,
  ToppledJizo,
  TornFallenLanterns,
  TornOmikujiStrips,
  WitheredCattails,
} from './garden';
import {
  CirclingVultures,
  DistantCrow,
  DistantSmokeWisps,
  HighDustShimmer,
  SandDust,
  WindStreaks,
} from './atmosphere';

export function DroughtGround({ purified, purifyProgress, count }) {
  return (
    <>
      <TamanFloor purified={purified} purifyProgress={purifyProgress} />
      <DroughtRing purified={purified} purifyProgress={purifyProgress} />
      {/* Siluet hutan jauh; di pulau diganti rumpun pohon teras PetaIsland. */}
      <ForestSilhouettes count={count} />
    </>
  );
}

export function DroughtBackdrop({ isMobile, armeniacaCount, onOmikujiClick }) {
  return (
    <>
      {/* Reruntuhan cakrawala (r 22–49) = latar era gurun. */}
      <CityRuins isMobile={isMobile} />
      <DistantCityRuins isMobile={isMobile} />
      {/* Debu: purified diganti Fireflies + ApricotPetals (BackdropLayer). */}
      <SandDust count={isMobile ? 50 : 100} />
      {!isMobile && <WindStreaks count={12} />}
      {!isMobile && <HighDustShimmer count={40} />}
      {/* Kolam koi kering (kembaran LotusPads dkk.). */}
      <DriedPondBasin />
      <DriedLotusHusks />
      <FallenStoneLantern />
      <TornFallenLanterns />
      {/* Puing badai: debris, gerobak roboh, bendera sobek, retakan, bekas hangus. */}
      <ScatteredDebris />
      <TippedCart />
      <TatteredBannerPoles />
      <CrackedGroundPatches />
      <ScorchedSpots />
      {/* Kembaran rusak sudut Jepang: slot persis sama dengan versi pulih. */}
      <CollapsedTorii />
      <ToppledJizo />
      <KnockedOverSignpost />
      <WitheredCattails />
      <DriedTsukubai />
      {!isMobile && <BrokenBambooCluster />}
      <DisplacedSteppingStones />
      <OmikujiRack isMobile={isMobile} onClick={onOmikujiClick}>
        <TornOmikujiStrips />
      </OmikujiRack>
      <CrackedRimStones />
      <SnappedDeadTrees />
      <CollapsedWallFragments />
      {/* Rumah runtuh sampai m65; sesudahnya RestoredHouses (BackdropLayer). */}
      {armeniacaCount < MAP_THRESHOLDS.r5Restore && <RubbleHouses />}
      {/* Gerak langit dan kota jauh sisa badai. */}
      <CirclingVultures />
      <DistantSmokeWisps />
      <SandDrifts />
      <DistantCrow />
    </>
  );
}
