import { useEffect, useRef, useState } from 'react';
import {
  GLASSES_START, GLASSES_TARGET, glassTurn, glassesRunning, glassesSolved, glassesWait, type GlassesState,
} from '@ology/core';
import { Hourglass } from './art.js';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn, useUndo } from './tools.js';

/**
 * The two hourglasses, staged. Tap a glass to turn it over, wait for sand to run out,
 * and ring the bell at nine minutes. There is no clock; the sand is the only thing shown.
 */

const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 70) : n);

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function GlassesScene({ onResult, onAgain, onDone }: Props) {
  const [state, setState] = useState<GlassesState>(GLASSES_START);
  /** How many times each glass has been turned: only so the turn can be animated. */
  const [turns, setTurns] = useState<number[]>([0, 0]);
  const [waiting, setWaiting] = useState(false);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => pending.current.forEach(clearTimeout), []);
  const busy = waiting || done !== null;
  const undo = useUndo<GlassesState>();
  const back = () => {
    if (waiting || done === 'cracked') return;
    const prev = undo.pop();
    if (!prev) return;
    sfx.tap(); setState(prev); setDone(null); setCap(null);
  };

  const turn = (i: number) => {
    if (busy) return;
    undo.push(state);
    sfx.pop();
    setState((prev) => glassTurn(prev, i));
    setTurns((prev) => prev.map((n, k) => (k === i ? n + 1 : n)));
  };

  const wait = () => {
    if (busy || !glassesRunning(state)) return;
    undo.push(state);
    sfx.night();
    setWaiting(true);
    pending.current.push(setTimeout(() => { setState((prev) => glassesWait(prev)); setWaiting(false); sfx.stay(); }, ms(1300)));
  };

  const ring = () => {
    if (busy) return;
    const won = glassesSolved(state);
    onResult(won);
    if (won) { sfx.win(); setCap({ text: `${GLASSES_TARGET} minutes exactly. cracked it!`, good: true }); setDone('cracked'); }
    else { sfx.lose(); setCap({ text: state.elapsed === 0 ? 'you rang before any sand fell' : `that was ${state.elapsed} minutes` }); setDone('lost'); }
  };

  return (
    <>
      <div className={`scene skin-kitchen${waiting ? ' waiting' : ''}`}>
        <div className="tiles" />
        <div className="counter" />
        <div className="glasses">
          {state.glasses.map((g, i) => (
            <button key={i} className={`glass g${g.size}`} onClick={() => turn(i)} disabled={busy}
              aria-label={`The ${g.size}-minute hourglass: ${g.top === 0 ? 'all the sand is at the bottom' : g.top === g.size ? 'full, and running' : 'running, part way'}. Tap to turn it over`}>
              <span key={turns[i]} className={turns[i] > 0 ? 'spin' : ''}>
                <Hourglass top={g.top / g.size} bottom={(g.size - g.top) / g.size} label={String(g.size)} running={g.top > 0} />
              </span>
              <b>{g.size} min</b>
            </button>
          ))}
        </div>
        <div className={`cap${cap || waiting ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap?.text ?? (waiting ? 'time passes…' : '')}</div>
      </div>
      <div className="deck">
        {done ? (
          <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={undo.can ? back : undefined} />
        ) : (
          <>
            <UndoBtn onClick={back} disabled={busy || !undo.can} />
            <button className="act hold" onClick={wait} disabled={busy || !glassesRunning(state)}>
              <span className="ico" aria-hidden="true">⏳</span>wait for a glass to run out
            </button>
            <button className="act step" onClick={ring} disabled={busy}>
              <span className="ico" aria-hidden="true">🔔</span>now! that's {GLASSES_TARGET}
            </button>
          </>
        )}
      </div>
    </>
  );
}
