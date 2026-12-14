import { useState } from 'react';
import { ZEBRA_HOUSES, zebraJudge, type ZClue, type ZItem, type ZebraDeal } from '@ology/core';
import { sfx } from './sound.js';

/**
 * The zebra puzzle, staged as a street of four houses with the clues pinned on a board.
 * Tap a slot in a house, then what goes there. A clue can be crossed off once it has been
 * used: that is the player's pencil, and the game crosses off nothing. Knock when every
 * slot is filled; a wrong street shows which clues it breaks and stays as it was.
 */

const PAINT = ['#ff5d73', '#4db5f0', '#58b84f', '#ffd23f'];
const WORDS = [['red', 'blue', 'green', 'yellow'], ['dog', 'cat', 'fish', 'zebra'], ['coffee', 'milk', 'juice', 'water']];
const GLYPH = [[], ['🐕', '🐈', '🐠', '🦓'], ['☕', '🥛', '🧃', '💧']];
const KIND = ['colour', 'pet', 'drink'];
const say = (i: ZItem) => (i[0] === 0 ? `the ${WORDS[0][i[1]]} house` : `the ${WORDS[i[0]][i[1]]}`);

export function ZIcon({ item }: { item: ZItem }) {
  return item[0] === 0
    ? <svg className="zi" viewBox="0 0 30 30" aria-hidden="true"><path d="M4 14 L15 4 L26 14 V26 H4 Z" fill={PAINT[item[1]]} stroke="#2f2a24" strokeWidth="2.6" strokeLinejoin="round" /></svg>
    : <span className="zi" aria-hidden="true">{GLYPH[item[0]][item[1]]}</span>;
}

function clueWords(c: ZClue): string {
  if (c.t === 'at') return `${say(c.a)} is house number ${c.pos + 1}`;
  return c.t === 'same' ? `${say(c.a)} and ${say(c.b)} are the same house` : c.t === 'left' ? `${say(c.a)} is directly left of ${say(c.b)}` : `${say(c.a)} is next door to ${say(c.b)}`;
}

interface Props { puzzle: ZebraDeal; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function ZebraScene({ puzzle: deal, cracks, onResult, onDone }: Props) {
  const [grid, setGrid] = useState<(number | null)[][]>(() => [0, 1, 2].map(() => Array(ZEBRA_HOUSES).fill(null)));
  const [sel, setSel] = useState<{ kind: number; pos: number } | null>(null);
  const [used, setUsed] = useState<readonly boolean[]>(() => deal.clues.map(() => false));
  const [out, setOut] = useState<{ won: boolean; cracked: boolean; broken: number[] } | null>(null);

  const full = grid.every((row) => row.every((v) => v !== null));
  const locked = out?.won === true;

  const put = (value: number | null) => {
    if (!sel || locked) return;
    sfx.pop();
    setOut(null);
    setGrid(grid.map((row, k) => {
      if (k !== sel.kind) return row;
      const next = [...row], was = row[sel.pos], from = value === null ? -1 : row.indexOf(value);
      if (from >= 0) next[from] = was;   // already somewhere: the two swap
      next[sel.pos] = value;
      return next;
    }));
  };

  const knock = () => {
    if (!full || locked) return;
    const v = zebraJudge(deal, grid);
    onResult(v.won);
    if (v.won) sfx.win(); else sfx.lose();
    setSel(null);
    setOut({ won: v.won, cracked: v.won && cracks, broken: v.broken });
  };

  const left = grid.flat().filter((v) => v === null).length;
  const cap = out ? (out.won ? 'every clue fits. cracked it!' : `${out.broken.length} ${out.broken.length === 1 ? 'clue does' : 'clues do'} not fit this street`)
    : sel ? `house ${sel.pos + 1}: which ${KIND[sel.kind]}?` : full ? 'all filled in. knock to check' : left === 12 ? 'tap a slot in a house' : '';

  return (
    <>
      <div className="scene skin-street">
        <div className="clues" role="group" aria-label="The clues">
          {deal.clues.map((c, i) => (
            <button key={i} className={`clue${used[i] ? ' used' : ''}${out && out.broken.includes(i) ? ' broken' : ''}`} onClick={() => { sfx.tap(); setUsed(used.map((u, k) => (k === i ? !u : u))); }}
              aria-pressed={used[i]} aria-label={`${clueWords(c)}${used[i] ? ' (crossed off)' : ''}${out && out.broken.includes(i) ? ': broken' : ''}`}>
              {c.t === 'at' ? <><b className="znum">{c.pos + 1}</b><ZIcon item={c.a} /></> : <><ZIcon item={c.a} /><b className="zsign">{c.t === 'same' ? '+' : c.t === 'left' ? '▸' : '⇄'}</b><ZIcon item={c.b} /></>}
            </button>
          ))}
        </div>
        <div className="zrow" role="group" aria-label="The four houses, left to right">
          {Array.from({ length: ZEBRA_HOUSES }, (_, pos) => {
            const paint = grid[0][pos];
            return (
              <div key={pos} className="zhouse" style={{ ['--paint' as string]: paint === null ? '#fff7e6' : PAINT[paint] }}>
                <i className="roof" aria-hidden="true" />
                <div className="walls">
                  <b className="no" aria-hidden="true">{pos + 1}</b>
                  {[0, 1, 2].map((kind) => {
                    const v = grid[kind][pos], on = sel?.kind === kind && sel.pos === pos;
                    return (
                      <button key={kind} className={`zslot${on ? ' sel' : ''}${v === null ? ' empty' : ''}`} disabled={locked} aria-pressed={on}
                        onClick={() => { sfx.tap(); setSel(on ? null : { kind, pos }); }}
                        aria-label={`House ${pos + 1}, ${KIND[kind]}: ${v === null ? 'empty' : WORDS[kind][v]}`}>
                        {v === null ? <span className="what" aria-hidden="true">{kind === 0 ? '🎨' : kind === 1 ? '🐾' : '🥤'}</span> : <ZIcon item={[kind, v]} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        {sel && !locked && (
          <div className="picker" role="group" aria-label={`Which ${KIND[sel.kind]} for house ${sel.pos + 1}`}>
            {[0, 1, 2, 3].map((v) => {
              const where = grid[sel.kind].indexOf(v);
              return (
                <button key={v} className={where === sel.pos ? 'on' : where >= 0 ? 'taken' : ''} onClick={() => put(v)} aria-label={`${WORDS[sel.kind][v]}${where >= 0 && where !== sel.pos ? `, now in house ${where + 1}` : ''}`}>
                  <ZIcon item={[sel.kind, v]} />
                </button>
              );
            })}
            <button className="none" onClick={() => put(null)} disabled={grid[sel.kind][sel.pos] === null} aria-label="Empty this slot">✕</button>
          </div>
        )}
        <div className={`cap wrap${cap ? ' on' : ''}${out ? (out.won ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap}</div>
      </div>
      <div className="deck">
        {locked ? (
          <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
        ) : (
          <>
            <button className="act small" onClick={() => { sfx.stay(); setOut(null); setSel(null); setGrid([0, 1, 2].map(() => Array(ZEBRA_HOUSES).fill(null))); }} disabled={left === 12} aria-label="Empty every house"><span className="ico" aria-hidden="true">↺</span>clear</button>
            <button className="act step" onClick={knock} disabled={!full || out !== null}><span className="ico" aria-hidden="true">🚪</span>{full ? 'knock and check' : `${left} to fill`}</button>
          </>
        )}
      </div>
    </>
  );
}
