import { useState } from 'react';
import { COINS_CLASSIC, accuseCoin, coinsAll, coinsCanWeigh, weighCoins, type Tilt } from '@ology/core';
import { sfx } from './sound.js';

/**
 * The nine coins, staged. Tap a coin to move it: tray, left pan, right pan. Weigh twice
 * at most, then name the fake. The scale and the verdict come from the core.
 */

const p = COINS_CLASSIC;
type Pan = 'L' | 'R' | null;
interface Past { left: number[]; right: number[]; tilt: Tilt }

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function CoinsScene({ onResult, onAgain, onDone }: Props) {
  const [pans, setPans] = useState<Pan[]>(() => coinsAll(p).map(() => null));
  const [candidates, setCandidates] = useState<readonly number[]>(() => coinsAll(p));
  const [past, setPast] = useState<Past[]>([]);
  const [tilt, setTilt] = useState<Tilt | null>(null);
  const [naming, setNaming] = useState(false);
  const [verdict, setVerdict] = useState<{ won: boolean; fake: number; named: number } | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const left = pans.flatMap((v, i) => (v === 'L' ? [i] : []));
  const right = pans.flatMap((v, i) => (v === 'R' ? [i] : []));
  const weighsLeft = p.weighings - past.length;
  const done = verdict !== null;

  const tap = (i: number) => {
    if (done) return;
    if (naming) {
      const v = accuseCoin(Math.random, candidates, i);
      setVerdict({ ...v, named: i });
      onResult(v.won);
      if (v.won) { sfx.win(); setCap({ text: 'the fake. cracked it!', good: true }); }
      else { sfx.lose(); setCap({ text: `no. it was coin ${v.fake + 1}` }); }
      return;
    }
    sfx.tap();
    setTilt(null);
    setPans((prev) => prev.map((v, k) => (k !== i ? v : v === null ? 'L' : v === 'L' ? 'R' : null)));
  };

  const weigh = () => {
    if (done || weighsLeft === 0 || !coinsCanWeigh(left, right)) return;
    const w = weighCoins(Math.random, candidates, left, right);
    sfx.step();
    setCandidates(w.candidates);
    setTilt(w.tilt);
    setPast((prev) => [...prev, { left, right, tilt: w.tilt }]);
  };

  const coin = (i: number, mini = false) => (
    <span key={i} className={`coin${mini ? ' mini' : ''}${verdict?.fake === i ? ' fake' : ''}`}>{i + 1}</span>
  );
  const mark = (t: Tilt, side: 'L' | 'R') => (t === 'level' ? '=' : (t === 'left-up') === (side === 'L') ? '▲' : '▼');

  return (
    <>
      <div className="scene skin-vault">
        <div className="log" aria-label="Weighings so far">
          {past.map((w, k) => (
            <p key={k}><b>{w.left.map((c) => c + 1).join(' ')}</b> <i>{mark(w.tilt, 'L')}</i> <span>⚖</span> <i>{mark(w.tilt, 'R')}</i> <b>{w.right.map((c) => c + 1).join(' ')}</b></p>
          ))}
        </div>
        <div className={`scale ${tilt ?? 'rest'}`} role="img"
          aria-label={`The balance. Left pan: ${left.map((c) => c + 1).join(', ') || 'empty'}. Right pan: ${right.map((c) => c + 1).join(', ') || 'empty'}.${tilt ? ` ${tilt === 'level' ? 'Level' : tilt === 'left-up' ? 'The left pan rose' : 'The right pan rose'}.` : ''}`}>
          <div className="beam">
            <div className="pan l">{left.map((c) => coin(c, true))}</div>
            <div className="pan r">{right.map((c) => coin(c, true))}</div>
          </div>
          <div className="post" />
        </div>
        <div className={`tray${naming ? ' naming' : ''}`}>
          {coinsAll(p).map((i) => (
            <button key={i} className={`slot${pans[i] ? ` on${pans[i]}` : ''}${verdict?.named === i ? ' named' : ''}`} onClick={() => tap(i)} disabled={done}
              aria-label={`Coin ${i + 1}${pans[i] ? `, on the ${pans[i] === 'L' ? 'left' : 'right'} pan` : ''}${naming ? '. Tap to name it as the fake' : '. Tap to move it'}`}>
              {coin(i)}
              {pans[i] && <em>{pans[i] === 'L' ? '◀' : '▶'}</em>}
            </button>
          ))}
        </div>
        <div className={`cap${cap || naming ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">
          {cap?.text ?? (naming ? 'tap the fake' : '')}
        </div>
      </div>
      <div className="deck">
        {done ? (
          verdict.won
            ? <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
            : <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}><span className="ico" aria-hidden="true">↺</span>again</button>
        ) : (
          <>
            <button className="act hold" onClick={weigh} disabled={naming || weighsLeft === 0 || !coinsCanWeigh(left, right)}>
              <span className="ico" aria-hidden="true">⚖</span>weigh ({weighsLeft} left)
            </button>
            <button className="act step" onClick={() => { sfx.tap(); setNaming(!naming); }} aria-pressed={naming}>
              <span className="ico" aria-hidden="true">☝</span>{naming ? 'not yet' : 'name the fake'}
            </button>
          </>
        )}
      </div>
    </>
  );
}
