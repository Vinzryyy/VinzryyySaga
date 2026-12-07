/**
 * Warga Lorong Pohon (r1): pendongeng di samping bangku yang masih
 * menunggu, dan anak kecil di dekat ayunan. Kalimat di kalimatLorong.js.
 */
import { useCallback, useRef } from 'react';
import WargaBicara from '../kit/WargaBicara';
import { wibTodayIso } from '../r4/utils';
import { ANAK, PENDONGENG, groundY } from './layout';
import { anakLines, pendongengLines, readEraTurn, saveEraTurn } from './kalimatLorong';

const PENDONGENG_SPEC = {
  body: 'elder',
  outfit: 'robe',
  top: '#8a5a6a',
  obi: '#d9b46a',
  collar: '#efe6d2',
  gear: ['book', 'glasses'],
  book: '#3f5a7a',
  skin: '#d8b89a',
  hair: '#e8e4dc',
  hairStyle: 'bun',
  feet: 'geta',
  socks: '#f5f1e8',
};
const ANAK_SPEC = {
  body: 'short',
  outfit: 'dress',
  top: '#e7a86a',
  longSleeve: false,
  collar: null,
  skin: '#e8c8a8',
  hair: '#4a3a2a',
  hairStyle: 'twin',
  hairPin: '#e0566a',
  socks: '#ffffff',
  shoes: '#c0503a',
};

export default function WargaLorong() {
  const turn = useRef(null);
  const pendongeng = useCallback(() => {
    if (turn.current === null) turn.current = readEraTurn();
    return pendongengLines(turn.current);
  }, []);
  const nextEra = useCallback(() => {
    turn.current = (turn.current ?? readEraTurn()) + 1;
    saveEraTurn(turn.current);
  }, []);
  const anak = useCallback(() => anakLines(wibTodayIso()), []);
  return (
    <>
      <WargaBicara
        name="Pendongeng"
        spec={PENDONGENG_SPEC}
        at={[PENDONGENG.x, PENDONGENG.z]}
        face={[0, -14.6]}
        base={groundY(PENDONGENG.x, PENDONGENG.z)}
        height={1.55}
        idle="read"
        bubble={0}
        lines={pendongeng}
        onDone={nextEra}
      />
      <WargaBicara
        name="Anak kecil"
        spec={ANAK_SPEC}
        at={[ANAK.x, ANAK.z]}
        face={[0, -17.6]}
        base={groundY(ANAK.x, ANAK.z)}
        height={1.12}
        idle="behind"
        bubble={0}
        lines={anak}
      />
    </>
  );
}
