/**
 * Rasi perjalanan Eli di langit jauh Lorong Pohon: tiap milestone satu
 * bintang (sprite berpendar warna eranya, bukan cakram), garis tipis
 * antarbintang satu era, nama era yang muncul saat langit itu dipandang.
 *
 * Dipasang di dalam <FollowCamera> (sky.jsx), di bola SKY_R. Perilaku
 * sama dengan versi lama: sorot saat disentuh, denyut saat dipilih,
 * sorot era dari EraGuide, denyut jangkar saat peristiwa 'recent'/'old'.
 */
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { ERA_DEFS } from '../r1/era';
import { hashSeed } from '../r1/utils';
import { SKY_R, eraDir, milestoneDir } from './layout';
import { starTexture } from './glow';

const LABEL_FONT = '"Fraunces Variable", serif';
const DRAG_TOLERANCE = 6; // px: lepas seret bukan klik

function MilestoneStar({ star, hovered, selected, spotlit, previewLit, signatureEvent, modalOpen, visRef, onHover, onOut, onClick }) {
  const ref = useRef();
  const labelRef = useRef();
  const fade = useRef(1);
  const pos = useMemo(() => milestoneDir(star.id).multiplyScalar(SKY_R), [star.id]);
  const color = useMemo(() => new THREE.Color(star.color).lerp(new THREE.Color('#ffffff'), 0.18), [star.color]);
  const phase = useMemo(() => hashSeed(`${star.id}-tw`) * Math.PI * 2, [star.id]);
  const upcoming = star.upcoming === true;
  useFrame((state, dt) => {
    const sp = ref.current;
    if (!sp) return;
    const t = state.clock.elapsedTime;
    // Label disembunyikan bila bintang tertutup tajuk pohon (kecuali disorot/dipilih).
    if (labelRef.current) {
      const target = hovered || selected ? 1 : (visRef?.current.get(star.id) ?? 1);
      fade.current += (target - fade.current) * Math.min(1, dt * 6);
      labelRef.current.style.opacity = fade.current.toFixed(3);
    }
    const twinkle = 0.9 + Math.sin(t * 0.6 + phase) * 0.1 + Math.sin(t * 3.1 + phase * 2) * 0.04;
    let glow = upcoming ? 0.42 : 0.82;
    let scale = 1;
    if (hovered) {
      glow += 0.35;
      scale = 1.32;
    }
    if (selected) {
      glow += 0.2 + Math.sin(t * 1.4) * 0.12;
      scale *= 1.12;
    }
    if (spotlit) {
      glow += 0.3 + Math.sin(t * 5) * 0.2;
      scale *= 1.26;
    }
    if (previewLit) {
      glow += 0.15 + Math.sin(t * 3) * 0.08;
      scale *= 1.1;
    }
    if (signatureEvent) {
      const dt = t - signatureEvent.time;
      if (dt > 0 && dt < 3) {
        const env = Math.sin((dt / 3) * Math.PI);
        if ((signatureEvent.type === 'recent' && star.isRecentAnchor) || (signatureEvent.type === 'old' && star.isOldAnchor)) {
          glow += env * 0.45;
          scale *= 1 + env * 0.3;
        }
      }
    }
    sp.material.opacity = Math.min(1, glow * twinkle);
    sp.scale.setScalar(3.2 * scale);
  });
  return (
    <group position={pos.toArray()}>
      <sprite
        ref={ref}
        renderOrder={-6}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > DRAG_TOLERANCE) return;
          onClick?.(star);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover?.(star.id);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onOut?.(star.id);
        }}
      >
        <spriteMaterial
          map={starTexture()}
          color={color}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
          toneMapped={false}
        />
      </sprite>
      {(!modalOpen || hovered || selected) && (
        <Html position={[0, -2.1, 0]} center occlude={false} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div ref={labelRef} className="text-center whitespace-nowrap" style={{ fontFamily: LABEL_FONT, fontStyle: 'italic', color: star.color, textShadow: '0 0 8px rgba(0,0,0,0.9)' }}>
            <div style={{ fontSize: '11px', letterSpacing: '0.18em', opacity: hovered ? 0.95 : selected ? 0.85 : 0.5 }}>{star.year}</div>
            {(hovered || selected) && (
              <div
                style={{
                  fontSize: '10.5px',
                  marginTop: '3px',
                  color: 'rgba(255,255,255,0.88)',
                  maxWidth: '190px',
                  whiteSpace: 'normal',
                  lineHeight: '1.25',
                  animation: 'fadeIn 250ms ease-out',
                }}
              >
                {star.title}
              </div>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}

/** Garis satu era, muncul berurutan dari era tertua (seperti digambar). */
function EraLines({ era, delay }) {
  const matRef = useRef();
  const t0 = useRef(-1);
  const positions = useMemo(() => {
    const out = [];
    for (let i = 0; i < era.milestoneIds.length - 1; i++) {
      const a = milestoneDir(era.milestoneIds[i]).multiplyScalar(SKY_R);
      const b = milestoneDir(era.milestoneIds[i + 1]).multiplyScalar(SKY_R);
      // Garis berhenti sedikit sebelum bintang, supaya inti tetap bersih.
      const ab = b.clone().sub(a);
      const len = ab.length();
      ab.normalize();
      const pad = Math.min(0.55, len * 0.25);
      out.push(...a.clone().addScaledVector(ab, pad).toArray(), ...b.clone().addScaledVector(ab, -pad).toArray());
    }
    return new Float32Array(out);
  }, [era]);
  useFrame((state) => {
    if (!matRef.current) return;
    const t = state.clock.elapsedTime;
    if (t0.current < 0) t0.current = t;
    const u = Math.min(1, Math.max(0, (t - t0.current - delay) / 2.5));
    matRef.current.opacity = 0.34 * u * u * (3 - 2 * u) * (0.92 + Math.sin(t * 0.3) * 0.08);
  });
  if (positions.length === 0) return null;
  return (
    <lineSegments renderOrder={-7}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial
        ref={matRef}
        color={era.color}
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        fog={false}
        toneMapped={false}
      />
    </lineSegments>
  );
}

const _dir = new THREE.Vector3();
const _ndc = new THREE.Vector3();
const LABEL_LIFT = 7.2;

/** Nama era, tampil saat kamera memandang ke arah rasinya (dan tidak tertutup tajuk). */
function EraLabels({ visRef }) {
  const els = useRef([]);
  const dirs = useMemo(() => ERA_DEFS.map((e) => eraDir(e)), []);
  const fades = useRef(ERA_DEFS.map(() => 0));
  useFrame((state, dt) => {
    const cam = state.camera;
    cam.getWorldDirection(_dir);
    dirs.forEach((d, i) => {
      const el = els.current[i];
      if (!el) return;
      const look = Math.max(0, (_dir.dot(d) - 0.8) / 0.2);
      // Jangan bertumpuk dengan judul halaman di tepi atas layar.
      _ndc.copy(d).multiplyScalar(SKY_R).add(cam.position);
      _ndc.y += LABEL_LIFT;
      _ndc.project(cam);
      const top = 1 - THREE.MathUtils.smoothstep(_ndc.y, 0.6, 0.76);
      const open = visRef?.current.get(`era:${ERA_DEFS[i].id}`) ?? 1;
      fades.current[i] += (open - fades.current[i]) * Math.min(1, dt * 6);
      el.style.opacity = (look * top * fades.current[i] * 0.85).toFixed(3);
    });
  });
  return ERA_DEFS.map((era, i) => {
    const p = dirs[i].clone().multiplyScalar(SKY_R);
    return (
      <Html key={era.id} position={[p.x, p.y + LABEL_LIFT, p.z]} center occlude={false} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div
          ref={(el) => {
            els.current[i] = el;
          }}
          className="whitespace-nowrap text-center"
          style={{
            fontFamily: LABEL_FONT,
            fontStyle: 'italic',
            fontSize: '13px',
            color: era.color,
            opacity: 0,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            textShadow: '0 0 10px rgba(0,0,0,0.8)',
            transition: 'opacity 400ms ease-out',
          }}
        >
          {era.name}
        </div>
      </Html>
    );
  });
}

/**
 * Bintang mana yang tertutup tajuk pohon dari posisi kamera: sinar dari
 * kamera ke arah bintang diuji terhadap bola tajuk (tiap 0,15 detik).
 */
function useStarVisibility(stars, occluders) {
  const vis = useRef(new Map());
  const acc = useRef(0);
  const dirs = useMemo(() => {
    const m = new Map(stars.map((s) => [s.id, milestoneDir(s.id)]));
    // Arah label nama era (sedikit di atas pusat rasi).
    for (const e of ERA_DEFS) m.set(`era:${e.id}`, eraDir(e).multiplyScalar(SKY_R).add(new THREE.Vector3(0, LABEL_LIFT, 0)).normalize());
    return m;
  }, [stars]);
  useFrame((state, dt) => {
    acc.current -= dt;
    if (acc.current > 0) return;
    acc.current = 0.15;
    const o = state.camera.position;
    for (const [id, d] of dirs) {
      let hidden = false;
      if (occluders) {
        for (const oc of occluders) {
          const lx = oc.c.x - o.x;
          const ly = oc.c.y - o.y;
          const lz = oc.c.z - o.z;
          const tca = lx * d.x + ly * d.y + lz * d.z;
          if (tca < 0) continue;
          if (lx * lx + ly * ly + lz * lz - tca * tca < oc.r * oc.r) {
            hidden = true;
            break;
          }
        }
      }
      vis.current.set(id, hidden ? 0 : 1);
    }
  });
  return vis;
}

export default function SkyConstellations({ stars, occluders, hoveredId, selectedId, spotlightEra, hoveredEra, signatureEvent, onHover, onOut, onClick }) {
  const visRef = useStarVisibility(stars, occluders);
  return (
    <>
      {ERA_DEFS.map((era, i) => (
        <EraLines key={era.id} era={era} delay={1.5 + i * 0.4} />
      ))}
      <EraLabels visRef={visRef} />
      {stars.map((star) => (
        <MilestoneStar
          key={star.id}
          star={star}
          hovered={hoveredId === star.id}
          selected={selectedId === star.id}
          spotlit={spotlightEra === star.eraId}
          previewLit={hoveredEra === star.eraId && spotlightEra !== star.eraId}
          modalOpen={selectedId !== null}
          visRef={visRef}
          signatureEvent={signatureEvent}
          onHover={onHover}
          onOut={onOut}
          onClick={onClick}
        />
      ))}
    </>
  );
}
