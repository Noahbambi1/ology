import { useState } from 'react';
import { TORCH_CLASSIC, torchAcross, torchCanCross, torchCross, torchStart, type TorchState } from '@ology/core';
import { Fox, Hare, Lamp, Snail, Tortoise } from './art.js';
import { sfx } from './sound.js';

/** The night bridge, staged. Tap one or two on the lamp's side, then cross. */

const p = TORCH_CLASSIC;
const WHO = [
  { name: 'hare', Art: Hare }, { name: 'fox', Art: Fox }, { name: 'tortoise', Art: Tortoise }, { name: 'snail', Art: Snail },
];

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function TorchScene({ onResult, onAgain, onDone }: Props) {
  const [state, setState] = useState<TorchState>(() => torchStart(p));
  const [picked, setPicked] = useState<number[]>([]);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const pick = (i: number) => {
    if (done || state.side[i] !== state.lamp) return;
    sfx.tap();
    setPicked((prev) => (prev.includes(i) ? prev.filter((k) => k !== i) : prev.length < 2 ? [...prev, i] : [prev[1], i]));
  };

  const cross = () => {
    if (done || !torchCanCross(state, picked)) return;
    const next = torchCross(p, state, picked);
    sfx.step();
    setState(next);
    setPicked([]);
    if (next.spent > p.limit) {
      sfx.lose(); setCap({ text: 'the lamp went out' }); onResult(false); setDone('lost');
    } else if (torchAcross(next)) {
      sfx.win(); setCap({ text: 'all across. cracked it!', good: true }); onResult(true); setDone('cracked');
    }
  };

  const left = Math.max(0, p.limit - state.spent);

  const cliff = (side: 0 | 1) => (
    <div className={`bank b${side}`}>
      {state.lamp === side && <span className="lamp"><Lamp /></span>}
      {WHO.map(({ name, Art }, i) => state.side[i] === side && (
        <button key={name} className={`thing${picked.includes(i) ? ' picked' : ''}`} onClick={() => pick(i)} disabled={done !== null || state.lamp !== side}
          aria-pressed={picked.includes(i)}
          aria-label={`The ${name}, ${p.times[i]} minute${p.times[i] === 1 ? '' : 's'} to cross, on the ${side === 0 ? 'near' : 'far'} side${picked.includes(i) ? ', chosen' : ''}`}>
          <Art /><b>{p.times[i]}</b>
        </button>
      ))}
    </div>
  );

  return (
    <>
      <div className="scene skin-night">
        <div className="stars" />
        <div className="burn" role="img" aria-label={`${left} of ${p.limit} minutes of lamp left`}>
          <span style={{ width: `${(left / p.limit) * 100}%` }} /><b>{left}</b>
        </div>
        <div className="shore">
          {cliff(0)}
          <div className="channel"><div className="rope" /></div>
          {cliff(1)}
        </div>
        <div className={`cap${cap ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap?.text}</div>
      </div>
      <div className="deck">
        {done === 'cracked' ? (
          <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
        ) : done === 'lost' ? (
          <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}><span className="ico" aria-hidden="true">↺</span>again</button>
        ) : (
          <button className="act big" onClick={cross} disabled={picked.length === 0}>
            <span className="ico" aria-hidden="true">{state.lamp === 0 ? '→' : '←'}</span>
            {picked.length === 0 ? 'choose who crosses' : `cross (${Math.max(...picked.map((i) => p.times[i]))} min)`}
          </button>
        )}
      </div>
    </>
  );
}
