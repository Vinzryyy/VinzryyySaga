/**
 * Taman Kebaikan — Fase 2, Peta Taman.
 *
 * Hub navigasi setelah pengunjung lewat Padang Tandus (Taman.jsx, R0).
 * Layout: 6 petak kebun low-poly disusun heksagonal mengelilingi pohon
 * aprikot di tengah. Kamera isometrik (perspektif sudut tinggi) supaya
 * kerasa "memandang peta taman dari atas" — referensi visual: Monument
 * Valley, Florence.
 *
 * Sebelumnya bernama Denah Museum (6 ruangan). Di-rebrand ke Taman
 * supaya konsisten sama identitas Armeniaca (= Prunus armeniaca, pohon
 * aprikot) dan tone seitansai (= perayaan ulang tahun yang tumbuh).
 * Konsep visual: shape petak rounded cylinder hexagonal (gundukan
 * rumput, bukan box museum) + palette twilight evening + grass green.
 *
 * Fitur (carry-over dari Denah Museum):
 * - Kamera fly-in 2.5 detik dari posisi rendah ke isometrik saat
 *   halaman mount (kerasa "bangkit" dari Padang Tandus)
 * - OrbitControls limited (rotate horizontal terbatas, vertikal
 *   45°-72°, zoom 10-20, no pan) aktif setelah fly-in selesai
 * - Hover lift + emissive glow + label highlights
 * - Click → overlay info petak dengan blur backdrop
 * - Progress markers via localStorage: petak yang udah dibuka
 *   overlay-nya dapet checkmark ✓ + counter footer. Key 'taman-petak-
 *   previewed' (post-rebrand); key legacy 'museum-rooms-previewed'
 *   di-merge sekali waktu init supaya progress user nggak hilang.
 */

import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { Stats } from '@react-three/drei';
import {
  Bloom,
  EffectComposer,
  N8AO,
  ToneMapping,
  Vignette,
  TiltShift,
} from '@react-three/postprocessing';
import { KernelSize, ToneMappingMode } from 'postprocessing';
import Seo from '../components/Seo';
import { PAGES } from '../lib/pageMeta';
import AmbientAudio from '../components/taman/AmbientAudio';
import RotateRecommendation from '../components/ui/RotateRecommendation';
import { useIsTouchDevice } from '../hooks/useMediaQuery';
import {
  DiscoveryRevealCard,
  DiscoveryProgressBadge,
  DiscoveryCompletionCard,
  useDiscoveries,
} from '../components/taman/peta/HiddenDiscoveries';
import ArmeMascot from '../components/taman/peta/ArmeMascot';
import { gsap } from 'gsap';
import { playSfx } from '../lib/townSfx';
import { omikujiStatus } from '../lib/omikuji';
import { BAB, KISAH, LINIMASA, STORY } from '../components/taman/peta/linimasa/layout';
import { lakukanMain } from '../components/taman/peta/linimasa/mainPulau';
import { lakukanTunas } from '../components/taman/peta/linimasa/tunasSibuk';
import { PAPAN_STORY, SANGGAR_ID, SANGGAR_STORY, JPO_STORY, SATE_STORY, TARI_STORY } from '../components/taman/peta/linimasa/bandung';
import { DANAU_STORY, KAMPUNG_STORY } from '../components/taman/peta/linimasa/timur';
import { markKisahRead } from '../components/taman/peta/linimasa/kisahRead';
import { KISAH_NAMA } from '../components/taman/peta/linimasa/namaStasiun';
import { availableOf, lenteraCard, recordRead, releaseLentera } from '../components/taman/peta/linimasa/lenteraHarapan';
import LenteraForm from '../components/taman/peta/linimasa/LenteraForm';
import NamaHalteForm from '../components/taman/peta/linimasa/NamaHalteForm';
import { getMuter, sentuhHalteKosong, subscribeMuter } from '../components/taman/peta/linimasa/muter';
import { CAPS, capForPrompt, getCaps, stampCap } from '../components/taman/peta/linimasa/capStasiun';
import { NYALA_ID, ambilCahaya, kabarCahaya, kartuKonser, nyalakanPanggung } from '../components/taman/peta/linimasa/konser';
import { kabarKelopak } from '../components/taman/kit/kelopakRuang';
import { TEMPAT, kabari, setJelajah } from '../components/taman/peta/walk/jelajah';
import { lakukan } from '../components/taman/peta/acara';
import { RUTE_BENGKEL, lakukanCerita } from '../components/taman/cerita/tempat';
import { getAdegan, getTas, subscribeTas, suratBerikut } from '../components/taman/cerita/tasPos';
import { AdeganCerita, IsiTas, LanjutkanCerita } from '../components/taman/cerita/CeritaHud';
import { useAdaTeks } from '../components/taman/peta/linimasa/adaTeks';
import { BUKU_LANDMARK, ambilBuku, punyaBuku } from '../components/taman/peta/linimasa/buku';
import CapBook from '../components/taman/peta/linimasa/CapBook';

// Momen Jalan Linimasa per id (termasuk kelulusan di teras).
const LINIMASA_BY_ID = new Map(
  [...LINIMASA.moments, ...(LINIMASA.grad ? [{ ...LINIMASA.grad, eraName: 'Kelulusan', eraColor: '#f6c8b4' }] : [])].map((m) => [m.id, m]),
);
import MilestoneRevealCard from '../components/taman/peta/MilestoneRevealCard';
import TownPageFade from '../components/taman/TownPageFade';
import {
  MAP_THRESHOLDS,
  MILESTONE_REVEALS,
  readShownMilestones,
  writeShownMilestones,
  readPreviewed,
  writePreviewed,
  readPetakVisits,
  writePetakVisits,
} from '../components/taman/peta/constants';
import { KabarTahunBaru } from '../components/taman/peta/ui/KabarTahunBaru';
import { useArmeniacaProgress } from '../components/taman/peta/hooks';
import { useStableHandlers } from '../hooks/useStableHandlers';
import '../components/taman/look/townShaders';
import '../components/taman/kit/register';
import LajuGambar, { tingkatDpr } from '../components/taman/kit/LajuGambar';
import ModelJauh from '../components/taman/kit/ModelJauh';
import PendarLampu from '../components/taman/peta/PendarLampu';
import RoomShadows from '../components/taman/kit/RoomShadows';
import { pill } from '../components/taman/peta/walk/hudStyle';
import PindahPulau from '../components/taman/peta/walk/PindahPulau';
import WalkStartButton from '../components/taman/peta/walk/WalkStartButton';
import {
  clearWalkResume,
  createWalkBus,
  readWalkResume,
  writeWalkResume,
} from '../components/taman/peta/walk/config';
import { TamanScene } from '../components/taman/peta/scene/TamanScene';
import { PAPAN_KOTA, PAPAN_KOTA_STORY } from '../components/taman/peta/linimasa/papanKota';
import { PETA_PETAK_INFO } from '../components/taman/peta/ui/petakInfo';
import { PetakPreviewModal } from '../components/taman/peta/ui/PetakPreviewModal';
import { PetaRestorationIndicator } from '../components/taman/peta/ui/PetaRestorationIndicator';
import { TamanHeader } from '../components/taman/peta/ui/TamanHeader';

// HUD mode jalan dimuat terpisah saat pertama dipakai (lihat WalkStartButton).
const PetaWalkHud = lazy(() => import('../components/taman/peta/walk/PetaWalkHud'));

// Petak DIKOSONGKAN — user lagi redesign navigation model dari awal.
// Wilayah baru bernama "Kota" (gerbang masuknya = R0 / /armeniacaTown). Peta
// ini sementara cuma punya pohon di tengah + environment desert dusk
// + city ruins di horizon. Path stones, hex ring, chapter petak,
// restoration indicator, dan modal info semua di-disable di render
// sambil nunggu konsep baru. State + handlers tetap utuh supaya gak
// invasive — gampang re-wire saat redesign masuk.
const PETAK = [];

const SceneFallback = () => (
  <div className="absolute inset-0 grid place-items-center bg-black text-white/50 text-sm">
    Memuat peta taman...
  </div>
);

// Saat jalan kaki bayangan cuma dihitung di sekitar pemain.
const BAYANGAN_JALAN = { r: 11, maju: 7 };
// N8AO menggambar ulang seluruh kota dua kali hanya untuk benda tembus
// pandang (pendar, air). Bedanya nyaris tidak terlihat, jadi dimatikan.
const tanpaPassTransparan = (ao) => {
  if (!ao) return;
  ao.autoDetectTransparency = false;
  ao.configuration.transparencyAware = false;
};

const TamanPetaPage = () => {
  const navigate = useNavigate();
  const isMobile = useIsTouchDevice(); // HP rebah dan tablet juga
  const [searchParams] = useSearchParams();
  const { count: armeniacaCount, live: countIsLive } = useArmeniacaProgress();
  const [hoveredPetakId, setHoveredPetakId] = useState(null);
  const [fadingOut, setFadingOut] = useState(false);
  const [milestoneReveal, setMilestoneReveal] = useState(null);
  const fadeOverlayRef = useRef(null);
  // Exposed by TamanScene so the HTML reset button can call
  // OrbitControls.reset() without needing a ref to the R3F tree.
  const resetCameraRef = useRef(null);
  // Gesture hint — mobile-only, session-gated, auto-dismisses after 4s.
  const [gestureHintVisible, setGestureHintVisible] = useState(() => {
    try { return !sessionStorage.getItem('armeniaca-peta-gesture'); }
    catch { return false; }
  });
  // Milestone reveal detection — prev count ref initialized after first
  // Firebase load so we don't trigger reveals for pre-existing count.
  const prevCountRef = useRef(null);
  const milestoneInitRef = useRef(false);
  const [hoveredCenter, setHoveredCenter] = useState(false);
  const [hoveredGerbang, setHoveredGerbang] = useState(false);
  const [hoveredLorong, setHoveredLorong] = useState(false);
  const [hoveredTelaga, setHoveredTelaga] = useState(false);
  const [hoveredArsip, setHoveredArsip] = useState(false);
  const [hoveredMenara, setHoveredMenara] = useState(false);
  const [hoveredPanggung, setHoveredPanggung] = useState(false);
  const [hoveredAirMancur, setHoveredAirMancur] = useState(false);
  const [selectedPetak, setSelectedPetak] = useState(null);
  const [petakPreview, setPetakPreview] = useState(null);
  // Kembali dari ruangan yang dibuka saat jalan kaki: langsung berdiri di
  // tempat terakhir, tanpa fly-in (lihat walk/config.js).
  const [walkResume] = useState(readWalkResume);
  useEffect(() => {
    clearWalkResume();
  }, []);
  const [flyInActive, setFlyInActive] = useState(() => !walkResume);
  // Mode jalan kaki (fase 2): 'off' | 'enter' | 'on' | 'exit'.
  const [walkPhase, setWalkPhase] = useState(() => (walkResume ? 'on' : 'off'));
  const walkPhaseRef = useRef(walkPhase);
  useLayoutEffect(() => {
    walkPhaseRef.current = walkPhase;
  }, [walkPhase]);
  const walking = walkPhase !== 'off';
  // Jalan kaki: 1,5 cukup tajam dan ±35% lebih cepat daripada 2 (Retina).
  const dprMaks = isMobile || walking ? 1.5 : 2;
  const [dprPilihan, setDpr] = useState(() => tingkatDpr(isMobile ? 1.5 : 2).at(-1));
  const dpr = Math.min(dprPilihan, tingkatDpr(dprMaks).at(-1));
  const [walkPrompt, setWalkPrompt] = useState(null);
  // Buku Perjalanan terbuka: menjeda mode jalan seperti kartu lain.
  const [capBookOpen, setCapBookOpen] = useState(false);
  const openCapBook = useCallback(() => {
    if (punyaBuku()) setCapBookOpen(true);
    else kabari('Bukunya belum kamu ambil', 'Ada di mimbar kayu dekat Pohon Terakhir.');
  }, []);
  const bukuBaru = useRef(false);
  // Daftar tujuan kereta terbuka: menjeda mode jalan juga.
  const [pindahOpen, setPindahOpen] = useState(false);
  const openPindah = useCallback(() => setPindahOpen(true), []);
  const adaTeks = useAdaTeks();
  const closePindah = useCallback(() => setPindahOpen(false), []);
  // Di peron: penjaga memanggil keretanya kembali sambil menanyakan tujuan.
  const [penjaga, setPenjaga] = useState(null);
  const openStasiun = (id) => {
    walkBus.panggil?.(id);
    setPenjaga(id);
    openPindah();
  };
  // Cerita Tas Pos: percakapan dan isi tas menjeda mode jalan seperti kartu lain.
  const adeganCerita = useSyncExternalStore(subscribeTas, getAdegan);
  const adaTas = useSyncExternalStore(subscribeTas, () => getTas().mulai);
  const [tasBuka, setTasBuka] = useState(false);
  const tutupTas = useCallback(() => setTasBuka(false), []);
  // Cerita yang belum selesai ditawarkan lagi sekali per kunjungan, tidak saat pulang dari ruangan.
  const [tawarLanjut, setTawarLanjut] = useState(() => !walkResume && Boolean(suratBerikut()));
  const tutupTawaran = useCallback(() => setTawarLanjut(false), []);
  const ceritaTampil = Boolean(adeganCerita) || tasBuka || (walkPhase === 'on' && tawarLanjut);
  const ceritaTuntas = useCallback((id) => {
    if (id === 'pembuka') kabari('Tas pos dititipkan padamu', isMobile ? 'Tujuh surat. Ketuk Tas untuk membukanya.' : 'Tujuh surat. Buka tas dengan T.');
    if (id === 'lonceng') return;
    if (getTas().sampai.includes(id.startsWith('sumur') ? 'sumur' : id)) {
      playSfx('chime');
      kabari('Surat sampai', `${getTas().sampai.length} dari 7 surat.`);
    }
  }, [isMobile]);
  // Naik setelah Lentera Harapan dilepas, supaya label tombol E ikut berganti.
  const [, setLenteraTick] = useState(0);
  // Pop-up menulis harapan, dan kabar "lentera baru" (tiap 20 kartu dibaca).
  const [lenteraForm, setLenteraForm] = useState(false);
  const menamaiHalte = useSyncExternalStore(subscribeMuter, getMuter).tulis;
  const [lenteraNews, setLenteraNews] = useState(false);
  useEffect(() => {
    if (!lenteraNews) return undefined;
    const t = setTimeout(() => setLenteraNews(false), 4500);
    return () => clearTimeout(t);
  }, [lenteraNews]);
  // Kartu Kereta Kenangan yang dibaca dihitung untuk lentera berikutnya.
  const countRead = (id) => {
    if (!recordRead(id)) return;
    setLenteraTick((n) => n + 1);
    setLenteraNews(true);
    window.dispatchEvent(new CustomEvent('arme:trigger', { detail: 'lentera-baru' }));
  };
  const releaseWish = useCallback((msg, opts) => {
    if (!releaseLentera(msg, new Date(), opts)) return;
    setLenteraForm(false);
    playSfx('chime');
    setLenteraTick((n) => n + 1);
    window.dispatchEvent(new CustomEvent('arme:trigger', { detail: 'lentera-lepas' }));
  }, []);
  const closeLenteraForm = useCallback(() => setLenteraForm(false), []);
  const [walkLocked, setWalkLocked] = useState(false);
  // Browser menolak kunci kursor → menoleh dengan seret, klik benda langsung.
  const [walkDragLook, setWalkDragLook] = useState(false);
  const [walkReady, setWalkReady] = useState(false);
  const [walkBus] = useState(createWalkBus);
  // Buku yang baru diambil: begitu ditutup, angin menunjukkan jalan ke stasiun.
  const closeCapBook = useCallback(() => {
    setCapBookOpen(false);
    if (!bukuBaru.current) return;
    bukuBaru.current = false;
    window.dispatchEvent(new CustomEvent('arme:trigger', { detail: 'cap-pertama' }));
    setJelajah({ tujuan: { ...TEMPAT.find((t) => t.id === 'st-kota'), jenis: 'tempat' } });
    walkBus.tiup?.();
    kabari('Singgahi enam pulau', 'Mulai dari Pulau Bandung. Kelopaknya menunjukkan jalan ke Stasiun Kota.');
  }, [walkBus]);
  const naikDariBuku = useCallback((id) => {
    bukuBaru.current = false;
    setCapBookOpen(false);
    walkBus.pergi?.(id);
  }, [walkBus]);
  const walkNearSeen = useRef(new Set());
  const compassRotateRef = useRef(null);
  // Hidden discoveries — 8 easter egg objek tersembunyi di sudut peta,
  // tiap satu ngasih fakta personal Eli saat ditemuin. Unlock @ 4000.
  const {
    discovered,
    revealed,
    markDiscovered,
    dismissReveal,
    showCompletion,
    dismissCompletion,
  } = useDiscoveries();

  // Visit history per petak — record klik time, display "X waktu lalu"
  // di hover tooltip. Kota "kenal" user yang sering balik.
  const [petakVisits, setPetakVisits] = useState(() => readPetakVisits());
  // Dipanggil dari handler klik (lewat useStableHandlers, jadi petakVisits
  // selalu yang terbaru). Event Arme dikirim di sini, bukan di dalam
  // updater setState: React menjalankan updater saat render (dua kali di
  // StrictMode), dan dispatch dari sana memicu warning "Cannot update a
  // component while rendering a different component".
  const recordPetakVisit = (petakId) => {
    // Arme cue: pertama kali user pilih petak NON-pohon — kasih reaksi
    // "pilihan menarik". Pohon-first jalur normal, gak di-trigger di sini
    // (pohon-click punya cue sendiri).
    if (
      petakId !== 'pohon' &&
      !Object.keys(petakVisits).some((id) => id !== 'pohon')
    ) {
      window.dispatchEvent(
        new CustomEvent('arme:trigger', { detail: 'petak-first-pick' }),
      );
    }
    const next = { ...petakVisits, [petakId]: new Date().toISOString() };
    writePetakVisits(next);
    setPetakVisits(next);
  };

  // Milestone reveal detection — fires once per session when armeniacaCount
  // crosses a MILESTONE_REVEALS threshold while user is on this page.
  // On first Firebase load, sets baseline without triggering any reveals.
  useEffect(() => {
    if (!milestoneInitRef.current) {
      milestoneInitRef.current = true;
      prevCountRef.current = armeniacaCount;
      return;
    }
    const prev = prevCountRef.current ?? armeniacaCount;
    if (armeniacaCount > prev) {
      const shown = readShownMilestones();
      for (const ms of MILESTONE_REVEALS) {
        if (prev < ms.threshold && armeniacaCount >= ms.threshold && !shown.has(ms.threshold)) {
          shown.add(ms.threshold);
          writeShownMilestones(shown);
          setMilestoneReveal(ms);
          break; // one at a time
        }
      }
    }
    prevCountRef.current = armeniacaCount;
  }, [armeniacaCount]);

  // Gesture hint auto-dismiss — 4s after fly-in settles on mobile.
  useEffect(() => {
    if (!isMobile || !gestureHintVisible || flyInActive) return undefined;
    const id = setTimeout(() => {
      setGestureHintVisible(false);
      try { sessionStorage.setItem('armeniaca-peta-gesture', '1'); } catch { /* private mode: the hint just shows again */ }
    }, 4000);
    return () => clearTimeout(id);
  }, [isMobile, gestureHintVisible, flyInActive]);

  // Kota selalu pulih (TOWN_COUNT_FLOOR). Versi gersang ada di riwayat git,
  // sebelum 22 Des 2026.
  // Continuous purify progress 0-1 — extended range mapUnlock (2000)
  // → legacy (10000). At fullRestore (7000), progress = 0.625 (kota
  // pulih). Past 7000 lerp toward legacy state (golden hour permanen).
  // purified flag (count >= 7000) gak auto-set progress=1 anymore —
  // lerp continuous sampai count 10000.
  // Dev override `?purifyProgress=N` (0-1) tetep available.
  const purifyProgress = useMemo(() => {
    if (import.meta.env.DEV) {
      const override = searchParams.get('purifyProgress');
      if (override !== null) {
        const n = parseFloat(override);
        if (!Number.isNaN(n)) return Math.max(0, Math.min(1, n));
      }
    }
    const min = MAP_THRESHOLDS.mapUnlock; // 2000
    const max = MAP_THRESHOLDS.legacy; // 10000
    if (armeniacaCount <= min) return 0;
    return Math.max(0, Math.min(1, (armeniacaCount - min) / (max - min)));
  }, [armeniacaCount, searchParams]);
  // Post-legacy progression (count 10000→20000 lerp ke 0→1, clamp 1
  // di luar range). Beyond legacy hard-cap di 10000, kota tetep
  // "tumbuh" via continuous bloom, kunang density, atmosphere lebih
  // saturated. Soft progression — gak ada hard ceiling number, cuma
  // diminishing visual returns.
  // Dev override `?postLegacyProgress=N` (0-1) buat testing.
  const postLegacyProgress = useMemo(() => {
    if (import.meta.env.DEV) {
      const override = searchParams.get('postLegacyProgress');
      if (override !== null) {
        const n = parseFloat(override);
        if (!Number.isNaN(n)) return Math.max(0, Math.min(1, n));
      }
    }
    const min = MAP_THRESHOLDS.legacy; // 10000
    const max = min + 10000; // 20000
    if (armeniacaCount <= min) return 0;
    return Math.max(0, Math.min(1, (armeniacaCount - min) / (max - min)));
  }, [armeniacaCount, searchParams]);
  // Air Mancur tier — 7 step continuous progression (0=hidden, 6=epilog
  // dengan bunga aprikot). Beda dari petak lain — tetep tumbuh past 7k
  // fullRestore sampai 10k. Dev override `?airmancur=N` (0-6) buat
  // preview tier tanpa nunggu count naik. Purified state (count >=7k
  // atau ?purified=1) langsung force ke T6 — preview hasil akhir, sync
  // sama treatment landmark lain yg di-treat 'restored' di purified.
  const airMancurTier = useMemo(() => {
    if (import.meta.env.DEV) {
      const override = searchParams.get('airmancur');
      if (override !== null) {
        const n = parseInt(override, 10);
        if (!Number.isNaN(n)) return Math.max(0, Math.min(6, n));
      }
    }
    return 6;
  }, [armeniacaCount, searchParams]);
  // Set of petak IDs yang udah dibuka overlay-nya. Init dari
  // localStorage (merge new + legacy keys).
  const [previewedPetak, setPreviewedPetak] = useState(() => readPreviewed());

  // Restoration level dari chapter exploration progress — bukan live
  // counter. User dapat baca tiap bab = satu kebaikan ditanam.
  // Override via ?restoration=0.5 utk dev test.
  const restorationLevel = useMemo(() => {
    const override = searchParams.get('restoration');
    if (override !== null) {
      const n = parseFloat(override);
      if (!Number.isNaN(n)) return Math.max(0, Math.min(1, n));
    }
    if (PETAK.length === 0) return 0;
    return Math.min(1, previewedPetak.size / PETAK.length);
  }, [searchParams, previewedPetak]);

  useEffect(() => {
    const showPointer =
      !flyInActive &&
      (hoveredPetakId ||
        hoveredCenter ||
        hoveredGerbang ||
        hoveredLorong ||
        hoveredTelaga ||
        hoveredArsip ||
        hoveredMenara ||
        hoveredPanggung ||
        hoveredAirMancur);
    document.body.style.cursor = showPointer ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [
    hoveredPetakId,
    hoveredCenter,
    hoveredGerbang,
    hoveredLorong,
    hoveredTelaga,
    hoveredArsip,
    hoveredMenara,
    hoveredPanggung,
    hoveredAirMancur,
    flyInActive,
  ]);

  const handleFlyInComplete = () => setFlyInActive(false);

  // Mobile tap-preview pattern: first tap petak = stay di hover state
  // (label keliatan, modal belum buka), second tap dalam 3s = open
  // modal. Desktop bypass — single click langsung modal kayak biasa.
  // Solves: di mobile tanpa hover, user gak sempet baca petak label
  // sebelum modal nge-cover scene.
  //
  // Hover cleanup (mobile-only): touch event gak punya pointerout
  // counterpart, jadi hoveredX nyangkut perma. Tanpa cleanup, setelah
  // modal close enableRotate stuck false → user gak bisa muter peta.
  // hoverSettersMap by petakId dipake utk clear hover spesifik (prev
  // petak saat ganti target, atau current petak saat modal buka /
  // preview expire).
  const hoverSettersMap = useMemo(
    () => ({
      pohon: setHoveredCenter,
      gerbang: setHoveredGerbang,
      lorong: setHoveredLorong,
      telaga: setHoveredTelaga,
      arsip: setHoveredArsip,
      menara: setHoveredMenara,
      panggung: setHoveredPanggung,
      airmancur: setHoveredAirMancur,
    }),
    [],
  );
  const mobileTapRef = useRef({ id: null, timer: null });
  useEffect(() => {
    return () => {
      if (mobileTapRef.current.timer) clearTimeout(mobileTapRef.current.timer);
    };
  }, []);
  const runTapOrOpen = useCallback(
    (petakId, openModalFn) => {
      // Mode jalan kaki: kamera sedang terbang = abaikan; sudah berjalan =
      // langsung buka (orangnya sudah berdiri di depan tempat itu, tidak
      // perlu ketuk dua kali seperti di peta HP).
      const phase = walkPhaseRef.current;
      if (phase === 'enter' || phase === 'exit') return;
      if (!isMobile || phase === 'on') {
        openModalFn();
        return;
      }
      const prev = mobileTapRef.current;
      if (prev.id === petakId) {
        // Second tap match — open modal. Clear current hover supaya
        // setelah modal close, enableRotate kembali true.
        clearTimeout(prev.timer);
        mobileTapRef.current = { id: null, timer: null };
        hoverSettersMap[petakId]?.(false);
        setHoveredPetakId(null);
        openModalFn();
      } else {
        // First tap of new petak. Clear hover petak sebelumnya (kalau
        // ada) supaya gak ada stale label nyangkut. Current petak hover
        // dibiarin (just-set oleh pointerover, drives label visibility
        // utk preview).
        clearTimeout(prev.timer);
        if (prev.id) hoverSettersMap[prev.id]?.(false);
        const t = setTimeout(() => {
          // Preview expired without confirm — clear hover supaya
          // enableRotate kembali available di mobile.
          hoverSettersMap[petakId]?.(false);
          setHoveredPetakId(null);
          mobileTapRef.current = { id: null, timer: null };
        }, 3000);
        mobileTapRef.current = { id: petakId, timer: t };
      }
    },
    [isMobile, hoverSettersMap],
  );

  const handlePetakHover = (petakId) => {
    if (flyInActive) return;
    setHoveredPetakId(petakId);
  };
  const handlePetakOut = (petakId) => {
    setHoveredPetakId((current) => (current === petakId ? null : current));
  };
  const handlePetakClick = (petak) => {
    if (flyInActive) return;
    setSelectedPetak(petak);
    setHoveredPetakId(null);
    setPreviewedPetak((prev) => {
      if (prev.has(petak.id)) return prev;
      const next = new Set(prev);
      next.add(petak.id);
      writePreviewed(next);
      return next;
    });
  };

  // Center tree handlers — pohon aprikot di pusat = "Pohon Terakhir"
  // (naratif peta), tetap link ke modul /26 Pohon Kebaikan.
  const handleCenterHover = () => {
    if (flyInActive) return;
    setHoveredCenter(true);
  };
  const handleCenterOut = () => setHoveredCenter(false);
  const handleCenterClick = () => {
    if (flyInActive) return;
    playSfx('chime');
    runTapOrOpen('pohon', () => {
      recordPetakVisit('pohon');
      window.dispatchEvent(new CustomEvent('arme:trigger', { detail: 'pohon-click' }));
      setPetakPreview(PETA_PETAK_INFO.pohon);
    });
  };

  // Gerbang handlers — petak mini "Gerbang" di selatan pohon, link
  // balik ke /armeniacaTown (Padang Tandus / Pintu Masuk Kota).
  const handleGerbangHover = () => {
    if (flyInActive) return;
    setHoveredGerbang(true);
  };
  const handleGerbangOut = () => setHoveredGerbang(false);
  // The omikuji rack opens Omikuji Lembayung's place card. One strip turns
  // lembayung once today's slip is drawn (read once per visit).
  const [omikujiDrawn] = useState(() => omikujiStatus().done);
  const handleOmikujiClick = () => {
    if (flyInActive) return;
    playSfx('tap');
    runTapOrOpen('omikuji', () => setPetakPreview(PETA_PETAK_INFO.omikuji));
  };
  const handleGerbangClick = () => {
    if (flyInActive) return;
    playSfx('tap');
    runTapOrOpen('gerbang', () => {
      recordPetakVisit('gerbang');
      setPetakPreview(PETA_PETAK_INFO.gerbang);
    });
  };

  // Lorong Masuk handlers — stepping stones antara gerbang dan pohon,
  // link ke /armeniacaTown/r1 (Konstelasi Perjalanan).
  const handleLorongHover = () => {
    if (flyInActive) return;
    setHoveredLorong(true);
  };
  const handleLorongOut = () => setHoveredLorong(false);
  const handleLorongClick = () => {
    if (flyInActive) return;
    playSfx('tap');
    runTapOrOpen('lorong', () => {
      recordPetakVisit('lorong');
      setPetakPreview(PETA_PETAK_INFO.lorong);
    });
  };

  // Telaga handlers — sungai di barat.
  const handleTelagaHover = () => {
    if (flyInActive) return;
    setHoveredTelaga(true);
  };
  const handleTelagaOut = () => setHoveredTelaga(false);
  const handleTelagaClick = () => {
    if (flyInActive) return;
    playSfx('splash');
    runTapOrOpen('telaga', () => {
      recordPetakVisit('telaga');
      setPetakPreview(PETA_PETAK_INFO.telaga);
    });
  };

  // Arsip handlers — perpustakaan di timur (mirror Telaga).
  const handleArsipHover = () => {
    if (flyInActive) return;
    setHoveredArsip(true);
  };
  const handleArsipOut = () => setHoveredArsip(false);
  const handleArsipClick = () => {
    if (flyInActive) return;
    playSfx('pageTurn');
    runTapOrOpen('arsip', () => {
      recordPetakVisit('arsip');
      setPetakPreview(PETA_PETAK_INFO.arsip);
    });
  };

  // Menara handlers — clock tower di utara (z=-8, lebih jauh dari hub).
  const handleMenaraHover = () => {
    if (flyInActive) return;
    setHoveredMenara(true);
  };
  const handleMenaraOut = () => setHoveredMenara(false);
  const handleMenaraClick = () => {
    if (flyInActive) return;
    playSfx('chime');
    runTapOrOpen('menara', () => {
      recordPetakVisit('menara');
      setPetakPreview(PETA_PETAK_INFO.menara);
    });
  };

  // Panggung handlers — anfiteater di SE ring [5, 0, 5].
  const handlePanggungHover = () => {
    if (flyInActive) return;
    setHoveredPanggung(true);
  };
  const handlePanggungOut = () => setHoveredPanggung(false);
  const handlePanggungClick = () => {
    if (flyInActive) return;
    playSfx('tap');
    runTapOrOpen('panggung', () => {
      recordPetakVisit('panggung');
      setPetakPreview(PETA_PETAK_INFO.panggung);
    });
  };

  // Air Mancur handlers — micro-landmark di plaza tengah. Click buka
  // modal status (no nav) yg show live count + tier percent. longDesc
  // dikomposisi dinamis per tier biar nyambung sama visual state.
  const handleAirMancurHover = () => {
    if (flyInActive) return;
    setHoveredAirMancur(true);
  };
  const handleAirMancurOut = () => setHoveredAirMancur(false);
  const handleAirMancurClick = () => {
    if (flyInActive) return;
    playSfx('splash');
    runTapOrOpen('airmancur', () => {
    recordPetakVisit('airmancur');
    const tier = airMancurTier;
    const countLabel = armeniacaCount.toLocaleString('id-ID');
    const ceiling = MAP_THRESHOLDS.airMancurT6;
    const pct = Math.min(100, Math.round((armeniacaCount / ceiling) * 100));
    const tierMeta = {
      0: {
        eyebrow: 'Belum muncul',
        desc:
          'Plaza tengah kota masih kosong — cuma tanah retak. Air mancur baru bakal muncul setelah 2.000 siraman terkumpul di Pohon. Sampai saat itu, plaza ini nungguin.',
        accent: '#9aa0a8',
      },
      1: {
        eyebrow: 'Reruntuhan',
        desc:
          'Basin air mancur ditemuin lagi — retak, lengan patung di pusatnya tergeletak di sekitar. Belum ada air. Tapi setidaknya, plaza-nya udah keinget bentuknya.',
        accent: '#8a7868',
      },
      2: {
        eyebrow: 'Genangan tipis',
        desc:
          'Lengan patung balik nempel — sambungannya masih keliatan. Di dasar basin, genangan tipis pertama. Refleksi langit pulang, walau cuma sebentar tiap angin lewat.',
        accent: '#a89878',
      },
      3: {
        eyebrow: 'Tetesan',
        desc:
          'Tetesan tipis turun dari tangan patung ke basin. Belum mancur — tapi udah gak diem. Air mulai inget jalan pulangnya.',
        accent: '#a8b8c8',
      },
      4: {
        eyebrow: 'Setengah pulih',
        desc:
          'Air mancur jalan setengah tinggi. Droplets jatuh teratur, riak ripple di permukaan. Plaza ini mulai kerasa kayak tempat orang berhenti sejenak — bukan cuma lewat.',
        accent: '#8ab0c8',
      },
      5: {
        eyebrow: 'Air mengalir',
        desc:
          'Air mancur penuh, droplets banyak. Pas malem, ada glow hangat tipis dari bawah patung — kayak ada yang ngingetin: tempat ini hidup, walau sepi.',
        accent: '#c8e0f0',
      },
      6: {
        eyebrow: 'Mekar lagi',
        desc:
          'Air mancur full, dan di rim basin — empat kuncup aprikot kecil tumbuh. Akarnya dari air yang lo bantu balikin. Plaza ini gak cuma pulih; dia jadi tempat hidup baru tumbuh.',
        accent: '#f4c8d8',
      },
    };
    const meta = tierMeta[tier];
    const longDesc =
      tier === 0
        ? meta.desc
        : `${meta.desc}\n\n${countLabel} kebaikan terkumpul · ${tier === 6 ? 'air mancur sudah mekar penuh' : `air mancur ${pct}% menuju mekar penuh`}.`;
    setPetakPreview({
      id: 'airmancur',
      name: 'Air Mancur Plaza',
      eyebrow: meta.eyebrow,
      longDesc,
      accent: meta.accent,
      statusOnly: true,
    });
    });
  };

  // Modal preview handlers — close (dismiss tanpa navigate) atau
  // confirm (close modal lalu navigate ke petak route).
  const handlePetakPreviewClose = () => {
    playSfx('paperSlide');
    setPetakPreview(null);
  };
  const handlePetakPreviewConfirm = () => {
    if (!petakPreview) return;
    const { route, id } = petakPreview;
    setPetakPreview(null);
    // Mark visited — halo ring akan muncul saat user balik ke peta.
    setPreviewedPetak((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      writePreviewed(next);
      return next;
    });
    pergiKe(route);
  };
  const pergiKe = (route) => {
    // Masuk dari mode jalan kaki: simpan tempat berdiri untuk saat kembali.
    if (walkPhaseRef.current === 'on') writeWalkResume(walkBus.pose);
    // Fade to black before navigating — TownPageFade in the room page
    // fades in from black, producing a smooth cross-dissolve.
    setFadingOut(true);
    const el = fadeOverlayRef.current;
    if (el) {
      gsap.fromTo(
        el,
        { opacity: 0 },
        { opacity: 1, duration: 0.45, ease: 'power2.in', onComplete: () => navigate(route) },
      );
    } else {
      setTimeout(() => navigate(route), 450);
    }
  };

  // Handler adegan dengan identitas tetap yang selalu memanggil versi
  // terbaru: lapisan dan landmark 3D yang di-memo tidak ikut render ulang
  // setiap kali halaman render (hover, modal, hitungan, dsb.).
  // ---- Mode jalan kaki ----
  const startWalk = () => {
    if (flyInActive || petakPreview || walkPhaseRef.current !== 'off') return;
    // Label hover tidak dipakai di tanah; ajakan tempat menggantikannya.
    Object.values(hoverSettersMap).forEach((set) => set(false));
    setHoveredPetakId(null);
    setWalkPrompt(null);
    setWalkReady(false);
    setWalkPhase('enter');
  };
  const exitWalk = () => {
    if (walkPhaseRef.current === 'on') setWalkPhase('exit');
  };
  // Masuk Peta langsung jalan kaki: begitu fly-in selesai, turun ke tanah
  // sekali per kunjungan (keluar lewat Esc tetap kembali ke tampilan peta).
  const autoWalkDone = useRef(!!walkResume);
  useEffect(() => {
    if (flyInActive || autoWalkDone.current) return;
    autoWalkDone.current = true;
    startWalk();
    // startWalk membaca state terbaru lewat closure render ini.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyInActive]);
  const handleWalkEntered = () => {
    setWalkPhase('on');
    window.dispatchEvent(new CustomEvent('arme:trigger', { detail: 'walk-first' }));
  };
  const handleWalkExited = () => {
    setWalkPhase('off');
    setWalkPrompt(null);
    setWalkLocked(false);
    setWalkReady(false);
  };
  const handleWalkPrompt = (id) => {
    setWalkPrompt(id);
    // Tiba di stasiun Kereta Kenangan → cap tintanya tercetak ke buku.
    const cap = capForPrompt(id);
    if (cap && (cap !== 'kota' || punyaBuku()) && stampCap(cap)) {
      playSfx('stamp');
      const n = Object.keys(getCaps()).length;
      if (n === CAPS.length) window.dispatchEvent(new CustomEvent('arme:trigger', { detail: 'cap-lengkap' }));
    }
    if (id && !walkNearSeen.current.has(id)) {
      walkNearSeen.current.add(id);
      window.dispatchEvent(new CustomEvent('arme:trigger', { detail: `walk-near-${id}` }));
    }
  };
  const handleWalkActivate = (id) => {
    if (id.startsWith('kereta-')) {
      // Di peron: pilih tujuannya dulu.
      if (id === 'kereta-turun') walkBus.kereta?.(id);
      else openStasiun(id.slice('kereta-'.length));
      return;
    }
    if (id === BUKU_LANDMARK.id) {
      bukuBaru.current = ambilBuku();
      playSfx('stamp');
      openCapBook();
      return;
    }
    if (id === 'muter-nama') {
      playSfx('paperSlide');
      sentuhHalteKosong();
      return;
    }
    if (id === 'senja-lepas') {
      playSfx('chime');
      window.dispatchEvent(new CustomEvent('arme:lepas-lentera'));
      return;
    }
    if (id.startsWith('duduk-')) {
      walkBus.duduk?.(id);
      return;
    }
    if (id.startsWith('cerita-')) {
      const route = lakukanCerita(id);
      if (Array.isArray(route)) {
        playSfx('chime');
        kabari(...route);
      } else if (route) pergiKe(route);
      return;
    }
    // Cicipan pasar, papan acara, aprikot, dan lentera (peta/acara.js).
    if (id.startsWith('acara-')) {
      const pesan = lakukan(id);
      if (pesan) kabari(...pesan);
      playSfx('paperSlide');
      return;
    }
    if (id.startsWith('tunas-') || id.startsWith('main-')) {
      const pesan = id.startsWith('main-') ? lakukanMain(id) : lakukanTunas(id);
      if (pesan) kabari(...pesan);
      return;
    }
    if (id.startsWith('pandang-')) {
      walkBus.ikuti?.();
      return;
    }
    // Jalan Linimasa: kartu momen perjalanan Eli (baca saja, tanpa pindah halaman).
    // Kepulauan Kereta Kenangan: papan Stasiun Kota dan papan bab tiap pulau.
    if (id === 'stasiun' || id.startsWith('pulau-')) {
      const st = STORY[id === 'stasiun' ? 'kota' : id.slice(6)];
      if (!st) return;
      countRead(id);
      playSfx('paperSlide');
      setPetakPreview({ id, ...st, statusOnly: true });
      return;
    }
    if (id === PAPAN_KOTA.id) {
      playSfx('paperSlide');
      setPetakPreview({ id, ...PAPAN_KOTA_STORY, statusOnly: true });
      return;
    }
    if (id === SANGGAR_ID) {
      playSfx('paperSlide');
      setPetakPreview({ id, ...SANGGAR_STORY, koleksi: kabarKelopak('sanggar') });
      return;
    }
    if (id === 'bandung-papan') {
      playSfx('paperSlide');
      setPetakPreview({ id, ...PAPAN_STORY, statusOnly: true });
      return;
    }
    // Angklung, klakson angkot, dan kendang panggung tari: dibunyikan oleh PulauBandung.jsx.
    if (id.startsWith('bandung-')) {
      window.dispatchEvent(new CustomEvent('arme:bandung', { detail: id.slice(8) }));
      if (id === 'bandung-tari') setPetakPreview({ id, ...TARI_STORY, statusOnly: true });
      if (id === 'bandung-pesan') setPetakPreview({ id, ...JPO_STORY, statusOnly: true });
      if (id === 'bandung-kampung') setPetakPreview({ id, ...KAMPUNG_STORY, statusOnly: true });
      if (id === 'bandung-danau') setPetakPreview({ id, ...DANAU_STORY, statusOnly: true });
      if (id === 'bandung-sate') setPetakPreview({ id, ...SATE_STORY, statusOnly: true });
      return;
    }
    if (id.startsWith('bab-')) {
      const b = BAB[id.slice(4)];
      if (!b) return;
      countRead(id);
      playSfx('paperSlide');
      // Gedung Teater punya ruang dalam; bangunan bab lain baru kartunya.
      if (id === 'bab-theater') setPetakPreview({ id, ...b, route: '/armeniacaTown/teater', cta: 'Masuki teater', koleksi: kabarKelopak('teater') });
      else setPetakPreview({ id, ...b, statusOnly: true });
      return;
    }
    // Lentera Harapan · #WhenThePetalsFall: selama masih ada lentera, E membuka
    // form harapan (bisa ikut dikirim ke petal book); sesudahnya E membuka kartunya.
    if (id === 'lentera-harapan') {
      if (availableOf() > 0) {
        playSfx('paperSlide');
        setLenteraForm(true);
        return;
      }
      playSfx('paperSlide');
      setPetakPreview({ id, ...lenteraCard(), statusOnly: true });
      return;
    }
    // Kartu yang memberi cahaya lightstick (linimasa/konser.js).
    const cahaya = ambilCahaya(id);
    if (cahaya) {
      playSfx('chime');
      kabari(...kabarCahaya(id, cahaya));
    }
    if (id === NYALA_ID) {
      if (nyalakanPanggung()) playSfx('chime');
      else kabari('Panggungnya masih gelap', 'Kumpulkan dulu cahaya konser di pulau-pulau jalur kereta.');
      return;
    }
    if (id.startsWith('konser-') || id.startsWith('kota-')) {
      const k = kartuKonser(id);
      if (!k) return;
      markKisahRead(id); // tercatat di Buku Perjalanan
      playSfx('paperSlide');
      setPetakPreview({ id, ...k, statusOnly: true });
      return;
    }
    if (id.startsWith('kisah-')) {
      const k = KISAH[id.slice(6)] ?? KISAH_NAMA[id.slice(6)];
      if (!k) return;
      markKisahRead(id);
      countRead(id);
      playSfx('paperSlide');
      setPetakPreview({ id, ...k, statusOnly: true });
      return;
    }
    if (id.startsWith('lini:')) {
      const m = LINIMASA_BY_ID.get(id.slice(5));
      if (!m) return;
      countRead(id);
      playSfx('paperSlide');
      setPetakPreview({
        id,
        name: m.entry.title,
        eyebrow: [m.entry.period, m.eraName || m.entry.badge].filter(Boolean).join(' · '),
        longDesc: m.entry.body,
        accent: m.eraColor || '#f4c8a8',
        statusOnly: true,
      });
      return;
    }
    const open = {
      pohon: handleCenterClick,
      gerbang: handleGerbangClick,
      lorong: handleLorongClick,
      telaga: handleTelagaClick,
      arsip: handleArsipClick,
      menara: handleMenaraClick,
      panggung: handlePanggungClick,
      airmancur: handleAirMancurClick,
      omikuji: handleOmikujiClick,
    }[id];
    open?.();
  };
  // Hover landmark hanya di mode orbit.
  const orbitOnly = (fn) => (...args) => {
    if (walkPhaseRef.current === 'off') fn(...args);
  };

  const sceneHandlers = useStableHandlers({
    onWalkEntered: handleWalkEntered,
    onWalkExited: handleWalkExited,
    onWalkPrompt: handleWalkPrompt,
    onWalkActivate: handleWalkActivate,
    onWalkExitRequest: exitWalk,
    onWalkLock: (locked) => {
      setWalkLocked(locked);
      if (locked) setWalkDragLook(false);
    },
    onWalkLockFail: () => setWalkDragLook(true),
    onWalkReady: () => setWalkReady(true),
    onFlyInComplete: handleFlyInComplete,
    onPetakHover: orbitOnly(handlePetakHover),
    onPetakOut: handlePetakOut,
    onPetakClick: handlePetakClick,
    onCenterHover: orbitOnly(handleCenterHover),
    onCenterOut: handleCenterOut,
    onCenterClick: handleCenterClick,
    onGerbangHover: orbitOnly(handleGerbangHover),
    onGerbangOut: handleGerbangOut,
    onGerbangClick: handleGerbangClick,
    onOmikujiClick: handleOmikujiClick,
    onLorongHover: orbitOnly(handleLorongHover),
    onLorongOut: handleLorongOut,
    onLorongClick: handleLorongClick,
    onTelagaHover: orbitOnly(handleTelagaHover),
    onTelagaOut: handleTelagaOut,
    onTelagaClick: handleTelagaClick,
    onArsipHover: orbitOnly(handleArsipHover),
    onArsipOut: handleArsipOut,
    onArsipClick: handleArsipClick,
    onMenaraHover: orbitOnly(handleMenaraHover),
    onMenaraOut: handleMenaraOut,
    onMenaraClick: handleMenaraClick,
    onPanggungHover: orbitOnly(handlePanggungHover),
    onPanggungOut: handlePanggungOut,
    onPanggungClick: handlePanggungClick,
    onAirMancurHover: orbitOnly(handleAirMancurHover),
    onAirMancurOut: handleAirMancurOut,
    onAirMancurClick: handleAirMancurClick,
  });

  const walkPaused = Boolean(
    selectedPetak || petakPreview || revealed || showCompletion || milestoneReveal || fadingOut || capBookOpen || pindahOpen || lenteraForm || menamaiHalte || ceritaTampil,
  );
  const walkSceneKey = `${armeniacaCount}:${discovered.size}`;

  // Penjaga stasiun diklik langsung.
  useEffect(() => {
    if (walkPhase !== 'on' || walkPaused) return undefined;
    const naik = (e) => openStasiun(e.detail);
    window.addEventListener('stasiun:naik', naik);
    return () => window.removeEventListener('stasiun:naik', naik);
    // openStasiun hanya memakai bus dan penyetel state yang tetap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walkPhase, walkPaused]);

  // Tombol B di mode jalan: buka Buku Perjalanan (tutupnya diurus CapBook sendiri).
  useEffect(() => {
    if (walkPhase !== 'on' || walkPaused) return undefined;
    const onKey = (e) => {
      const t = e.target;
      if (!['KeyB', 'KeyT', 'KeyM'].includes(e.code) || e.repeat || e.metaKey || e.ctrlKey || (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable))) return;
      if (e.code === 'KeyB') openCapBook();
      else if (e.code === 'KeyM') {
        setPenjaga(null);
        openPindah();
      }
      else if (getTas().mulai) setTasBuka(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [walkPhase, walkPaused, openCapBook, openPindah]);

  return (
    <>
      <Seo {...PAGES.townPeta} />
      <div
        className={`relative w-full h-[100dvh] bg-[#2a1f30] overflow-hidden select-none ${
          // Mode jalan kaki: nama landmark melayang disembunyikan; ajakan
          // "Masuki …" muncul saat didekati. visibility, bukan display:
          // drei menulis style.display sendiri tiap frame.
          walking ? '[&_.peta-landmark-label]:invisible' : ''
        }`}
      >
        <Suspense fallback={<SceneFallback />}>
          <Canvas
            camera={{ fov: 38, position: [9, 11, 9] }}
            dpr={dpr}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
            }}
            shadows={isMobile ? false : 'percentage'}
            onCreated={({ camera, gl }) => {
              camera.lookAt(0, 0, 0);
              // Bump tone mapping exposure (default 1.0) — push highlight
              // pop + perceived contrast. Bekerja barengan ToneMapping
              // ACES_FILMIC postprocess (renderer scales linear input
              // sebelum tonemap, dapet brighter highlight tanpa clipping).
              gl.toneMappingExposure = 1.5;
            }}
          >
            {/* Revamp: bayangan lembut otomatis (desktop). */}
            {!isMobile && <RoomShadows intensity={0.6} minCasterSize={0.45} updateEvery={walkPhase === 'on' ? 3 : 2} mapSize={1536} ikut={walkPhase === 'on' ? BAYANGAN_JALAN : null} />}
            <LajuGambar maks={dprMaks} dpr={dpr} onDpr={setDpr} pandang={walkPhase !== 'on' ? 0 : isMobile ? 0.009 : 0.005} />
            {isMobile && <PendarLampu />}
            {isMobile && walking && <ModelJauh />}
            <TamanScene
              hoveredPetakId={hoveredPetakId}
              hoveredCenter={hoveredCenter}
              hoveredGerbang={hoveredGerbang}
              hoveredLorong={hoveredLorong}
              hoveredTelaga={hoveredTelaga}
              hoveredArsip={hoveredArsip}
              hoveredMenara={hoveredMenara}
              hoveredPanggung={hoveredPanggung}
              hoveredAirMancur={hoveredAirMancur}
              previewedPetak={previewedPetak}
              flyInActive={flyInActive}
              isMobile={isMobile}
              restorationLevel={restorationLevel}
              modalOpen={Boolean(selectedPetak) || Boolean(petakPreview)}
              airMancurTier={airMancurTier}
              armeniacaCount={armeniacaCount}
              purifyProgress={purifyProgress}
              postLegacyProgress={postLegacyProgress}
              compassRotateRef={compassRotateRef}
              resetCameraRef={resetCameraRef}
              onFlyInComplete={sceneHandlers.onFlyInComplete}
              onPetakHover={sceneHandlers.onPetakHover}
              onPetakOut={sceneHandlers.onPetakOut}
              onPetakClick={sceneHandlers.onPetakClick}
              onCenterHover={sceneHandlers.onCenterHover}
              onCenterOut={sceneHandlers.onCenterOut}
              onCenterClick={sceneHandlers.onCenterClick}
              onGerbangHover={sceneHandlers.onGerbangHover}
              onGerbangOut={sceneHandlers.onGerbangOut}
              onGerbangClick={sceneHandlers.onGerbangClick}
              omikujiDrawn={omikujiDrawn}
              onOmikujiClick={sceneHandlers.onOmikujiClick}
              onLorongHover={sceneHandlers.onLorongHover}
              onLorongOut={sceneHandlers.onLorongOut}
              onLorongClick={sceneHandlers.onLorongClick}
              onTelagaHover={sceneHandlers.onTelagaHover}
              onTelagaOut={sceneHandlers.onTelagaOut}
              onTelagaClick={sceneHandlers.onTelagaClick}
              onArsipHover={sceneHandlers.onArsipHover}
              onArsipOut={sceneHandlers.onArsipOut}
              onArsipClick={sceneHandlers.onArsipClick}
              onMenaraHover={sceneHandlers.onMenaraHover}
              onMenaraOut={sceneHandlers.onMenaraOut}
              onMenaraClick={sceneHandlers.onMenaraClick}
              onPanggungHover={sceneHandlers.onPanggungHover}
              onPanggungOut={sceneHandlers.onPanggungOut}
              onPanggungClick={sceneHandlers.onPanggungClick}
              onAirMancurHover={sceneHandlers.onAirMancurHover}
              onAirMancurOut={sceneHandlers.onAirMancurOut}
              onAirMancurClick={sceneHandlers.onAirMancurClick}
              discovered={discovered}
              onDiscover={markDiscovered}
              petakVisits={petakVisits}
              walkPhase={walkPhase}
              walkPaused={walkPaused}
              walkBus={walkBus}
              walkResume={walkResume}
              walkSceneKey={walkSceneKey}
              onWalkEntered={sceneHandlers.onWalkEntered}
              onWalkExited={sceneHandlers.onWalkExited}
              onWalkPrompt={sceneHandlers.onWalkPrompt}
              onWalkActivate={sceneHandlers.onWalkActivate}
              onWalkExitRequest={sceneHandlers.onWalkExitRequest}
              onWalkLock={sceneHandlers.onWalkLock}
              onWalkLockFail={sceneHandlers.onWalkLockFail}
              onWalkReady={sceneHandlers.onWalkReady}
            />
            {!isMobile && (
              <EffectComposer multisampling={4}>
                {/* Revamp: AO kontak supaya benda menapak. */}
                {/* Di tinggi mata radius AO dikecilkan: 1 unit = setinggi warga,
                    terlalu lebar untuk sudut-sudut dekat. */}
                <N8AO ref={tanpaPassTransparan} halfRes aoRadius={walking ? 0.45 : 1.0} distanceFalloff={1} intensity={1.25} color="#1c1a20" />
                {/* Revamp: efek miniatur (tilt-shift) — atas & bawah layar
                    kabur lembut, pita tengah tajam. Sebelum Bloom supaya
                    pendar lampu tetap ada di area kabur. */}
                {/* Mode jalan kaki: efek miniatur dimatikan (mata di tanah). */}
                {!walking && (
                  <TiltShift
                    focusArea={0.5}
                    feather={0.32}
                    kernelSize={KernelSize.MEDIUM}
                    resolutionScale={0.5}
                  />
                )}
                {/* Bloom — intensity ramp drought→purified (0.45 → 0.7).
                    Drought scene gelap, bloom dim (highlight pas-pasan).
                    Purified scene cerah, bloom brighter (kota hidup,
                    cahaya kerasa). */}
                <Bloom
                  intensity={0.45 + purifyProgress * 0.25}
                  luminanceThreshold={0.78}
                  luminanceSmoothing={0.4}
                  mipmapBlur
                />
                {/* Vignette darkness ramp — drought oppressive heavy
                    edge (0.85), purified open lighter (0.62). Visualizes
                    "kota lebih terbuka" feeling progressive. */}
                <Vignette
                  eskil={false}
                  offset={0.28}
                  darkness={0.85 - purifyProgress * 0.45}
                />
                {/* ACES filmic tonemapping — pal warm-cool twilight jadi
                    lebih dramatik & film-grade, bukan flat sRGB. */}
                <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
              </EffectComposer>
            )}
            {import.meta.env.DEV && <Stats />}
          </Canvas>
        </Suspense>

        <TamanHeader modalOpen={Boolean(petakPreview) || walking} />
        <KabarTahunBaru hidden={Boolean(petakPreview)} />
        <PetaRestorationIndicator
          count={armeniacaCount}
          loaded={countIsLive}
          modalOpen={Boolean(petakPreview) || walking}
        />
        <PetakPreviewModal
          petak={petakPreview}
          onClose={handlePetakPreviewClose}
          onConfirm={handlePetakPreviewConfirm}
        />
        <DiscoveryProgressBadge
          rapat={isMobile && walking}
          discovered={discovered}
          armeniacaCount={armeniacaCount}
          modalOpen={Boolean(petakPreview) || Boolean(revealed) || capBookOpen || pindahOpen || ceritaTampil}
        />
        <DiscoveryRevealCard def={revealed} onClose={dismissReveal} />
        <DiscoveryCompletionCard
          open={showCompletion}
          onClose={dismissCompletion}
        />
        {/* Intro narasi first-visit dulu di sini (TamanPetaIntroTitle)
            — sekarang Arme yang jadi welcomer langsung (ArmeMascot
            welcome dialog cover narrative "warga terakhir + kota
            kering + nungguin"). IntroTitle definition tetep di file
            buat reference / future revival kalau perlu. */}
        {/* Arme — warga terakhir ArmeniacaTown. Mascot 2-frame (idle
            hand-to-chin + talking pointing), nyambut + ngenarrate
            milestone + replay drawer. Auto-hide saat modal kebuka. */}
        <ArmeMascot
          armeniacaCount={armeniacaCount}
          flyInActive={flyInActive}
          modalOpen={(isMobile && walking && (adaTeks || walkPrompt === 'kereta-turun')) || Boolean(selectedPetak) || Boolean(petakPreview) || Boolean(revealed) || capBookOpen || pindahOpen || ceritaTampil}
          isMobile={isMobile}
          walkQuiet={walking && isMobile}
        />
        <AmbientAudio position="top-right" />
        <RotateRecommendation />
        <TownPageFade />
        {/* Milestone reveal — fades in over semi-dark overlay when
            armeniacaCount crosses a key threshold. Session-gated. */}
        <MilestoneRevealCard
          milestone={milestoneReveal}
          onClose={() => setMilestoneReveal(null)}
        />
        {/* Fade-to-black overlay for peta→room transition. Triggered
            by handlePetakPreviewConfirm; GSAP animates opacity 0→1,
            then navigate fires. Room page's TownPageFade fades back. */}
        {fadingOut && (
          <div
            ref={fadeOverlayRef}
            className="pointer-events-none fixed inset-0 z-[999] bg-black"
            aria-hidden="true"
          />
        )}
        {/* Gesture hint — mobile-only, session-gated, auto-dismisses.
            Shows "Seret untuk putar · Cubit untuk zoom" for 4s after
            fly-in completes. Hidden when any modal is open. */}
        {isMobile && gestureHintVisible && !flyInActive && !petakPreview && !walking && (
          <div className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 z-10">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-black/50 backdrop-blur-sm ring-1 ring-white/15 text-white/65 text-[10px] uppercase tracking-[0.2em] whitespace-nowrap">
              <i className="ri-drag-move-fill text-xs opacity-60" />
              <span>Seret untuk putar</span>
              <span className="text-white/25">·</span>
              <span>Cubit untuk zoom</span>
            </div>
          </div>
        )}
        {/* Camera reset button — snaps OrbitControls back to default
            isometric position. Hidden during fly-in and when modal open. */}
        {/* Mode jalan kaki: tombol masuk (orbit) dan seluruh HUD-nya. */}
        {!flyInActive && !petakPreview && !walking && <WalkStartButton onClick={startWalk} />}
        {walking && (
          <Suspense fallback={null}>
          <PetaWalkHud
            phase={walkPhase}
            isMobile={isMobile}
            locked={walkLocked}
            dragLook={walkDragLook}
            ready={walkReady}
            paused={walkPaused}
            promptId={walkPrompt}
            bus={walkBus}
            onExit={exitWalk}
            onActivate={handleWalkActivate}
          />
          {menamaiHalte && <NamaHalteForm />}
          {walkPhase === 'on' && adaTas && !walkPaused && (
            <button
              type="button"
              onClick={() => setTasBuka(true)}
              aria-keyshortcuts="T"
              aria-haspopup="dialog"
              title="Isi tas pos (T)"
              className={`${pill} absolute z-20 flex items-center gap-2 ${isMobile ? 'top-[108px] left-[124px] h-9 px-3 text-xs' : 'top-[192px] left-[136px] h-9 px-3.5 text-[13px]'}`}
            >
              <i className="ri-mail-line" />
              <span>Tas</span>
            </button>
          )}
          <AdeganCerita
            onTuntas={(id) => {
              ceritaTuntas(id);
              // Pembuat lentera membukakan pintunya sendiri.
              if (id === 'ketuk') pergiKe(RUTE_BENGKEL);
            }}
          />
          {tasBuka && <IsiTas onClose={tutupTas} />}
          {walkPhase === 'on' && tawarLanjut && <LanjutkanCerita onClose={tutupTawaran} />}
          {lenteraForm && <LenteraForm onRelease={releaseWish} onClose={closeLenteraForm} />}
          {lenteraNews && walkPhase === 'on' && !walkPaused && (
            <div
              role="status"
              className="pointer-events-none absolute z-20 left-1/2 -translate-x-1/2 top-20 rounded-full bg-[#fbe9ec]/95 px-5 py-2 text-sm text-[#4a2a34] shadow-lg ring-1 ring-black/10"
            >
              <i className="ri-fire-line mr-1.5 text-[#b04a68]" />
              Lentera baru menunggu di Terminal Senja
            </div>
          )}
          {walkPhase === 'on' && (!walkPaused || capBookOpen) && (
            <CapBook isMobile={isMobile} open={capBookOpen} onOpen={openCapBook} onClose={closeCapBook} onNaik={naikDariBuku} />
          )}
          {walkPhase === 'on' && walkReady && (!walkPaused || pindahOpen) && (
            <PindahPulau
              isMobile={isMobile}
              open={pindahOpen}
              penjaga={penjaga}
              bus={walkBus}
              onOpen={() => {
                setPenjaga(null);
                openPindah();
              }}
              onClose={closePindah}
            />
          )}
          </Suspense>
        )}
        {!flyInActive && !petakPreview && !walking && (
          <button
            type="button"
            onClick={() => resetCameraRef.current?.()}
            className="pointer-events-auto absolute bottom-6 left-4 md:bottom-8 md:left-6 z-10 w-10 h-10 md:w-12 md:h-12 rounded-full bg-black/35 backdrop-blur-sm ring-1 ring-white/15 flex items-center justify-center text-white/50 hover:text-white/85 hover:bg-black/50 transition"
            title="Reset posisi kamera"
            aria-label="Reset posisi kamera"
          >
            <i className="ri-focus-3-line text-base" />
          </button>
        )}
        {/* Compass widget — N selalu tunjuk world -Z direction. Rotates
            via CompassTracker (useFrame ref-mutation, no React re-render). */}
        <div className="pointer-events-none absolute bottom-6 right-4 md:bottom-8 md:right-6 z-10 w-12 h-12 md:w-14 md:h-14">
          <div className="relative w-full h-full rounded-full bg-black/35 backdrop-blur-sm ring-1 ring-white/15 flex items-center justify-center">
            <div
              ref={compassRotateRef}
              className="absolute inset-1"
              style={{ willChange: 'transform' }}
            >
              <span className="absolute top-0 left-1/2 -translate-x-1/2 text-white/85 text-xs md:text-[10px] font-bold leading-none">
                N
              </span>
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 text-white/45 text-xs md:text-[10px] leading-none">
                S
              </span>
              <span className="absolute left-0 top-1/2 -translate-y-1/2 text-white/45 text-xs md:text-[10px] leading-none">
                W
              </span>
              <span className="absolute right-0 top-1/2 -translate-y-1/2 text-white/45 text-xs md:text-[10px] leading-none">
                E
              </span>
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-white/50" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default TamanPetaPage;
