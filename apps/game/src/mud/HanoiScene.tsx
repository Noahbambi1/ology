import { useState } from 'react';
import { HANOI_CLASSIC, hanoiCanMove, hanoiMove, hanoiSolved, hanoiStart, type HanoiState } from '@ology/core';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn, useUndo } from './tools.js';

/** The tower, staged. Tap a peg to lift its top disc, tap another to set it down. */

const p = HANOI_CLASSIC;
const HUES = ['#ffd23f', '#ff9f43', '#ff5d73', '#9b6bd0', '#3d8fd4'];

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function HanoiScene({ onResult, onAgain, onDone }: Props) {
  const [state, setState] = useState<HanoiState>(() => hanoiStart(p));
  const [held, setHeld] = useState<number | null>(null);
  const [used, setUsed] = useState(0);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);
  const [nope, setNope] = useState<number | null>(null);

  const undo = useUndo<{ state: HanoiState; used: number }>();
  const back = () => {
    if (done === 'cracked') return;
    const prev = undo.pop();
    if (!prev) return;
    sfx.tap(); setState(prev.state); setUsed(prev.used); setHeld(null); setDone(null); setCap(null);
  };

  const tap = (peg: number) => {
    if (done) return;
    if (held === null) {
      if (state[peg].length === 0) return;
      sfx.tap();
      return setHeld(peg);
    }
    if (held === peg) { sfx.tap(); return setHeld(null); }
    if (!hanoiCanMove(state, held, peg)) {
      sfx.stay();
      setNope(peg);
      setTimeout(() => setNope(null), 350);
      return;
    }
    const next = hanoiMove(state, held, peg);
    const n = used + 1;
    undo.push({ state, used });
    sfx.pop();
    setState(next);
    setHeld(null);
    setUsed(n);
    if (hanoiSolved(p, next)) {
      sfx.win(); setCap({ text: 'the tower stands. cracked it!', good: true }); onResult(true); setDone('cracked');
    } else if (n >= p.moves) {
      sfx.lose(); setCap({ text: 'the sun has set' }); onResult(false); setDone('lost');
    }
  };

  return (
    <>
      <div className="scene skin-temple">
        <div className="dusk" />
        <div className="sunball" style={{ ['--set' as string]: used / p.moves }} />
        <div className="ground" style={{ height: '20%' }} />
        <div className="ticks" role="img" aria-label={`${p.moves - used} of ${p.moves} moves left`}>
          {Array.from({ length: p.moves }, (_, i) => <i key={i} className={i < p.moves - used ? 'on' : ''} />)}
        </div>
        <div className="pegs">
          {state.map((peg, i) => (
            <button key={i} className={`peg${held === i ? ' held' : ''}${nope === i ? ' nope' : ''}${i === 2 ? ' goal' : ''}`} onClick={() => tap(i)} disabled={done !== null}
              aria-label={`Peg ${i + 1}${i === 2 ? ', the goal' : ''}: ${peg.length === 0 ? 'empty' : `discs ${peg.join(', ')} from the bottom`}${held === i ? '. Holding its top disc' : ''}`}>
              <span className="rod" />
              <span className="stack">
                {peg.map((d, k) => (
                  <span key={d} className={`disc${held === i && k === peg.length - 1 ? ' up' : ''}`} style={{ width: `${30 + d * 17}%`, background: HUES[d - 1] }} />
                ))}
              </span>
              <span className="base" />
            </button>
          ))}
        </div>
        <div className={`cap${cap ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap?.text}</div>
      </div>
      <div className="deck">
        {done ? (
          <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={undo.can ? back : undefined} />
        ) : (
          <>
          <UndoBtn onClick={back} disabled={!undo.can} />
          <p className="tip">{held === null ? 'tap a peg to lift its top disc' : 'tap a peg to set it down'}</p>
          </>
        )}
      </div>
    </>
  );
}
