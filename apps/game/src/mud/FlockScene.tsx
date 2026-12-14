import { useEffect, useRef, useState } from 'react';
import { FLOCK_SIZE, flockCanCross, flockCross, flockEaten, flockSolved, type FlockState } from '@ology/core';
import { Cloud, Rowboat, Sheep, Wolf } from './art.js';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn, useUndo } from './tools.js';

/** Wolves and sheep, staged. Tap one or two on the raft's bank to board them, then cross. */

const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 70) : n);

/** Six animals: 0-2 are sheep, 3-5 wolves. Each is on bank 0 or 1. */
const isSheep = (i: number) => i < FLOCK_SIZE;
const count = (side: readonly (0 | 1)[]): FlockState['sheep'] => side.filter((v, i) => isSheep(i) && v === 0).length;

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function FlockScene({ onResult, onAgain, onDone }: Props) {
  const [side, setSide] = useState<(0 | 1)[]>(() => Array(FLOCK_SIZE * 2).fill(0));
  const [raft, setRaft] = useState<0 | 1>(0);
  const [aboard, setAboard] = useState<number[]>([]);
  const [rowing, setRowing] = useState(false);
  const [eaten, setEaten] = useState<0 | 1 | null>(null);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => pending.current.forEach(clearTimeout), []);

  const busy = rowing || done !== null;
  const undo = useUndo<{ side: (0 | 1)[]; raft: 0 | 1 }>();
  const back = () => {
    if (rowing || done === 'cracked') return;
    const prev = undo.pop();
    if (!prev) return;
    sfx.tap(); setSide(prev.side); setRaft(prev.raft); setAboard([]); setEaten(null); setDone(null); setCap(null);
  };
  const state: FlockState = { sheep: count(side), wolves: side.filter((v, i) => !isSheep(i) && v === 0).length, raft };
  const load = [aboard.filter(isSheep).length, aboard.filter((i) => !isSheep(i)).length] as const;

  const board = (i: number) => {
    if (busy || side[i] !== raft) return;
    sfx.tap();
    setAboard((prev) => (prev.includes(i) ? prev.filter((k) => k !== i) : prev.length < 2 ? [...prev, i] : prev));
  };

  const cross = () => {
    if (busy || !flockCanCross(state, load[0], load[1])) return;
    const next = flockCross(state, load[0], load[1]);
    undo.push({ side, raft });
    sfx.step();
    setRowing(true);
    setRaft(next.raft);
    pending.current.push(setTimeout(() => {
      setSide((prev) => prev.map((v, i) => (aboard.includes(i) ? next.raft : v)));
      setAboard([]);
      setRowing(false);
      const bank = flockEaten(next);
      if (bank !== null) {
        sfx.lose(); setEaten(bank); setCap({ text: 'the wolves ate the sheep' }); onResult(false); return setDone('lost');
      }
      if (flockSolved(next)) {
        sfx.win(); setCap({ text: 'everyone across. cracked it!', good: true }); onResult(true); setDone('cracked');
      }
    }, ms(900)));
  };

  const animal = (i: number, where: string) => (
    <button key={i} className={`thing${eaten !== null && isSheep(i) && side[i] === eaten ? ' gone' : ''}`} onClick={() => board(i)} disabled={busy || side[i] !== raft}
      aria-label={`A ${isSheep(i) ? 'sheep' : 'wolf'}, ${where}`}>
      {isSheep(i) ? <Sheep /> : <Wolf />}
    </button>
  );

  const bank = (b: 0 | 1) => (
    <div className={`bank b${b}`}>
      <div className="herd">{side.map((v, i) => v === b && !aboard.includes(i) && animal(i, `on the ${b === 0 ? 'near' : 'far'} bank`))}</div>
    </div>
  );

  return (
    <>
      <div className="scene skin-river skin-flock">
        <div className="sky" />
        <Cloud width={90} style={{ left: '8%', top: '12%' }} />
        <Cloud width={70} style={{ right: '10%', top: '20%' }} />
        <div className="water" />
        <div className="shore">
          {bank(0)}
          <div className="channel">
            <div className={`boat at${raft}`}>
              <div className="crew">{aboard.map((i) => animal(i, 'on the raft'))}</div>
              <Rowboat />
            </div>
          </div>
          {bank(1)}
        </div>
        <div className={`cap${cap ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap?.text}</div>
      </div>
      <div className="deck">
        {done ? (
          <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={undo.can ? back : undefined} />
        ) : (
          <>
          <UndoBtn onClick={back} disabled={busy || !undo.can} />
          <button className="act big" onClick={cross} disabled={busy || aboard.length === 0}>
            <span className="ico" aria-hidden="true">{raft === 0 ? '→' : '←'}</span>
            {aboard.length === 0 ? 'tap who gets on the raft' : 'cross'}
          </button>
          </>
        )}
      </div>
    </>
  );
}
