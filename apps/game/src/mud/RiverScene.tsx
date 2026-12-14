import { useEffect, useRef, useState } from 'react';
import {
  RIVER_START, RIVER_THINGS, riverCross, riverEaten, riverSolved,
  type RiverState, type RiverThing,
} from '@ology/core';
import { Cabbage, Cloud, Farmer, Goat, Rowboat, Wolf } from './art.js';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn, useUndo } from './tools.js';

/**
 * The river crossing, staged. The puzzle is fixed, so one clean crossing cracks it.
 * Tap something on the farmer's bank to put it in the boat, then row. What gets eaten
 * is decided by the core.
 */

const reduced =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 70) : n);

const ART: Record<RiverThing, () => JSX.Element> = { wolf: Wolf, goat: Goat, cabbage: Cabbage };

interface Props {
  puzzle: unknown;
  cracks: boolean;
  onResult(won: boolean): void;
  onAgain(): void;
  onDone(): void;
}

export default function RiverScene({ onResult, onAgain, onDone }: Props) {
  const [state, setState] = useState<RiverState>(RIVER_START);
  const [cargo, setCargo] = useState<RiverThing | null>(null);
  const [gone, setGone] = useState<RiverThing | null>(null);
  const [rowing, setRowing] = useState(false);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => pending.current.forEach(clearTimeout), []);
  const after = (fn: () => void, n: number) => { pending.current.push(setTimeout(fn, ms(n))); };

  const busy = rowing || done !== null;
  const undo = useUndo<RiverState>();
  const back = () => {
    if (rowing || done === 'cracked') return;
    const prev = undo.pop();
    if (!prev) return;
    sfx.tap(); setState(prev); setCargo(null); setGone(null); setDone(null); setCap(null);
  };

  const load = (t: RiverThing) => {
    if (busy || state[t] !== state.farmer) return;
    sfx.tap();
    setCargo(cargo === t ? null : t);
  };

  const row = () => {
    if (busy) return;
    const next = riverCross(state, cargo);
    undo.push(state);
    sfx.step();
    setRowing(true);
    setState(next);
    after(() => {
      setRowing(false);
      setCargo(null);
      const eaten = riverEaten(next);
      if (eaten) {
        sfx.lose();
        setGone(eaten.eaten);
        setCap({ text: `the ${eaten.eater} ate the ${eaten.eaten}` });
        onResult(false);
        return setDone('lost');
      }
      if (riverSolved(next)) {
        sfx.win();
        setCap({ text: 'everyone across. cracked it!', good: true });
        onResult(true);
        setDone('cracked');
      }
    }, 900);
  };

  const bank = (side: 0 | 1) => (
    <div className={`bank b${side}`}>
      {RIVER_THINGS.filter((t) => state[t] === side && cargo !== t).map((t) => {
        const Art = ART[t];
        const here = state.farmer === side && !busy;
        return (
          <button key={t} className={`thing${gone === t ? ' gone' : ''}`} onClick={() => load(t)} disabled={!here}
            aria-label={`The ${t}, on the ${side === 0 ? 'near' : 'far'} bank${here ? '. Tap to put it in the boat' : ''}`}>
            <Art />
          </button>
        );
      })}
    </div>
  );

  const Cargo = cargo ? ART[cargo] : null;

  return (
    <>
      <div className="scene skin-river">
        <div className="sky" />
        <Cloud width={90} style={{ left: '8%', top: '12%' }} />
        <Cloud width={70} style={{ right: '10%', top: '20%' }} />
        <div className="water" />
        <div className="shore">
          {bank(0)}
          <div className="channel">
            <div className={`boat at${state.farmer}`}>
              <div className="crew">
                <span className="thing still"><Farmer /></span>
                {Cargo && cargo && (
                  <button className="thing" onClick={() => load(cargo)} disabled={busy} aria-label={`The ${cargo}, in the boat. Tap to put it back`}>
                    <Cargo />
                  </button>
                )}
              </div>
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
          <button className="act big" onClick={row} disabled={busy}>
            <span className="ico" aria-hidden="true">{state.farmer === 0 ? '→' : '←'}</span>
            {cargo ? `row across with the ${cargo}` : 'row across alone'}
          </button>
          </>
        )}
      </div>
    </>
  );
}
