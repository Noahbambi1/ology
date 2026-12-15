import { useState } from 'react';
import {
  bridgeCanCross, bridgeCross, bridgesSolved, bridgesStandOn, bridgesStart, bridgesStuck,
  BRIDGES_SEVEN, type BridgesState, type Land,
} from '@ology/core';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn, useUndo } from './tools.js';

/**
 * The seven bridges, staged as a map. First the king's new bridge: tap two pieces of land.
 * Then tap where to start, then tap bridges to walk them. A walked bridge is painted.
 */

const NAMES = ['the north bank', 'the south bank', 'the island', 'the east land'];
/** Where the walker stands on each piece of land. */
const SPOT: readonly (readonly [number, number])[] = [[196, 46], [196, 374], [124, 210], [314, 210]];
/** The seven, drawn: each a line from one shore to another. */
const SEVEN: readonly (readonly [number, number, number, number])[] = [
  [92, 88, 92, 166], [154, 88, 154, 166], [92, 254, 92, 332], [154, 254, 154, 332],
  [186, 198, 264, 198], [300, 88, 300, 152], [300, 268, 300, 332],
];
/** Where an eighth bridge goes, by the pair of lands it joins. */
const EXTRA: Record<string, readonly [number, number, number, number]> = {
  '0-1': [30, 88, 30, 332], '0-2': [123, 88, 123, 160], '1-2': [123, 260, 123, 332],
  '0-3': [338, 88, 338, 152], '1-3': [338, 268, 338, 332], '2-3': [186, 226, 264, 226],
};
const key = (a: Land, b: Land) => `${Math.min(a, b)}-${Math.max(a, b)}`;

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function BridgesScene({ onResult, onAgain, onDone }: Props) {
  /** The first land tapped while choosing where the king builds. */
  const [from, setFrom] = useState<Land | null>(null);
  const [state, setState] = useState<BridgesState | null>(null);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);
  const undo = useUndo<BridgesState | null>();

  const lines = [...SEVEN, ...(state ? [EXTRA[key(state.bridges[7][0], state.bridges[7][1])]] : [])];
  const walkedCount = state ? state.walked.filter(Boolean).length : 0;

  const back = () => {
    if (done === 'cracked' || !undo.can) return;
    const prev = undo.pop();
    sfx.tap(); setState(prev ?? null); setFrom(null); setDone(null); setCap(null);
  };

  const land = (l: Land) => {
    if (done) return;
    if (!state) {
      if (from === null) { sfx.tap(); return setFrom(l); }
      if (from === l) { sfx.tap(); return setFrom(null); }
      sfx.pop(); undo.push(null); setState(bridgesStart(from, l)); return setFrom(null);
    }
    if (state.at === null) { sfx.tap(); undo.push(state); setState(bridgesStandOn(state, l)); }
  };

  const cross = (i: number) => {
    if (done || !state || !bridgeCanCross(state, i)) return;
    const next = bridgeCross(state, i);
    undo.push(state);
    sfx.step();
    setState(next);
    if (bridgesSolved(next)) { sfx.win(); setCap({ text: 'every bridge, once. cracked it!', good: true }); onResult(true); setDone('cracked'); }
    else if (bridgesStuck(next)) {
      const leftOver = next.walked.filter((w) => !w).length;
      sfx.lose(); setCap({ text: `stuck, with ${leftOver} bridge${leftOver === 1 ? '' : 's'} not walked` }); onResult(false); setDone('lost');
    }
  };

  const tip = !state ? (from === null ? 'the king builds one more bridge: tap where it starts' : 'and tap where it ends')
    : state.at === null ? 'now tap the land where your walk starts' : walkedCount === 0 ? 'tap a bridge to cross it' : `${walkedCount} of 8 walked`;
  const pickLand = !done && (!state || state.at === null);

  return (
    <>
      <div className="scene skin-town">
        <svg className="map" viewBox="0 0 360 420" role="group" aria-label="The town: a north bank, a south bank, an island and an east land, with bridges between them">
          
          <g className="ripples" stroke="#ffffff90" strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M40 130 h26 M210 120 h30 M60 300 h30 M214 296 h26 M20 214 h22 M224 250 h18" />
          </g>
          {([
            [0, 'M-500 -600 H860 V78 Q300 96 200 84 Q90 96 -500 80 Z'],
            [1, 'M-500 1100 H860 V342 Q300 326 200 338 Q90 324 -500 342 Z'],
            [2, 'M62 210 Q62 160 124 160 Q190 160 190 210 Q190 260 124 260 Q62 260 62 210 Z'],
            [3, 'M860 146 H290 Q258 150 258 210 Q258 270 290 274 H860 Z'],
          ] as const).map(([l, d]) => (
            <path key={l} d={d} className={`land${pickLand ? ' pick' : ''}${from === l ? ' from' : ''}`} onClick={() => land(l)}
              role={pickLand ? 'button' : undefined} tabIndex={pickLand ? 0 : undefined}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); land(l); } }}
              aria-label={pickLand ? `${NAMES[l]}${from === l ? ', chosen' : ''}` : undefined} />
          ))}
          <g className="houses" aria-hidden="true">
            <path d="M40 30 h22 v18 h-22 z M36 30 l15 -12 l15 12 M250 28 h20 v16 h-20 z M246 28 l14 -11 l14 11 M74 206 h18 v14 h-18 z M70 206 l13 -10 l13 10 M70 378 h22 v18 h-22 z M66 378 l15 -12 l15 12 M320 180 h20 v16 h-20 z M316 180 l14 -11 l14 11" />
          </g>
          {lines.map(([x1, y1, x2, y2], i) => {
            const walked = state?.walked[i] ?? false;
            const can = !done && !!state && bridgeCanCross(state, i);
            return (
              <g key={i} className={`br${walked ? ' walked' : ''}${can ? ' can' : ''}${i === 7 ? ' new' : ''}`} onClick={() => cross(i)}
                role={can ? 'button' : 'img'} tabIndex={can ? 0 : undefined}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cross(i); } }}
                aria-label={`A bridge between ${NAMES[(state?.bridges ?? BRIDGES_SEVEN)[i][0]]} and ${NAMES[(state?.bridges ?? BRIDGES_SEVEN)[i][1]]}${walked ? ', walked' : can ? '. Tap to cross it' : ''}`}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} className="hitbox" />
                <line x1={x1} y1={y1} x2={x2} y2={y2} className="rim" />
                <line x1={x1} y1={y1} x2={x2} y2={y2} className="deckp" />
                <line x1={x1} y1={y1} x2={x2} y2={y2} className="planks" />
              </g>
            );
          })}
          {state && state.at !== null && (
            <g className="walker" style={{ transform: `translate(${SPOT[state.at][0]}px, ${SPOT[state.at][1]}px)` }} aria-hidden="true">
              <ellipse cx="0" cy="15" rx="13" ry="4" fill="#0003" />
              <path d="M-9 14 Q-11 -4 0 -4 Q11 -4 9 14 Z" fill="#ff5d73" stroke="#2f2a24" strokeWidth="3" strokeLinejoin="round" />
              <circle cx="0" cy="-12" r="9" fill="#ffe0bd" stroke="#2f2a24" strokeWidth="3" />
              <path d="M-9 -15 Q0 -27 9 -15" fill="#ffd23f" stroke="#2f2a24" strokeWidth="3" strokeLinejoin="round" />
            </g>
          )}
        </svg>
        <div className={`cap wrap${cap ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap?.text}</div>
      </div>
      <div className="deck">
        {done ? (
          <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={undo.can ? back : undefined} />
        ) : (
          <>
            <UndoBtn onClick={back} disabled={!undo.can} />
            <p className="tip">{tip}</p>
          </>
        )}
      </div>
    </>
  );
}
