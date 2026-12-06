/**
 * Lapisan DOM mode jalan kaki: tombol masuk/keluar, bidikan, ajakan
 * tempat, petunjuk kontrol, dan kontrol sentuh HP (joystick muncul di
 * tempat jempol menyentuh, geser kanan untuk menoleh, ketuk benda).
 * Pengendali di dalam Canvas membaca/menulis lewat `bus` (config.js).
 * Dimuat terpisah (React.lazy di pages/TamanPeta.jsx) saat mode jalan dipakai;
 * tombol masuknya ada di WalkStartButton.jsx.
 */
import React, { useEffect, useRef, useState } from 'react';
import { WALK_LANDMARKS } from './config';
import { pill } from './hudStyle';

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
        className="absolute inset-0 z-10"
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

      {isMobile && on && <TouchControls bus={bus} enabled={live} />}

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
            isMobile ? 'bottom-[184px] h-12 px-5 text-sm' : 'bottom-24 h-11 px-4 text-sm'
          } flex items-center gap-2.5`}
          style={{ transform: 'translateX(-50%)' }}
        >
          {!isMobile && <span className={keycap}>E</span>}
          {isMobile && <i className="ri-door-open-line text-base text-amber-200/90" />}
          <span className="whitespace-nowrap">{prompt.label}</span>
        </button>
      )}

      {/* Petunjuk kontrol */}
      {live && !isMobile && ((!locked && !dragLook) || hintFresh) && (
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
      {live && isMobile && hintFresh && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-20 w-[min(88vw,340px)] px-4 py-2 rounded-2xl bg-black/45 backdrop-blur-sm ring-1 ring-white/10 text-white/75 text-[11px] text-center leading-relaxed">
          Geser di kiri untuk berjalan, geser di kanan untuk menoleh. Ketuk benda di dekatmu untuk menyapanya.
        </div>
      )}
    </>
  );
}
