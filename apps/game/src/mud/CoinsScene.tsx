import { useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { accuseOdd, coinsAll, coinsCanWeigh, suspicionsAll, weighOdd, type OddPuzzle, type Suspicion, type Tilt } from '@ology/core';
import { buzz } from './player.js';
import { sfx } from './sound.js';

/**
 * The coins, staged: nine with a light fake, or twelve with an odd one that may be heavy
 * or light (the puzzle says which). The coins are real things on the table: tap a pan to choose
 * it, then tap coins to put them on it, or drag a coin anywhere. Tap a coin on a pan to
 * take it off. The pencil lets the player mark coins for themselves (suspect, or ruled
 * out); the game never marks anything. Weigh twice at most, then name the fake. The
 * scale and the verdict come from the core.
 */

type Pan = 'L' | 'R';
type Place = Pan | null;
/** The player's own pencil marks: nothing, a suspect (or: maybe light), maybe heavy, ruled out. */
type Mark = 0 | 1 | 2 | 3;
interface Past { left: number[]; right: number[]; tilt: Tilt }

interface Props { puzzle: OddPuzzle; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function CoinsScene({ puzzle: p, onResult, onAgain, onDone }: Props) {
  const either = p.eitherWay;
  /** The marks a tap cycles through. */
  const cycle: Mark[] = either ? [0, 1, 2, 3] : [0, 1, 3];
  const [pans, setPans] = useState<Place[]>(() => coinsAll(p).map(() => null));
  const [marks, setMarks] = useState<Mark[]>(() => coinsAll(p).map(() => 0));
  const [target, setTarget] = useState<Pan>('L');
  const [tool, setTool] = useState<'move' | 'mark' | 'name'>('move');
  const [suspicions, setSuspicions] = useState<readonly Suspicion[]>(() => suspicionsAll(p));
  /** Twelve coins: the coin has been named, and now: heavy or light? */
  const [named, setNamed] = useState<number | null>(null);
  const [past, setPast] = useState<Past[]>([]);
  const [tilt, setTilt] = useState<Tilt | null>(null);
  const [verdict, setVerdict] = useState<{ won: boolean; fake: number; named: number } | null>(null);

  const accuse = (i: number, heavy: boolean) => {
    const v = accuseOdd(Math.random, suspicions, i, heavy);
    setVerdict({ won: v.won, fake: v.truth.coin, named: i });
    setNamed(null);
    onResult(v.won);
    if (v.won) { sfx.win(); setCap({ text: either ? `coin ${i + 1}, and ${heavy ? 'heavy' : 'light'}. cracked it!` : 'the fake. cracked it!', good: true }); }
    else { sfx.lose(); setCap({ text: either ? `no. it was coin ${v.truth.coin + 1}, and ${v.truth.heavy ? 'heavy' : 'light'}` : `no. it was coin ${v.truth.coin + 1}` }); }
  };
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);
  const [drag, setDrag] = useState<{ i: number; dx: number; dy: number } | null>(null);
  const grip = useRef<{ i: number; x: number; y: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);

  const left = pans.flatMap((v, i) => (v === 'L' ? [i] : []));
  const right = pans.flatMap((v, i) => (v === 'R' ? [i] : []));
  const weighsLeft = p.weighings - past.length;
  const done = verdict !== null;
  const naming = tool === 'name';

  const put = (i: number, where: Place) => {
    if (pans[i] === where) return;
    sfx.tap(); buzz('tap');
    setTilt(null);
    setPans((prev) => prev.map((v, k) => (k === i ? where : v)));
  };

  const tap = (i: number) => {
    if (justDragged.current) { justDragged.current = false; return; }
    if (done) return;
    if (tool === 'name') {
      if (either) { sfx.tap(); setNamed(i); } else accuse(i, false);
      return;
    }
    if (tool === 'mark') {
      sfx.tap(); buzz('tap');
      setMarks((prev) => prev.map((m, k) => (k === i ? cycle[(cycle.indexOf(m) + 1) % cycle.length] : m)));
      return;
    }
    put(i, pans[i] === null ? target : null);
  };

  /* Dragging: a coin follows the finger and lands on whatever pan or tray is under it. */
  const down = (i: number, e: RPointerEvent<HTMLButtonElement>) => {
    if (done || tool !== 'move') return;
    grip.current = { i, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const moveP = (e: RPointerEvent<HTMLButtonElement>) => {
    const g = grip.current;
    if (!g) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.moved && Math.hypot(dx, dy) < 9) return;
    g.moved = true;
    setDrag({ i: g.i, dx, dy });
  };
  const up = (e: RPointerEvent<HTMLButtonElement>) => {
    const g = grip.current;
    grip.current = null;
    setDrag(null);
    if (!g?.moved) return;
    justDragged.current = true;
    setTimeout(() => { justDragged.current = false; }, 0);
    const el = e.currentTarget;
    el.style.visibility = 'hidden';
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-drop]');
    el.style.visibility = '';
    const where = under?.dataset.drop;
    if (where === 'L' || where === 'R') { put(g.i, where); setTarget(where); }
    else if (where === 'tray') put(g.i, null);
  };

  const weigh = () => {
    if (done || weighsLeft === 0 || !coinsCanWeigh(left, right)) return;
    const w = weighOdd(Math.random, suspicions, left, right);
    sfx.step();
    setSuspicions(w.suspicions);
    setTilt(w.tilt);
    setPast((prev) => [...prev, { left, right, tilt: w.tilt }]);
  };

  const clear = () => { sfx.tap(); setTilt(null); setPans((prev) => prev.map(() => null)); };

  const MARK = ['', either ? ', marked as maybe light' : ', marked as a suspect', ', marked as maybe heavy', ', marked as ruled out'];
  const BADGE = ['', either ? 'L' : '?', 'H', '✕'];
  const coin = (i: number) => {
    const d = drag?.i === i ? drag : null;
    const where = pans[i] === 'L' ? 'on the left pan' : pans[i] === 'R' ? 'on the right pan' : 'on the table';
    const does = tool === 'name' ? 'Tap to name it as the fake' : tool === 'mark' ? 'Tap to change its mark'
      : pans[i] ? 'Tap to take it off' : `Tap to put it on the ${target === 'L' ? 'left' : 'right'} pan`;
    return (
      <button key={i} className={`coin c${marks[i]}${verdict?.fake === i ? ' fake' : ''}${verdict?.named === i || named === i ? ' named' : ''}${d ? ' held' : ''}`}
        style={d ? { transform: `translate(${d.dx}px, ${d.dy}px) scale(1.12)` } : undefined}
        onClick={() => tap(i)} onPointerDown={(e) => down(i, e)} onPointerMove={moveP} onPointerUp={up} onPointerCancel={up}
        disabled={done} aria-label={`Coin ${i + 1}, ${where}${MARK[marks[i]]}. ${does}`}>
        {i + 1}
        {marks[i] !== 0 && <em aria-hidden="true">{BADGE[marks[i]]}</em>}
      </button>
    );
  };
  const arrow = (t: Tilt, side: Pan) => (t === 'level' ? '=' : (t === 'left-up') === (side === 'L') ? '▲' : '▼');

  const pan = (side: Pan, on: number[]) => (
    <div className={`pan ${side === 'L' ? 'l' : 'r'}${target === side && tool === 'move' && !done ? ' aim' : ''}`} data-drop={side}
      onClick={(e) => { if (e.target === e.currentTarget && !done) { sfx.tap(); setTarget(side); setTool('move'); } }}
      role="group" aria-label={`${side === 'L' ? 'Left' : 'Right'} pan: ${on.length ? on.map((c) => c + 1).join(', ') : 'empty'}${target === side ? '. Coins you tap go here' : '. Tap to send coins here'}`}>
      {on.map(coin)}
    </div>
  );

  return (
    <>
      <div className={`scene skin-vault tool-${tool}${p.coins > 9 ? ' many' : ''}`}>
        <div className="log" aria-label="Weighings so far">
          {past.map((w, k) => (
            <p key={k}><b>{w.left.map((c) => c + 1).join(' ')}</b> <i>{arrow(w.tilt, 'L')}</i> <span>⚖</span> <i>{arrow(w.tilt, 'R')}</i> <b>{w.right.map((c) => c + 1).join(' ')}</b></p>
          ))}
        </div>
        <div className={`scale ${tilt ?? 'rest'}`}>
          <div className="beam">
            {pan('L', left)}
            {pan('R', right)}
          </div>
          <div className="post" />
          <span className="sr" role="status">{tilt ? (tilt === 'level' ? 'The pans are level.' : tilt === 'left-up' ? 'The left pan rose.' : 'The right pan rose.') : ''}</span>
        </div>
        <div className="table">
          <div className="tray" data-drop="tray">
            {coinsAll(p).map((i) => (pans[i] === null ? coin(i) : <span key={i} className="dimple" aria-hidden="true" />))}
          </div>
          <div className="tools">
            <button className={`tl${tool === 'mark' ? ' on' : ''}`} onClick={() => { sfx.tap(); setTool(tool === 'mark' ? 'move' : 'mark'); }} disabled={done}
              aria-pressed={tool === 'mark'} aria-label="Pencil: mark coins as suspects or ruled out">
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 20 L5 15 L16 4 L20 8 L9 19 Z M14 6 L18 10" fill="#ffd23f" stroke="#2f2a24" strokeWidth="2.2" strokeLinejoin="round" /></svg>
            </button>
            <button className="tl" onClick={clear} disabled={done || (left.length === 0 && right.length === 0)} aria-label="Take every coin off the scale">
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 12 A7 7 0 1 0 8 6.5 M8 2.5 V7 H12.5" fill="none" stroke="#2f2a24" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
        </div>
        <div className={`cap${cap || tool !== 'move' || named !== null ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">
          {cap?.text ?? (named !== null ? `coin ${named + 1}: heavy or light?` : tool === 'name' ? (either ? 'tap the odd coin' : 'tap the fake') : tool === 'mark' ? (either ? 'tap a coin: light?, heavy?, ruled out, clear' : 'tap a coin: suspect, ruled out, clear') : '')}
        </div>
      </div>
      <div className="deck">
        {done ? (
          verdict.won
            ? <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
            : <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}><span className="ico" aria-hidden="true">↺</span>again</button>
        ) : named !== null ? (
          <>
            <button className="act hold" onClick={() => accuse(named, true)}><span className="ico" aria-hidden="true">▼</span>heavy</button>
            <button className="act step" onClick={() => accuse(named, false)}><span className="ico" aria-hidden="true">▲</span>light</button>
          </>
        ) : (
          <>
            <button className="act hold" onClick={weigh} disabled={naming || weighsLeft === 0 || !coinsCanWeigh(left, right)}>
              <span className="ico" aria-hidden="true">⚖</span>weigh ({weighsLeft} left)
            </button>
            <button className="act step" onClick={() => { sfx.tap(); setTool(naming ? 'move' : 'name'); }} aria-pressed={naming}>
              <span className="ico" aria-hidden="true">☝</span>{naming ? 'not yet' : either ? 'name the odd one' : 'name the fake'}
            </button>
          </>
        )}
      </div>
    </>
  );
}
