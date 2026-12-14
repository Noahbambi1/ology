import { useState } from 'react';
import { KNIGHT_SIDE, knightGo, knightMoves, knightSolved, knightStuck, type KnightPath } from '@ology/core';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn } from './tools.js';

/**
 * The knight's tour, staged on a moonlit board. Tap a square to set the knight down, then
 * tap where it jumps. Every square it has stood on keeps its number and the trail it
 * drew. The dots are only where a knight can legally go; which of them is wise is the
 * player's to find. Any move can be taken back, as far as the start.
 */

const N = KNIGHT_SIDE;
const mid = (s: number) => ({ x: ((s % N) + 0.5) * (100 / N), y: (Math.floor(s / N) + 0.5) * (100 / N) });

export function KnightPiece() {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <g stroke="#2f2a24" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M14 54 H46 V48 Q46 44 42 43 Q46 22 34 12 L33 5 L27 10 Q13 14 9 31 L15 36 L24 30 Q25 37 17 43 Q14 44 14 48 Z" fill="#fff7e6" />
        <path d="M33 5 L27 10" fill="none" />
        <path d="M36 16 Q41 24 40 34" fill="none" stroke="#2f2a2455" strokeWidth="3" />
        <circle cx="24" cy="21" r="2.6" fill="#2f2a24" stroke="none" />
      </g>
    </svg>
  );
}

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function KnightScene({ onResult, onAgain, onDone }: Props) {
  const [path, setPath] = useState<KnightPath>([]);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [nope, setNope] = useState<number | null>(null);

  const at = path.length > 0 ? path[path.length - 1] : null;
  const open = done ? [] : knightMoves(path);
  const order = new Map(path.map((s, i) => [s, i + 1]));

  const tap = (s: number) => {
    if (done) return;
    const next = knightGo(path, s);
    if (next === path) { sfx.stay(); setNope(s); setTimeout(() => setNope((n) => (n === s ? null : n)), 350); return; }
    sfx.step();
    setPath(next);
    if (knightSolved(next)) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (knightStuck(next)) { sfx.lose(); onResult(false); setDone('lost'); }
  };

  const back = () => {
    if (path.length === 0) return;
    sfx.tap();
    setPath(path.slice(0, -1));
    setDone(null);
  };

  const left = N * N - path.length;
  const cap = done === 'cracked' ? 'every square, once. cracked it!'
    : done === 'lost' ? `nowhere left to jump. ${left} ${left === 1 ? 'square' : 'squares'} never visited`
    : path.length === 0 ? 'tap the square to start from' : '';
  const p = at === null ? null : mid(at);

  return (
    <>
      <div className={`scene skin-tour${done ? ` ${done}` : ''}`}>
        <div className="moon" aria-hidden="true" />
        <div className="count" role="status" aria-live="polite" aria-label={`${path.length} of ${N * N} squares visited`}><b>{path.length}</b> / {N * N}</div>
        <div className="tourboard">
          <div className="sqs" role="group" aria-label="The board">
            {Array.from({ length: N * N }, (_, s) => {
              const n = order.get(s);
              const can = open.includes(s) && path.length > 0;
              const dark = (Math.floor(s / N) + (s % N)) % 2 === 1;
              return (
                <button key={s} className={`sq${dark ? ' dark' : ''}${n ? ' been' : ''}${can ? ' can' : ''}${s === at ? ' here' : ''}${nope === s ? ' nope' : ''}`}
                  onClick={() => tap(s)} disabled={done !== null}
                  aria-label={`Row ${Math.floor(s / N) + 1}, column ${(s % N) + 1}${s === at ? ': the knight is here' : n ? `: visited, number ${n}` : can ? ': the knight can jump here' : ''}`}>
                  {n && s !== at ? <b>{n}</b> : null}
                </button>
              );
            })}
          </div>
          <svg className="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={path.map((s) => { const m = mid(s); return `${m.x},${m.y}`; }).join(' ')} />
          </svg>
          {p && <span key={at} className="knight" style={{ left: `${p.x}%`, top: `${p.y}%` }}><KnightPiece /></span>}
        </div>
        <div className={`cap wrap${cap ? ' on' : ''}${done === 'cracked' ? ' good' : done === 'lost' ? ' warn' : ''}`} role="status" aria-live="polite">{cap}</div>
      </div>
      <div className="deck">
        {done ? (
          <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={back} />
        ) : (
          <>
            <UndoBtn onClick={back} disabled={path.length === 0} />
            <button className="act hold" onClick={() => { sfx.tap(); onAgain(); }} disabled={path.length === 0}><span className="ico" aria-hidden="true">↺</span>clear the board</button>
          </>
        )}
      </div>
    </>
  );
}
