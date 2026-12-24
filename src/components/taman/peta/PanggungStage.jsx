/**
 * Panggung Terbuka keadaan pulih (Peta). Geometri dari kit/stageKit;
 * di sini material, tekstur kanvas dan cahaya yang ikut jam.
 *
 * - Latar lukis: CanvasTexture yang digambar sekali. Isinya pemandangan
 *   panggung sederhana: langit senja berbintang, bulan sabit, bukit, dan
 *   siluet pohon besar dengan lentera kecil, seperti Pohon di tengah
 *   kota ini (cerita kota dipentaskan di depannya).
 * - Satu spotlight: lensa menyala, kerucut sinar aditif yang hanya
 *   terlihat saat gelap, genangan cahaya lonjong di papan panggung, dan
 *   satu pointLight hangat (pengganti pointLight versi lama).
 * - Lampu kaki, lentera dan jendela bundar menyala menurut `night`
 *   (0 siang, 1 malam), sedikit lebih terang saat disorot.
 *
 * Mesh yang materialnya berubah tiap frame diberi userData.noBatch supaya
 * StaticBatch tidak menggabung lalu mengeluarkannya lagi.
 */
import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { STAGE, stageDrumGeometry, stageGeometries } from "../kit/stageKit";
import PanggungAudience from "./PanggungAudience";
import { ModelBoundary, useBakedModel } from "./BakedModel";
import { bangunanLama } from './linimasa/bahanBangunan';

const TAU = Math.PI * 2;

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Lukisan latar panggung (sekali gambar). */
function drawBackdrop(canvas) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const rnd = rng(1207);

  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#1a2346");
  sky.addColorStop(0.42, "#38396a");
  sky.addColorStop(0.66, "#9c6466");
  sky.addColorStop(0.8, "#dd9f6f");
  sky.addColorStop(1, "#f0c88e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Bintang: titik kecil + beberapa kilau empat sudut.
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W;
    const y = Math.pow(rnd(), 1.4) * H * 0.55;
    const r = 0.5 + rnd() * 1.2;
    ctx.globalAlpha = 0.35 + rnd() * 0.6;
    ctx.fillStyle = "#fff4d6";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = "#fff2cf";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 7; i++) {
    const x = 30 + rnd() * (W - 60);
    const y = 14 + rnd() * H * 0.32;
    const s = 4 + rnd() * 4;
    ctx.beginPath();
    ctx.moveTo(x - s, y);
    ctx.lineTo(x + s, y);
    ctx.moveTo(x, y - s);
    ctx.lineTo(x, y + s);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Bulan sabit (lingkaran terang ditimpa lingkaran warna langit).
  const mx = W * 0.8;
  const my = H * 0.2;
  const mr = H * 0.075;
  ctx.shadowColor = "rgba(255,240,200,0.6)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#f5ead0";
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#232c55";
  ctx.beginPath();
  ctx.arc(mx + mr * 0.42, my - mr * 0.18, mr * 0.9, 0, TAU);
  ctx.fill();

  // Bukit jauh dan dekat.
  const hills = (base, amp, freq, phase, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) {
      const t = x / W;
      ctx.lineTo(
        x,
        base -
          amp *
            (0.6 * Math.sin(t * freq + phase) +
              0.4 * Math.sin(t * freq * 2.3 + phase * 1.7)),
      );
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  };
  hills(H * 0.7, H * 0.06, 7, 0.8, "#5b4f78");
  hills(H * 0.78, H * 0.05, 5, 2.1, "#3b3d5e");
  hills(H * 0.86, H * 0.035, 4, 4.0, "#252a40");

  // Pohon besar di bukit dekat: batang bercabang + tajuk payung.
  const tx = W * 0.36;
  const ty = H * 0.84;
  ctx.fillStyle = "#1b1f2c";
  ctx.beginPath();
  ctx.moveTo(tx - 16, ty);
  ctx.bezierCurveTo(tx - 10, ty - 40, tx - 9, ty - 80, tx - 4, ty - 110);
  ctx.lineTo(tx + 6, ty - 110);
  ctx.bezierCurveTo(tx + 9, ty - 80, tx + 11, ty - 40, tx + 18, ty);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#1b1f2c";
  ctx.lineCap = "round";
  const branch = (x0, y0, x1, y1, w) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 10, x1, y1);
    ctx.stroke();
  };
  branch(tx, ty - 95, tx - 70, ty - 140, 7);
  branch(tx, ty - 100, tx + 75, ty - 145, 7);
  branch(tx, ty - 108, tx - 20, ty - 160, 6);
  branch(tx, ty - 108, tx + 30, ty - 165, 5);
  const blobs = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI;
    blobs.push([
      tx + Math.cos(a) * (95 + rnd() * 20),
      ty - 150 - Math.sin(a) * (38 + rnd() * 14),
      20 + rnd() * 16,
    ]);
  }
  for (let i = 0; i < 14; i++)
    blobs.push([
      tx + (rnd() - 0.5) * 150,
      ty - 160 - rnd() * 30,
      22 + rnd() * 14,
    ]);
  ctx.fillStyle = "#20302e";
  for (const [x, y, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  // Sisi atas tajuk tersapu cahaya bulan.
  ctx.fillStyle = "rgba(120,150,150,0.22)";
  for (const [x, y, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x - r * 0.15, y - r * 0.3, r * 0.65, 0, TAU);
    ctx.fill();
  }
  // Lentera kecil tergantung di tajuk.
  ctx.shadowColor = "rgba(255,190,100,0.9)";
  ctx.shadowBlur = 8;
  for (let i = 0; i < 11; i++) {
    const x = tx + (rnd() - 0.5) * 190;
    const y = ty - 128 - rnd() * 40;
    ctx.strokeStyle = "rgba(30,30,40,0.8)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x, y - 2);
    ctx.stroke();
    ctx.fillStyle = i % 3 ? "#ffc56e" : "#ff9d5c";
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 2.6, 3.4, 0, 0, TAU);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Sapuan kuas tipis supaya terasa dilukis, lalu vignet panggung.
  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 160; i++) {
    ctx.strokeStyle = rnd() > 0.5 ? "#ffffff" : "#000000";
    ctx.lineWidth = 1 + rnd() * 3;
    const x = rnd() * W;
    const y = rnd() * H;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 10 + rnd() * 30, y + (rnd() - 0.5) * 6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const vig = ctx.createRadialGradient(
    W / 2,
    H * 0.55,
    H * 0.25,
    W / 2,
    H * 0.55,
    W * 0.62,
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(10,6,12,0.55)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

function useCanvasTexture(w, h, draw, srgb = true) {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas);
    const t = new THREE.CanvasTexture(canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [w, h, draw, srgb]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function drawPool(canvas) {
  const ctx = canvas.getContext("2d");
  const S = canvas.width;
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.45, "rgba(255,255,255,0.7)");
  g.addColorStop(0.8, "rgba(255,255,255,0.18)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
}

const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Berkas sinar lembut: kerucut aditif yang memudar ke tepi siluetnya
 * (|n·v|, seperti fresnel terbalik) dan ke ujung panggung (warna
 * verteks). Kerucut polos dengan opasitas rata terlihat seperti baji padat.
 */
function makeBeamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#ffdcae') },
      uOpacity: { value: 0 },
    },
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying float vFade;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vFade = color.r;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = -mv.xyz;
        vN = normalMatrix * normal;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vFade;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float f = abs(dot(normalize(vN), normalize(vV)));
        float a = pow(f, 2.4) * vFade * uOpacity;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }
    `,
  });
}
const POOL_YAW = Math.atan2(
  STAGE.spotTarget[0] - STAGE.spotPivot[0],
  STAGE.spotTarget[2] - STAGE.spotPivot[2],
);

// Badan dan kayu versi Blender (scripts/blender/panggung.py): dimodel
// ulang dengan tata letak STAGE yang sama (batu tempel bertepi tumpul,
// genteng satu per satu, tympanum papan, tirai beludru berlipat dalam,
// bangku papan, menara spotlight), dipanggang ke satu atlas. Dimuat lewat Suspense, jadi noBatch supaya
// pergantian cadangan -> GLB tidak meninggalkan salinan di StaticBatch.
const BODY_DATA = { noBatch: true };
function BakedStageBody() {
  const { geo, map } = useBakedModel("panggung");
  return (
    <>
      <mesh geometry={geo.Body} userData={BODY_DATA}>
        <meshStandardMaterial ref={bangunanLama} map={map} roughness={0.86} />
      </mesh>
      <mesh geometry={geo.Wood} userData={BODY_DATA}>
        <meshStandardMaterial ref={bangunanLama} map={map} roughness={0.46} metalness={0.02} />
      </mesh>
    </>
  );
}

export default function PanggungStage({
  night = 0,
  hovered = false,
  festival = false,
  isMobile = false,
}) {
  const geo = stageGeometries();
  const drum = festival ? stageDrumGeometry() : null;
  const backdrop = useCanvasTexture(512, 272, drawBackdrop);
  const pool = useCanvasTexture(128, 128, drawPool, false);

  const beamMat = useMemo(() => makeBeamMaterial(), []);
  useEffect(() => () => beamMat.dispose(), [beamMat]);
  const glowRef = useRef();
  const beamRef = useRef();
  const poolRef = useRef();
  const lightRef = useRef();
  const backRef = useRef();

  useFrame((state, delta) => {
    const k = Math.min(1, delta * 3);
    const t = state.clock.elapsedTime;
    const hv = hovered ? 1 : 0;
    // Lampu pijar: getar halus, tidak berkedip.
    const flick =
      1 + Math.sin(t * 7.3) * 0.015 + Math.sin(t * 12.7 + 1.3) * 0.01;
    if (glowRef.current) {
      glowRef.current.emissiveIntensity = lerp(
        glowRef.current.emissiveIntensity,
        (0.22 + night * 1.5 + hv * 0.2) * flick,
        k,
      );
    }
    if (beamRef.current) {
      const u = beamMat.uniforms.uOpacity;
      u.value = lerp(u.value, night * night * 0.24 + hv * 0.02, k);
      // Siang: sinar tak terlihat, jadi tidak digambar sama sekali.
      beamRef.current.visible = u.value > 0.004;
    }
    if (poolRef.current) {
      poolRef.current.opacity = lerp(
        poolRef.current.opacity,
        (0.1 + night * 0.5 + hv * 0.08) * flick,
        k,
      );
    }
    if (lightRef.current) {
      lightRef.current.intensity = lerp(
        lightRef.current.intensity,
        0.35 + night * 1.3,
        k,
      );
    }
    if (backRef.current) {
      backRef.current.emissiveIntensity = lerp(
        backRef.current.emissiveIntensity,
        0.05 + night * 0.24,
        k,
      );
    }
  });

  // Badan + kayu kit berwarna verteks: cadangan kalau model Blender gagal.
  const kitBody = (
    <>
      <mesh geometry={geo.body} userData={BODY_DATA}>
        <meshStandardMaterial vertexColors roughness={0.86} />
      </mesh>
      <mesh geometry={geo.wood} userData={BODY_DATA}>
        <meshStandardMaterial vertexColors roughness={0.46} metalness={0.02} />
      </mesh>
    </>
  );

  const B = STAGE.backdrop;
  return (
    <group>
      <ModelBoundary name="Panggung" fallback={kitBody}>
        <Suspense fallback={kitBody}>
          <BakedStageBody />
        </Suspense>
      </ModelBoundary>
      {drum && (
        <mesh geometry={drum}>
          <meshStandardMaterial vertexColors roughness={0.5} />
        </mesh>
      )}
      <mesh geometry={geo.glow} userData={{ noBatch: true }}>
        <meshStandardMaterial
          ref={glowRef}
          color="#ffe8bc"
          emissive="#ffbd68"
          emissiveIntensity={0.22 + night * 1.5}
          roughness={0.6}
          toneMapped={false}
        />
      </mesh>
      <mesh
        position={[B.x, B.y, B.z]}
        rotation={[0, Math.PI, 0]}
        userData={{ noBatch: true }}
      >
        <planeGeometry args={[B.w, B.h]} />
        <meshStandardMaterial
          ref={backRef}
          map={backdrop}
          emissiveMap={backdrop}
          emissive="#ffffff"
          emissiveIntensity={0.05 + night * 0.24}
          roughness={0.92}
        />
      </mesh>
      {/* Genangan cahaya spotlight di papan panggung: lonjong searah
          sinar (datang miring dari menara di sudut penonton). */}
      <group
        position={[
          STAGE.spotTarget[0],
          STAGE.deckY + 0.004,
          STAGE.spotTarget[2],
        ]}
        rotation={[0, POOL_YAW, 0]}
      >
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={2}
          userData={{ noBatch: true, walkIgnore: true }}
        >
          <planeGeometry args={[0.68, 1.1]} />
          <meshBasicMaterial
            ref={poolRef}
            map={pool}
            color="#ffd9a0"
            transparent
            opacity={0.1 + night * 0.5}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
      <mesh
        ref={beamRef}
        geometry={geo.beam}
        material={beamMat}
        renderOrder={3}
        visible={night > 0.07}
        userData={{ noBatch: true, walkIgnore: true }}
      />
      <pointLight
        ref={lightRef}
        position={[0, 1.3, 0.92]}
        color="#ffd8a0"
        intensity={0.35 + night * 1.3}
        distance={3.4}
        decay={2}
        userData={{ lampuAsli: true }}
      />
      {/* Penonton festival: warga duduk di bangku, berdiri di belakang,
          anak-anak di lantai depan. Panggung tetap kosong. */}
      {festival && <PanggungAudience night={night} isMobile={isMobile} />}
    </group>
  );
}
