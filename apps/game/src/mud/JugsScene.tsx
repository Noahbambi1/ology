import { useRef, useState } from 'react';
import {
  JUGS_CLASSIC, jugsApply, jugsIdle, jugsSolved,
  type JugsMove, type JugsState,
} from '@ology/core';
import { Cloud, Jug, Well } from './art.js';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn, useUndo } from './tools.js';

/**
 * The water jugs, staged. Fixed puzzle: one clean run cracks it. The jugs have no marks,
 * and the game never says how much is in them: you see a water level and nothing else.
 * Every move is applied by the core.
 */

const p = JUGS_CLASSIC;
const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** How a jug moves for each kind of move: dipped in the well, tipped out, tilted to pour. */
const GESTURE = {
  fill: () => [{ transform: 'none' }, { transform: 'translateY(12px) scale(1.06, .94)' }, { transform: 'none' }],
  empty: (i: number) => [{ transform: 'none' }, { transform: `rotate(${i === 0 ? -75 : 75}deg) translateY(-12px)` }, { transform: 'none' }],
  pour: (i: number) => [{ transform: 'none' }, { transform: `translateY(-22px) rotate(${i === 0 ? 32 : -32}deg)` }, { transform: 'none' }],
};

interface Props {
  puzzle: unknown;
  cracks: boolean;
  onResult(won: boolean): void;
  onAgain(): void;
  onDone(): void;
}

export default function JugsScene({ onResult, onAgain, onDone }: Props) {
  const [state, setState] = useState<JugsState>([0, 0]);
  const [used, setUsed] = useState(0);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const els = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const undo = useUndo<{ state: JugsState; used: number }>();
  const back = () => {
    if (done === 'cracked') return;
    const prev = undo.pop();
    if (!prev) return;
    sfx.tap(); setState(prev.state); setUsed(prev.used); setDone(null); setCap(null);
  };

  const move = (m: JugsMove) => {
    if (done || jugsIdle(p, state, m)) return;
    const next = jugsApply(p, state, m);
    const n = used + 1;
    undo.push({ state, used });
    const who = m.do === 'pour' ? m.from : m.jug;
    if (!reduced) els[who].current?.animate?.(GESTURE[m.do](who), { duration: 520, easing: 'ease-in-out' });
    if (m.do === 'empty') sfx.stay(); else sfx.pop();
    setState(next);
    setUsed(n);
    if (jugsSolved(p, next)) {
      sfx.win();
      setCap({ text: `exactly ${p.target}. cracked it!`, good: true });
      onResult(true);
      setDone('cracked');
    } else if (n >= p.moves) {
      sfx.lose();
      setCap({ text: 'the well has run dry' });
      onResult(false);
      setDone('lost');
    }
  };

  const jug = (i: 0 | 1) => {
    const other = i === 0 ? 1 : 0;
    const act = (m: JugsMove, label: string, aria: string) => (
      <button className="jbtn" onClick={() => move(m)} disabled={done !== null || jugsIdle(p, state, m)} aria-label={aria}>{label}</button>
    );
    return (
      <div className="jcol">
        <div className="jug" ref={els[i]} role="img" aria-label={`The ${p.sizes[i]} jug: ${state[i] === 0 ? 'empty' : state[i] === p.sizes[i] ? 'full' : 'part full'}`}>
          <Jug size={p.sizes[i]} level={state[i] / p.sizes[i]} />
          <b>{p.sizes[i]}</b>
        </div>
        <div className="jbtns">
          {act({ do: 'fill', jug: i }, 'fill', `Fill the ${p.sizes[i]} jug at the well`)}
          {act({ do: 'empty', jug: i }, 'empty', `Empty the ${p.sizes[i]} jug on the ground`)}
          {act({ do: 'pour', from: i }, i === 0 ? 'pour →' : '← pour', `Pour the ${p.sizes[i]} jug into the ${p.sizes[other]} jug`)}
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="scene skin-well">
        <div className="sky" />
        <Cloud width={90} style={{ left: '6%', top: '12%' }} />
        <Cloud width={70} style={{ right: '8%', top: '19%' }} />
        <div className="ground" style={{ height: '16%' }} />
        <div className="yard">
          {jug(0)}
          <div className="well"><Well /></div>
          {jug(1)}
        </div>
        <div className="drops" role="img" aria-label={`${p.moves - used} of ${p.moves} moves left`}>
          {Array.from({ length: p.moves }, (_, i) => <i key={i} className={i < p.moves - used ? 'on' : ''} />)}
        </div>
        <div className={`cap${cap ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap?.text}</div>
      </div>

      <div className="deck">
        {done ? (
          <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={undo.can ? back : undefined} />
        ) : (
          <>
          <UndoBtn onClick={back} disabled={!undo.can} />
          <p className="tip">measure out exactly {p.target}</p>
          </>
        )}
      </div>
    </>
  );
}
