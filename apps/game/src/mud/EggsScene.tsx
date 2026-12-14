import { useEffect, useRef, useState } from 'react';
import {
  EGGS_START, EGG_COUNT, EGG_DROPS, EGG_FLOORS, eggDrop, eggsCanDrop, eggsJudge, type EggsState,
} from '@ology/core';
import { sfx } from './sound.js';
import { EndDeck } from './tools.js';

/**
 * The two eggs, staged on the front of a hundred-floor house. Tap a window, drop an egg
 * from it, and the window keeps what happened. Nothing else is marked: what a drop
 * means for the other floors is the player's to work out.
 */

const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 60) : n);

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function EggsScene({ onResult, onAgain, onDone }: Props) {
  const [state, setState] = useState<EggsState>(EGGS_START);
  const [floor, setFloor] = useState<number | null>(null);
  const [naming, setNaming] = useState(false);
  /** The egg in the air: where it started, and how it lands. Only for drawing. */
  const [fall, setFall] = useState<{ x: number; y: number; dy: number; broke: boolean } | null>(null);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const front = useRef<HTMLDivElement>(null);
  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => pending.current.forEach(clearTimeout), []);

  const busy = fall !== null || done !== null;
  const dropsLeft = EGG_DROPS - state.log.length;
  const last = (f: number) => [...state.log].reverse().find((d) => d.floor === f);

  const tap = (f: number) => {
    if (busy) return;
    sfx.tap();
    setFloor(floor === f ? null : f);
  };

  const drop = () => {
    if (busy || floor === null || !eggsCanDrop(state)) return;
    const next = eggDrop(state, floor);
    const broke = next.log[next.log.length - 1].broke;
    const win = front.current?.querySelector<HTMLElement>(`[data-floor="${floor}"]`);
    const box = front.current;
    sfx.step();
    setFall(win && box ? { x: win.offsetLeft + win.offsetWidth / 2, y: win.offsetTop + win.offsetHeight / 2, dy: box.clientHeight - win.offsetTop - win.offsetHeight / 2 - 10, broke } : { x: 0, y: 0, dy: 0, broke });
    pending.current.push(setTimeout(() => {
      setFall(null); setState(next); setFloor(null);
      if (broke) sfx.lose(); else sfx.pop();
    }, ms(900)));
  };

  const answer = (named: number) => {
    if (busy) return;
    const v = eggsJudge(state, named);
    onResult(v.won);
    if (v.won) { sfx.win(); setCap({ text: `floor ${named}, and it could be no other. cracked it!`, good: true }); setDone('cracked'); }
    else { sfx.lose(); setCap({ text: v.safe === 0 ? 'no. it breaks even from floor 1' : `no. the highest safe floor was ${v.safe}` }); setDone('lost'); }
  };

  const tip = naming ? (floor === null ? 'tap the highest floor an egg survives' : `the highest safe floor is ${floor}?`)
    : state.eggs === 0 ? 'both eggs are broken' : dropsLeft === 0 ? 'no drops left' : floor === null ? 'tap a window' : '';

  return (
    <>
      <div className={`scene skin-eggs${naming ? ' naming' : ''}`}>
        <div className="eggbar">
          <span className="nest" role="img" aria-label={`${state.eggs} of ${EGG_COUNT} eggs left`}>
            {Array.from({ length: EGG_COUNT }, (_, i) => <i key={i} className={i < state.eggs ? 'on' : ''} />)}
          </span>
          <span className="ticks" role="img" aria-label={`${dropsLeft} of ${EGG_DROPS} drops left`}>
            {Array.from({ length: EGG_DROPS }, (_, i) => <i key={i} className={i < dropsLeft ? 'on' : ''} />)}
          </span>
        </div>
        <div className="front" ref={front}>
          <div className="roof" aria-hidden="true" />
          <div className="floors" role="group" aria-label="The house, floor 100 at the top">
            {Array.from({ length: EGG_FLOORS }, (_, k) => {
              const row = 9 - Math.floor(k / 10), col = k % 10;
              const f = row * 10 + col + 1;
              const was = last(f);
              return (
                <button key={f} data-floor={f} className={`win${floor === f ? ' sel' : ''}${was ? (was.broke ? ' broke' : ' safe') : ''}`} onClick={() => tap(f)} disabled={busy}
                  aria-pressed={floor === f}
                  aria-label={`Floor ${f}${was ? (was.broke ? ': an egg broke from here' : ': an egg survived from here') : ''}`}>
                  <b>{f}</b>
                </button>
              );
            })}
          </div>
          <div className="street" aria-hidden="true" />
          {fall && <span className={`egg${fall.broke ? ' breaks' : ' lands'}`} style={{ left: fall.x, top: fall.y, ['--dy' as string]: `${fall.dy}px` }} aria-hidden="true" />}
        </div>
        <div className={`cap wrap${cap || tip ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap?.text ?? tip}</div>
        <p className="sr" role="status" aria-live="polite">{state.log.length > 0 ? `From floor ${state.log[state.log.length - 1].floor} the egg ${state.log[state.log.length - 1].broke ? 'broke' : 'survived'}.` : ''}</p>
      </div>
      <div className="deck">
        {done ? (
          <EndDeck done={done} onAgain={onAgain} onDone={onDone} />
        ) : naming ? (
          <>
            <button className="act small" onClick={() => { sfx.tap(); setNaming(false); setFloor(null); }}><span className="ico" aria-hidden="true">✕</span>not yet</button>
            <button className="act hold" onClick={() => answer(0)}><span className="ico" aria-hidden="true">🍳</span>not even floor 1</button>
            <button className="act step" onClick={() => floor !== null && answer(floor)} disabled={floor === null}><span className="ico" aria-hidden="true">☝</span>{floor === null ? 'this floor' : `floor ${floor}`}</button>
          </>
        ) : (
          <>
            <button className="act hold" onClick={drop} disabled={busy || floor === null || !eggsCanDrop(state)}>
              <span className="ico" aria-hidden="true">🥚</span>{floor === null ? 'drop an egg' : `drop from ${floor}`}
            </button>
            <button className="act step" onClick={() => { sfx.tap(); setNaming(true); setFloor(null); }} disabled={busy}>
              <span className="ico" aria-hidden="true">☝</span>name the floor
            </button>
          </>
        )}
      </div>
    </>
  );
}
