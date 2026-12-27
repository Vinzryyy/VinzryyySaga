/**
 * Lapisan DOM mode jalan kaki: tombol masuk/keluar, bidikan, ajakan
 * tempat, petunjuk kontrol, dan kontrol sentuh HP (joystick muncul di
 * tempat jempol menyentuh, geser kanan untuk menoleh, ketuk benda).
 * Pengendali di dalam Canvas membaca/menulis lewat `bus` (config.js).
 * Dimuat terpisah (React.lazy di pages/TamanPeta.jsx) saat mode jalan dipakai;
 * tombol masuknya ada di WalkStartButton.jsx.
 */
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { TUJUAN } from './tujuan';
import { useAdaTeks } from '../linimasa/adaTeks';
import { KarcisDisodorkan } from '../linimasa/KartuKarcis';
import { JUDUL_BANDUNG, getKisah, subscribeKisah } from '../linimasa/kisahBandung';
import { CERITA_PULAU } from '../linimasa/ceritaPulau';
import { getMalam, subscribeMalam } from '../linimasa/malamKota';
import { LAMA_TEKS } from '../linimasa/jejak';
import { KALIMAT, NAMA_ELI } from '../linimasa/namaStasiun';
import { WALK_LANDMARKS } from './config';
import { pill } from './hudStyle';
import { getJelajah, subscribeJelajah } from './jelajah';
import JelajahHud from './JelajahHud';
import ModeFoto from './ModeFoto';
import TombolPenumpang from './TombolPenumpang';
import { getTumpang, subscribeTumpang } from '../linimasa/kabin';

const HUD_CSS = `
.pw-cross{width:0;height:0}
.pw-cross .pw-dot{position:absolute;left:-3px;top:-3px;width:6px;height:6px;border-radius:9999px;
  background:rgba(255,248,236,.85);box-shadow:0 0 0 1px rgba(0,0,0,.35),0 1px 4px rgba(0,0,0,.45);
  transition:all .16s ease-out}
.pw-cross[data-aim="1"] .pw-dot{left:-11px;top:-11px;width:22px;height:22px;background:transparent;
  border:2px solid rgba(255,236,200,.95)}
.pw-cross .pw-label{position:absolute;left:50%;top:18px;transform:translateX(-50%);white-space:nowrap;
  opacity:0;transition:opacity .16s ease-out;font-size:11px;letter-spacing:.12em;text-transform:uppercase;
  color:rgba(255,244,226,.92);text-shadow:0 1px 3px rgba(0,0,0,.7)}
.pw-cross[data-aim="1"] .pw-label{opacity:1}
@keyframes pw-in{from{opacity:0;transform:translate(-50%,6px)}to{opacity:1;transform:translate(-50%,0)}}
.pw-rise{animation:pw-in .22s ease-out both}
@keyframes pw-ruas{0%{opacity:0}14%{opacity:1}84%{opacity:1}100%{opacity:0}}
@keyframes pw-nama{from{opacity:0}to{opacity:1}}
@keyframes pw-lepas{0%,45%{opacity:1;filter:blur(0)}100%{opacity:0;filter:blur(6px)}}
@keyframes pw-jadi{from{opacity:0;filter:blur(6px)}to{opacity:1;filter:blur(0)}}
.pw-ruas{padding:22px 40px;text-shadow:0 1px 8px rgba(18,12,16,.8);
  background:radial-gradient(closest-side,rgba(18,12,16,.72),rgba(18,12,16,.5) 55%,rgba(18,12,16,0))}
`;

const keycap =
  'inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-md bg-white/90 text-[#2a1f30] text-[11px] font-bold shadow';

function TouchControls({ bus, enabled }) {
  const joyId = useRef(null);
  const lookId = useRef(null);
  const start = useRef(new Map());
  const lookLast = useRef({ x: 0, y: 0 });
  const center = useRef({ x: 0, y: 0 });
  const baseRef = useRef(null);
  const knobRef = useRef(null);
  const [joyActive, setJoyActive] = useState(false);
  const R = 46;

  const placeBase = (x, y) => {
    const b = baseRef.current;
    if (!b) return;
    b.style.left = `${x}px`;
    b.style.top = `${y}px`;
  };
  const setKnob = (dx, dy) => {
    const k = knobRef.current;
    if (k) k.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  };
  const releaseJoy = () => {
    joyId.current = null;
    bus.joy.x = 0;
    bus.joy.y = 0;
    setKnob(0, 0);
    setJoyActive(false);
  };

  useEffect(() => {
    if (!enabled) {
      joyId.current = null;
      lookId.current = null;
      bus.joy.x = 0;
      bus.joy.y = 0;
    }
  }, [enabled, bus]);

  // Tanpa preventDefault: React memasang touchstart/touchmove sebagai
  // listener pasif. Gulir dan zoom sudah dicegah touch-action: none.
  const onStart = (e) => {
    const w = window.innerWidth;
    for (const t of e.changedTouches) {
      start.current.set(t.identifier, { x: t.clientX, y: t.clientY, at: performance.now(), moved: 0 });
      if (t.clientX < w * 0.45 && joyId.current === null) {
        joyId.current = t.identifier;
        center.current = { x: t.clientX, y: t.clientY };
        placeBase(t.clientX, t.clientY);
        setKnob(0, 0);
        setJoyActive(true);
      } else if (lookId.current === null) {
        lookId.current = t.identifier;
        lookLast.current = { x: t.clientX, y: t.clientY };
      }
    }
  };
  const onMove = (e) => {
    for (const t of e.changedTouches) {
      const st = start.current.get(t.identifier);
      if (st) st.moved = Math.max(st.moved, Math.hypot(t.clientX - st.x, t.clientY - st.y));
      if (t.identifier === joyId.current) {
        let dx = t.clientX - center.current.x;
        let dy = t.clientY - center.current.y;
        const d = Math.hypot(dx, dy);
        if (d > R) {
          // Jempol keluar lingkaran: lingkaran ikut terseret.
          center.current.x += (dx / d) * (d - R);
          center.current.y += (dy / d) * (d - R);
          placeBase(center.current.x, center.current.y);
          dx = (dx / d) * R;
          dy = (dy / d) * R;
        }
        bus.joy.x = dx / R;
        bus.joy.y = -dy / R;
        setKnob(dx, dy);
      } else if (t.identifier === lookId.current) {
        bus.look.dx += t.clientX - lookLast.current.x;
        bus.look.dy += t.clientY - lookLast.current.y;
        lookLast.current = { x: t.clientX, y: t.clientY };
      }
    }
  };
  const onEnd = (e) => {
    for (const t of e.changedTouches) {
      const st = start.current.get(t.identifier);
      start.current.delete(t.identifier);
      if (t.identifier === joyId.current) releaseJoy();
      else if (t.identifier === lookId.current) lookId.current = null;
      // Ketukan singkat = sentuh benda di titik itu.
      if (st && e.type === 'touchend' && st.moved < 10 && performance.now() - st.at < 300) {
        const x = (t.clientX / window.innerWidth) * 2 - 1;
        const y = -(t.clientY / window.innerHeight) * 2 + 1;
        bus.interactAt?.(x, y);
      }
    }
  };

  return (
    <>
      <div
        className="pw-sentuh absolute inset-0 z-10"
        style={{ touchAction: 'none', pointerEvents: enabled ? 'auto' : 'none' }}
        onTouchStart={onStart}
        onTouchMove={onMove}
        onTouchEnd={onEnd}
        onTouchCancel={onEnd}
      />
      {/* Joystick: bayangan di pojok sebagai petunjuk, pindah ke jempol. */}
      <div
        ref={baseRef}
        className={`pointer-events-none fixed z-20 w-[92px] h-[92px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/30 bg-black/25 backdrop-blur-[2px] transition-opacity ${
          enabled ? (joyActive ? 'opacity-100' : 'opacity-45') : 'opacity-0'
        }`}
        style={{ left: 74, top: 'calc(100% - 118px)' }}
      >
        <div
          ref={knobRef}
          className="absolute top-1/2 left-1/2 w-11 h-11 rounded-full bg-white/50"
          style={{ transform: 'translate(-50%, -50%)' }}
        />
      </div>
    </>
  );
}

/** Selama naik kereta: satu kalimat Eli di antara stasiun, namanya di tiap stasiun. */
function TeksKereta({ bus, isMobile, hidden }) {
  const [r, setR] = useState(null);
  useEffect(() => {
    // `lalu`: ruas sebelumnya, supaya nama lama bisa memudar menjadi yang baru.
    bus.hud.ruas = (next) => setR((prev) => next && { ...next, lalu: prev?.ruas });
    return () => {
      bus.hud.ruas = null;
    };
  }, [bus]);
  if (!r || hidden) return null;
  if (r.ruas.includes('>') && r.rute)
    return (
      <>
        <Kalimat r={r} isMobile={isMobile} />
        <JalurKereta key={r.rute.ke} bus={bus} rute={r.rute} isMobile={isMobile} />
      </>
    );
  return <Kalimat r={r} isMobile={isMobile} />;
}

/** Garis jalur selama perjalanan: stasiun yang dilewati, dan titik keretanya (--s diisi pengendali). */
function JalurKereta({ bus, rute, isMobile }) {
  const { from, to, ke } = rute;
  const kiri = `calc((var(--s) - ${from}) / ${to - from} * 100%)`;
  const lewat = TUJUAN.filter((T) => (T.s - from) * (T.s - to) <= 0.5 || T.id === ke);
  return (
    <div
      ref={(el) => {
        bus.hud.jalur = el;
      }}
      aria-hidden="true"
      className={`pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 rounded-full bg-black/45 px-6 backdrop-blur-sm ${isMobile ? 'bottom-[78px] portrait:bottom-[244px] w-[min(46vw,340px)] py-3' : 'bottom-7 w-[420px] py-4'}`}
      style={{ '--s': from }}
    >
      <div className="relative h-[3px] rounded-full bg-white/25">
        <div className="absolute inset-y-0 left-0 rounded-full bg-white/80" style={{ width: kiri }} />
        {lewat.map((T) => (
          <span
            key={T.id}
            className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ${T.id === ke ? 'h-4 w-4 ring-2 ring-white' : 'h-2.5 w-2.5'}`}
            style={{ left: `${Math.min(100, Math.max(0, ((T.s - from) / (to - from)) * 100))}%`, background: T.warna }}
          />
        ))}
        <i className="ri-train-line absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#fff6e8] px-1 text-sm leading-5 text-[#2a1f30]" style={{ left: kiri }} />
      </div>
    </div>
  );
}

function Kalimat({ r, isMobile }) {
  const nama = r.ruas[0] === '@' ? NAMA_ELI[r.ruas.slice(1)] : null;
  const k = KALIMAT[r.ruas];
  const lama = nama && NAMA_ELI[r.lalu?.split('>')[0]]?.nama;
  const ganti = lama && lama !== nama.nama;
  if (!nama && !k) return null;
  return (
    <div
      key={r.ruas}
      aria-live="polite"
      className={`pw-ruas pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 w-[min(86vw,620px)] text-center text-[#fff6e8] ${
        isMobile ? 'top-[14%]' : 'top-[10%]'
      }`}
      style={{ animation: nama ? 'pw-nama .7s ease-out both' : `pw-ruas ${Math.min(6, r.dur).toFixed(2)}s ease-in-out both` }}
    >
      {nama ? (
        <>
          <p className="text-xs md:text-sm text-white/80">{nama.bab}</p>
          <p className="font-header mt-1 grid justify-items-center text-3xl md:text-5xl">
            {ganti && (
              <span aria-hidden="true" className="[grid-area:1/1]" style={{ animation: 'pw-lepas 2.2s ease-in-out both' }}>
                {lama}
              </span>
            )}
            <span className="[grid-area:1/1]" style={ganti ? { animation: 'pw-jadi 1.5s 1.7s ease-out both' } : undefined}>
              {nama.nama}
            </span>
          </p>
        </>
      ) : (
        <>
          <p className="font-header text-xl md:text-3xl leading-snug" style={{ textWrap: 'balance' }}>
            “{k.teks}”
          </p>
          <p className="mt-2 text-xs md:text-sm text-white/90">@H_EliJKT48 · {k.tanggal}</p>
        </>
      )}
    </div>
  );
}

const langgananPadam = (fn) => {
  const lepas = [...CERITA_PULAU.map((C) => C.langganan(fn)), subscribeMalam(fn)];
  return () => lepas.forEach((f) => f());
};
const adaPadam = () => getMalam().padam || CERITA_PULAU.some((C) => Boolean(C.baca().padam));
/** Lampu padam sejenak sebelum suasana sebuah cerita berganti, dan saat naik turun mercusuar. */
function LampuPadam() {
  const padam = useSyncExternalStore(langgananPadam, adaPadam);
  return <div aria-hidden className={`pointer-events-none absolute inset-0 z-[15] bg-[#120c10] transition-opacity duration-700 ${padam ? 'opacity-100' : 'opacity-0'}`} />;
}

/**
 * Kalimat di perhentian cerita sebuah pulau (linimasa/ceritaPulau.js).
 * `teksBawah` di sebuah langkah: teksnya turun, supaya tidak menutupi yang sedang dilihat.
 */
function TeksJejak({ isMobile, hidden, langganan, baca, jumlah }) {
  const { teks: T, at } = useSyncExternalStore(langganan, baca);
  if (!T || hidden) return null;
  return (
    <div
      key={T.id}
      aria-live="polite"
      className={`pw-ruas pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 w-[min(86vw,620px)] text-center text-[#fff6e8] ${
        T.teksBawah
          ? isMobile ? 'top-[52%] portrait:top-[44%]' : 'top-[36%]'
          : isMobile ? 'top-[14%] portrait:top-[29%]' : 'top-[10%]'
      }`}
      style={{ animation: `pw-ruas ${LAMA_TEKS}s ease-in-out both` }}
    >
      {T.judul && <p className="mb-1 text-xs md:text-sm text-white/80">{T.judul}</p>}
      <p className="font-header text-xl md:text-3xl leading-snug" style={{ textWrap: 'balance' }}>
        {T.kutip ? `“${T.kutip}”` : T.teks}
      </p>
      {at >= 0 && T.x !== undefined && <p className="mt-2 text-xs text-white/90">Jejak {at + 1} dari {jumlah}</p>}
      {T.sumber && <p className="mt-2 text-xs md:text-sm text-white/90">{T.sumber}</p>}
      {T.kutip && <p className="mt-2 text-xs md:text-sm text-white/90">@H_EliJKT48 · {T.tanggal}</p>}
    </div>
  );
}

/** Judul Pulau Bandung saat pertama kali diinjak (linimasa/kisahBandung.js). */
function JudulPulau({ isMobile, hidden }) {
  const { judul } = useSyncExternalStore(subscribeKisah, getKisah);
  if (!judul || hidden) return null;
  return (
    <p
      aria-live="polite"
      className={`pw-ruas font-header pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 w-[min(90vw,820px)] text-center text-[#fff6e8] text-4xl md:text-6xl leading-tight ${
        isMobile ? 'top-[16%]' : 'top-[14%]'
      }`}
      style={{ textWrap: 'balance', animation: 'pw-ruas 5.5s ease-in-out both' }}
    >
      {JUDUL_BANDUNG}
    </p>
  );
}

export default function PetaWalkHud({
  phase,
  isMobile,
  locked,
  dragLook = false,
  ready,
  paused,
  promptId,
  bus,
  onExit,
  onActivate,
}) {
  const on = phase === 'on';
  const live = on && !paused;
  const adaTeks = useAdaTeks();
  // Tulisan "Turun di …" ikut berganti saat keretanya dihentikan.
  useSyncExternalStore(subscribeTumpang, () => getTumpang().henti);
  const diKereta = useSyncExternalStore(subscribeTumpang, () => getTumpang().duduk);
  // Label ajakan di titik pandang berganti mengikuti arah pandang.
  useSyncExternalStore(subscribeJelajah, () => getJelajah().bidik);
  useSyncExternalStore(subscribeMalam, getMalam); // label lentera berganti selagi tombolnya tampil
  const prompt = promptId ? WALK_LANDMARKS.find((l) => l.id === promptId) : null;
  // Petunjuk singkat setelah kursor terkunci / pindah ke mode seret /
  // di awal sesi HP.
  const [hintFresh, setHintFresh] = useState(true);
  useEffect(() => {
    if (!on) return undefined;
    const t = setTimeout(() => setHintFresh(false), isMobile ? 7000 : dragLook ? 8000 : 4500);
    return () => clearTimeout(t);
  }, [on, isMobile, locked, dragLook]);
  const lookKey = `${locked}|${dragLook}`;
  const [prevLookKey, setPrevLookKey] = useState(lookKey);
  if (prevLookKey !== lookKey) {
    setPrevLookKey(lookKey);
    setHintFresh(true);
  }

  return (
    <>
      <style>{HUD_CSS}</style>

      {/* Layar menggelap sebentar saat naik/turun kereta */}
      <div
        ref={(el) => {
          bus.hud.gelap = el;
        }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[15] bg-[#120c10]"
        style={{ opacity: 0 }}
      />

      {on && <JelajahHud bus={bus} isMobile={isMobile} live={live && ready} />}
      {live && <TombolPenumpang bus={bus} isMobile={isMobile} />}
      {on && <ModeFoto bus={bus} isMobile={isMobile} live={live && ready} />}
      {on && <TeksKereta bus={bus} isMobile={isMobile} hidden={paused} />}
      {live && <KarcisDisodorkan isMobile={isMobile} />}
      {on && <JudulPulau isMobile={isMobile} hidden={paused} />}
      {on && <LampuPadam />}
      {on && CERITA_PULAU.map((C) => <TeksJejak key={C.id} isMobile={isMobile} hidden={paused} langganan={C.langganan} baca={C.baca} jumlah={C.jumlah} />)}

      {isMobile && on && <TouchControls bus={bus} enabled={live} />}

      {isMobile && live && ready && !diKereta && promptId !== 'duduk-berdiri' && (
        <button
          type="button"
          onPointerDown={() => bus.lompat?.()}
          onClick={(e) => e.detail === 0 && bus.lompat?.()}
          className={`${pill} absolute z-20 right-[104px] bottom-5 portrait:right-4 portrait:bottom-[244px] w-14 h-14 flex items-center justify-center`}
          style={{ touchAction: 'none' }}
          aria-label="Lompat"
        >
          <i className="ri-arrow-up-line text-2xl" />
        </button>
      )}

      {/* Keluar. HP: tombol bulat, tengah atas dipakai ajakan musik. */}
      {on && !paused && (
        <button
          type="button"
          onClick={onExit}
          className={`${pill} absolute z-20 flex items-center justify-center gap-2 ${
            isMobile ? 'top-4 left-4 w-11 h-11' : 'top-6 left-6 h-10 px-4 text-sm'
          }`}
          title="Kembali ke peta (Esc)"
          aria-label="Kembali ke peta"
        >
          <i className="ri-arrow-left-line text-lg md:text-base" />
          {!isMobile && <span>Kembali ke peta</span>}
        </button>
      )}

      {/* Bidikan (desktop, kursor terkunci) */}
      {!isMobile && live && locked && (
        <div
          ref={(el) => {
            bus.hud.cross = el;
          }}
          className="pw-cross pointer-events-none absolute left-1/2 top-1/2 z-20"
          data-aim="0"
        >
          <div className="pw-dot" />
          <div
            className="pw-label"
            ref={(el) => {
              bus.hud.crossLabel = el;
            }}
          />
        </div>
      )}

      {/* Menyiapkan peta tabrakan */}
      {on && !ready && (
        <div className="pointer-events-none absolute top-5 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-black/45 backdrop-blur-sm ring-1 ring-white/10 text-white/70 text-[11px] tracking-[0.2em] uppercase">
          Menyiapkan jalan…
        </div>
      )}

      {/* Ajakan tempat terdekat */}
      {live && prompt && (
        <button
          key={prompt.id}
          type="button"
          onClick={() => onActivate(prompt.id)}
          className={`${pill} pw-rise absolute left-1/2 z-20 ${
            isMobile ? 'bottom-5 portrait:bottom-[184px] h-12 px-5 text-sm' : 'bottom-24 h-11 px-4 text-sm'
          } flex items-center gap-2.5`}
          style={{ transform: 'translateX(-50%)' }}
        >
          {!isMobile && <span className={keycap}>E</span>}
          {isMobile && <i className={`${prompt.id.startsWith('kereta-') ? 'ri-train-line' : prompt.id.startsWith('pandang-') ? 'ri-windy-line' : prompt.id.startsWith('duduk-angkot') || prompt.id.startsWith('duduk-cepat') || prompt.id === 'duduk-sampai' ? 'ri-train-line' : prompt.id.startsWith('duduk-') ? 'ri-armchair-line' : 'ri-door-open-line'} text-base text-amber-200/90`} />}
          <span className="whitespace-nowrap">{prompt.label}</span>
        </button>
      )}

      {/* Petunjuk kontrol */}
      {live && !isMobile && promptId !== 'kereta-turun' && ((!locked && !dragLook) || hintFresh) && (
        <div className="pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-full bg-black/40 backdrop-blur-sm ring-1 ring-white/10 text-white/70 text-[11px] whitespace-nowrap flex items-center gap-3">
          {dragLook && !locked ? (
            <>
              <span className="text-amber-100/90">Seret layar untuk menoleh</span>
              <span className="text-white/25">·</span>
              <span>
                <b className="text-white/90">Klik</b> benda di dekatmu
              </span>
              <span>
                <b className="text-white/90">WASD</b> jalan
              </span>
              <span>
                <b className="text-white/90">Shift</b> lari
              </span>
              <span>
                <b className="text-white/90">Spasi</b> lompat
              </span>
              <span>
                <b className="text-white/90">Esc</b> keluar
              </span>
            </>
          ) : !locked ? (
            <>
              <span className="text-amber-100/90">Klik layar untuk melihat sekeliling</span>
              <span className="text-white/25">·</span>
              <span>
                <b className="text-white/90">WASD</b> jalan
              </span>
              <span>
                <b className="text-white/90">Shift</b> lari
              </span>
              <span>
                <b className="text-white/90">Spasi</b> lompat
              </span>
              <span>
                <b className="text-white/90">Esc</b> keluar
              </span>
            </>
          ) : (
            <>
              <span>
                Arahkan titik ke benda, <b className="text-white/90">klik</b> atau <b className="text-white/90">E</b>
              </span>
              <span className="text-white/25">·</span>
              <span>
                <b className="text-white/90">Esc</b> lepas kursor
              </span>
            </>
          )}
        </div>
      )}
      {live && isMobile && hintFresh && !adaTeks && promptId !== 'kereta-turun' && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-20 w-[min(88vw,340px)] px-4 py-2 rounded-2xl bg-black/45 backdrop-blur-sm ring-1 ring-white/10 text-white/75 text-[11px] text-center leading-relaxed">
          Geser di kiri untuk berjalan, geser di kanan untuk menoleh, tombol panah untuk melompat. Ketuk benda di dekatmu untuk menyapanya.
        </div>
      )}
    </>
  );
}
