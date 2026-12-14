import { useEffect, useRef, useState } from 'react';
import {
  ROPES_START, ROPES_TARGET, ropeGone, ropesBurning, ropesCanLight, ropesLight, ropesSolved, ropesWait,
  type RopesState,
} from '@ology/core';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn, useUndo } from './tools.js';

/**
 * The burning ropes, staged. Light ends, wait for a rope to finish, and say when 45
 * minutes have passed. No clock is shown and a rope never looks part-burnt: its length
 * tells you nothing, which is the whole puzzle.
 */

const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 70) : n);

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function RopesScene({ onResult, onAgain, onDone }: Props) {
  const [state, setState] = useState<RopesState>(ROPES_START);
  /** Which ends are alight, per rope: [left end, right end]. Only for drawing. */
  const [ends, setEnds] = useState<boolean[][]>([[false, false], [false, false]]);
  const [waiting, setWaiting] = useState(false);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => pending.current.forEach(clearTimeout), []);
  const busy = waiting || done !== null;
  const undo = useUndo<{ state: RopesState; ends: boolean[][] }>();
  const back = () => {
    if (waiting || done === 'cracked') return;
    const prev = undo.pop();
    if (!prev) return;
    sfx.tap(); setState(prev.state); setEnds(prev.ends); setDone(null); setCap(null);
  };

  const light = (rope: number, end: 0 | 1) => {
    if (busy || ends[rope][end] || !ropesCanLight(state, rope)) return;
    undo.push({ state, ends });
    sfx.pop();
    setState((prev) => ropesLight(prev, rope));
    setEnds((prev) => prev.map((e, i) => (i === rope ? e.map((v, k) => (k === end ? true : v)) : e)));
  };

  const wait = () => {
    if (busy || !ropesBurning(state)) return;
    undo.push({ state, ends });
    sfx.night();
    setWaiting(true);
    pending.current.push(setTimeout(() => { setState((prev) => ropesWait(prev)); setWaiting(false); sfx.stay(); }, ms(1400)));
  };

  const call = () => {
    if (busy) return;
    const won = ropesSolved(state);
    onResult(won);
    if (won) { sfx.win(); setCap({ text: `${ROPES_TARGET} minutes exactly. cracked it!`, good: true }); setDone('cracked'); }
    else { sfx.lose(); setCap({ text: `that was ${Math.round(state.elapsed)} minutes` }); setDone('lost'); }
  };

  return (
    <>
      <div className={`scene skin-cellar${waiting ? ' waiting' : ''}`}>
        <div className="glow" />
        <div className="ropes">
          {state.ropes.map((r, i) => (
            <div key={i} className={`ropeRow${ropeGone(r) ? ' ash' : ''}`} role="group" aria-label={`Rope ${i + 1}: ${ropeGone(r) ? 'burnt out' : r.flames === 0 ? 'not lit' : `burning at ${r.flames === 1 ? 'one end' : 'both ends'}`}`}>
              {([0, 1] as const).map((end) => (
                <button key={end} className={`end e${end}${ends[i][end] && !ropeGone(r) ? ' lit' : ''}`} onClick={() => light(i, end)} disabled={busy || ends[i][end] || ropeGone(r)}
                  aria-label={`${end === 0 ? 'Left' : 'Right'} end of rope ${i + 1}${ends[i][end] ? ', alight' : '. Tap to light it'}`}>
                  <span className="fl" aria-hidden="true" />
                </button>
              ))}
              <svg className="cord" viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true">
                <path d="M6 20 Q40 2 76 22 T150 20 T224 20 T294 20" fill="none" stroke="#2f2a24" strokeWidth="13" strokeLinecap="round" />
                <path d="M6 20 Q40 2 76 22 T150 20 T224 20 T294 20" fill="none" stroke="#d9a866" strokeWidth="7" strokeLinecap="round" strokeDasharray="10 6" />
              </svg>
            </div>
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
            <button className="act hold" onClick={wait} disabled={busy || !ropesBurning(state)}>
              <span className="ico" aria-hidden="true">⏳</span>wait for a rope to burn out
            </button>
            <button className="act step" onClick={call} disabled={busy}>
              <span className="ico" aria-hidden="true">🔔</span>now! that's {ROPES_TARGET}
            </button>
          </>
        )}
      </div>
    </>
  );
}
