/**
 * Lapisan klik di dinding Aula (r6), di atas model Blender:
 *  - 35 kertas tempel: klik kertas kosong untuk menulis kebaikanmu;
 *    tulisan yang sudah ada tampil di kertasnya (hanya di perangkat ini).
 *  - 8 sertifikat donasi: klik untuk melihat kartu + buktinya.
 * Tata letak sama dengan StickyNoteGrid / CertificateWallSide di
 * TamanAula.jsx (dan aula_isi.py).
 */
import { useEffect, useState } from 'react';
import { Text } from '@react-three/drei';
import { NOTE_CELLS } from './aulaKebaikan';

const WALL_Z = -5 + 0.06 + 0.015;
const COLS = 7;
const ROWS = 5;
const SIZE = 0.42;
const GAP = 0.55;
const BASE_Y = 3.0;

export function noteCell(i) {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  const x = c * GAP - ((COLS - 1) * GAP) / 2;
  const y = BASE_Y - (r * GAP - ((ROWS - 1) * GAP) / 2);
  const seed = (r * 7 + c * 3) % 10;
  return { x, y, tilt: ((seed - 5) / 5) * 0.07 };
}

const CERT_SLOTS = [
  [4.0, -2.2],
  [4.0, 0.4],
  [2.4, -2.2],
  [2.4, 0.4],
];

function usePointer(on) {
  useEffect(() => {
    if (!on) return undefined;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [on]);
}

function Kertas({ i, note, onPick }) {
  const [hover, setHover] = useState(false);
  usePointer(hover);
  const { x, y, tilt } = noteCell(i);
  return (
    <group position={[x, y, WALL_Z]} rotation={[0, 0, tilt]}>
      <mesh
        position={[0, 0, 0.006]}
        onClick={(e) => {
          e.stopPropagation();
          onPick(i);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
        }}
        onPointerOut={() => setHover(false)}
        userData={{ noShadow: true }}
      >
        <planeGeometry args={[SIZE, SIZE]} />
        <meshBasicMaterial color="#fffaf0" transparent opacity={hover ? 0.32 : 0} depthWrite={false} toneMapped={false} />
      </mesh>
      {note && (
        <Text
          position={[0, 0.01, 0.014]}
          fontSize={0.031}
          lineHeight={1.15}
          maxWidth={SIZE - 0.07}
          textAlign="center"
          anchorX="center"
          anchorY="middle"
          overflowWrap="break-word"
          color="#3a2a2e"
        >
          {note.text}
        </Text>
      )}
    </group>
  );
}

function Sertifikat({ side, slot, entry, onPick }) {
  const [hover, setHover] = useState(false);
  usePointer(hover);
  const [y, z] = CERT_SLOTS[slot];
  const x = side === 'left' ? -5.9 + 0.012 : 5.9 - 0.012;
  return (
    <mesh
      position={[x, y, z]}
      rotation={[0, side === 'left' ? Math.PI / 2 : -Math.PI / 2, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onPick(entry);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
      userData={{ noShadow: true }}
    >
      <planeGeometry args={[1.3, 0.95]} />
      <meshBasicMaterial color="#fff4dc" transparent opacity={hover ? 0.22 : 0} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

export default function DindingInteraktif({ notes, entries, onNote, onCert }) {
  return (
    <>
      {Array.from({ length: NOTE_CELLS }, (_, i) => (
        <Kertas key={i} i={i} note={notes[i]} onPick={onNote} />
      ))}
      {entries.slice(0, 8).map((e, k) => (
        <Sertifikat key={e.id} side={k < 4 ? 'left' : 'right'} slot={k % 4} entry={e} onPick={onCert} />
      ))}
    </>
  );
}
