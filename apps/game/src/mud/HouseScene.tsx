import { useRef, useState, type PointerEvent } from 'react';
import { HOUSE_LINES, houseDrawn, houseGo, houseSolved, houseStuck, type HousePath } from '@ology/core';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn } from './tools.js';

/**
 * The house in one stroke, drawn in crayon on a sheet of paper. Put a finger on a corner
 * and drag from corner to corner (or tap them one by one). A line once drawn stays drawn.
 * The paper shows nothing about which corner is a good place to start.
 */

const AT: readonly (readonly [number, number])[] = [[18, 104], [82, 104], [82, 54], [18, 54], [50, 16]];
const NAMES = ['bottom left corner', 'bottom right corner', 'top right corner', 'top left corner', 'top of the roof'];

export function HouseFace() {
  return (
    <svg viewBox="0 0 100 120" aria-hidden="true">
      <g fill="none" stroke="#2f2a24" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
        {HOUSE_LINES.map(([a, b], i) => <path key={i} d={`M${AT[a][0]} ${AT[a][1]} L${AT[b][0]} ${AT[b][1]}`} stroke={i > 5 ? '#ff5d73' : '#2f2a24'} />)}
      </g>
    </svg>
  );
}

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function HouseScene({ onResult, onAgain, onDone }: Props) {
  const [path, setPath] = useState<HousePath>([]);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const live = useRef({ path, done });
  live.current = { path, done };
  const paper = useRef<HTMLDivElement>(null);

  const go = (c: number, loud: boolean) => {
    const { path: p, done: d } = live.current;
    if (d) return;
    const next = houseGo(p, c);
    if (next === p) { if (loud && p[p.length - 1] !== c) sfx.stay(); return; }
    sfx.step();
    live.current = { path: next, done: d };
    setPath(next);
    if (houseSolved(next)) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (houseStuck(next)) { sfx.lose(); onResult(false); setDone('lost'); }
  };

  /** The corner under the finger, if it is close enough to one. */
  const under = (e: PointerEvent): number => {
    const r = paper.current?.getBoundingClientRect();
    if (!r) return -1;
    const x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 120;
    return AT.findIndex(([cx, cy]) => Math.hypot(cx - x, cy - y) < 11);
  };

  const back = () => {
    if (path.length === 0) return;
    sfx.tap();
    setPath(path.slice(0, -1));
    setDone(null);
  };

  const drawn = houseDrawn(path);
  const at = path.length ? path[path.length - 1] : null;
  const count = drawn.filter(Boolean).length, left = HOUSE_LINES.length - count;
  const cap = done === 'cracked' ? 'one stroke, every line. cracked it!'
    : done === 'lost' ? `stuck. ${left} ${left === 1 ? 'line' : 'lines'} not drawn`
    : path.length === 0 ? 'put your finger on a corner' : '';

  return (
    <>
      <div className={`scene skin-house${done ? ` ${done}` : ''}`}>
        <div className="strokes" role="status" aria-live="polite" aria-label={`${count} of ${HOUSE_LINES.length} lines drawn`}><b>{count}</b> / {HOUSE_LINES.length}</div>
        <div className="paper" ref={paper}
          onPointerDown={(e) => { const c = under(e); if (c >= 0) go(c, true); }}
          onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') { const c = under(e); if (c >= 0) go(c, false); } }}>
          <svg viewBox="0 0 100 120" aria-hidden="true">
            <g fill="none" strokeLinecap="round">
              {HOUSE_LINES.map(([a, b], i) => <path key={i} className={drawn[i] ? 'ink' : 'faint'} d={`M${AT[a][0]} ${AT[a][1]} L${AT[b][0]} ${AT[b][1]}`} pathLength={1} />)}
            </g>
          </svg>
          {AT.map(([x, y], c) => (
            <button key={c} className={`corner${c === at ? ' here' : ''}`} style={{ left: `${x}%`, top: `${(y / 120) * 100}%` }}
              onClick={(e) => { if (e.detail === 0) go(c, true); }} disabled={done !== null}
              aria-label={`The ${NAMES[c]}${c === at ? ': the crayon is here' : ''}`} />
          ))}
        </div>
        <div className={`cap wrap${cap ? ' on' : ''}${done === 'cracked' ? ' good' : done === 'lost' ? ' warn' : ''}`} role="status" aria-live="polite">{cap}</div>
      </div>
      <div className="deck">
        {done ? (
          <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={back} />
        ) : (
          <>
            <UndoBtn onClick={back} disabled={path.length === 0} />
            <button className="act hold" onClick={() => { sfx.tap(); onAgain(); }} disabled={path.length === 0}><span className="ico" aria-hidden="true">↺</span>fresh paper</button>
          </>
        )}
      </div>
    </>
  );
}
