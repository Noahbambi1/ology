import { useState } from 'react';
import { QUEENS_N, queensInConflict, queensSolved } from '@ology/core';
import { Crown } from './art.js';
import { sfx } from './sound.js';

/** The eight queens, staged. Tap a square to set a queen down or pick her up. */

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function QueensScene({ onResult, onDone }: Props) {
  const [queens, setQueens] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const clash = queensInConflict(queens);
  /** The player's own tool: shade every square a queen on the board can reach. */
  const [shade, setShade] = useState(false);
  const reach = (sq: number) => queens.some((q) => {
    if (q === sq) return false;
    const dr = Math.floor(q / QUEENS_N) - Math.floor(sq / QUEENS_N), dc = (q % QUEENS_N) - (sq % QUEENS_N);
    return dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc);
  });

  const tap = (sq: number) => {
    if (done) return;
    const has = queens.includes(sq);
    if (!has && queens.length >= QUEENS_N) { sfx.stay(); return; }
    const next = has ? queens.filter((q) => q !== sq) : [...queens, sq];
    if (has) sfx.tap(); else sfx.pop();
    setQueens(next);
    if (queensSolved(next)) { sfx.win(); onResult(true); setDone(true); }
  };

  return (
    <>
      <div className="scene skin-court">
        <div className="tray8" role="img" aria-label={`${QUEENS_N - queens.length} queens still to place`}>
          {Array.from({ length: QUEENS_N }, (_, i) => <i key={i} className={i < QUEENS_N - queens.length ? 'on' : ''}><Crown /></i>)}
        </div>
        <div className="board" role="grid" aria-label="Chessboard">
          {Array.from({ length: QUEENS_N * QUEENS_N }, (_, sq) => {
            const r = Math.floor(sq / QUEENS_N), c = sq % QUEENS_N;
            const q = queens.includes(sq);
            return (
              <button key={sq} className={`sq${(r + c) % 2 ? ' dark' : ''}${q ? ' q' : ''}${clash.includes(sq) ? ' clash' : ''}${shade && !q && reach(sq) ? ' hit' : ''}`} onClick={() => tap(sq)} disabled={done}
                aria-label={`Row ${r + 1}, column ${c + 1}${q ? (clash.includes(sq) ? ': a queen, under attack' : ': a queen') : ''}`}>
                {q && <Crown />}
              </button>
            );
          })}
        </div>
        <div className={`cap${done ? ' on good' : ''}`} role="status" aria-live="polite">{done ? 'eight queens, at peace. cracked it!' : ''}</div>
      </div>
      <div className="deck">
        {done ? (
          <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
        ) : (
          <>
            <button className={`act hold${shade ? ' lit' : ''}`} onClick={() => { sfx.tap(); setShade(!shade); }} aria-pressed={shade}>
              <span className="ico" aria-hidden="true">◎</span>{shade ? 'hide her reach' : 'show her reach'}
            </button>
            <button className="act" onClick={() => { sfx.tap(); setQueens([]); }} disabled={queens.length === 0}>
              <span className="ico" aria-hidden="true">↺</span>clear the board
            </button>
          </>
        )}
      </div>
    </>
  );
}
