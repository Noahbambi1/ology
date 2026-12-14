import { useMemo, useRef, useState } from 'react';
import { sfx } from './sound.js';

/**
 * Things every puzzle shares: taking a move back, the buttons at the end of an attempt,
 * and the burst when one is won. None of it knows anything about a puzzle.
 */

/** A stack of earlier positions. The scene decides what a position is. */
export function useUndo<T>() {
  const stack = useRef<T[]>([]);
  const [depth, setDepth] = useState(0);
  return {
    can: depth > 0,
    push(s: T) { stack.current.push(s); setDepth(stack.current.length); },
    pop(): T | undefined { const s = stack.current.pop(); setDepth(stack.current.length); return s; },
  };
}

export function UndoBtn({ onClick, disabled }: { onClick(): void; disabled: boolean }) {
  return (
    <button className="act small undo" onClick={onClick} disabled={disabled} aria-label="Take back the last move">
      <svg className="ico" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5 L4 10 L9 15 M4 10 H14 Q20 10 20 15.5 Q20 20 14 20 H9" fill="none" stroke="#2f2a24" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>undo
    </button>
  );
}

/** The deck once an attempt is over. After a loss the last move can be taken back. */
export function EndDeck({ done, onAgain, onDone, onBack }: { done: 'lost' | 'cracked'; onAgain(): void; onDone(): void; onBack?: () => void }) {
  if (done === 'cracked') {
    return <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>;
  }
  return (
    <>
      {onBack && <button className="act hold" onClick={onBack}><svg className="ico" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5 L4 10 L9 15 M4 10 H14 Q20 10 20 15.5 Q20 20 14 20 H9" fill="none" stroke="#2f2a24" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>take that back</button>}
      <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}><span className="ico" aria-hidden="true">↺</span>start again</button>
    </>
  );
}

const CONFETTI = ['#ffd23f', '#ff5d73', '#4db5f0', '#58b84f', '#9b6bd0', '#ff9f43', '#ffffff'];

/** What the shell throws over the scene when an attempt ends. */
export function Burst({ kind }: { kind: 'win' | 'crack' | 'lose' }) {
  const bits = useMemo(() => Array.from({ length: kind === 'crack' ? 46 : 22 }, (_, i) => ({
    x: Math.random() * 100, dx: (Math.random() - 0.5) * 160, r: (Math.random() - 0.5) * 1400,
    t: 1.3 + Math.random() * 1.2, d: Math.random() * (kind === 'crack' ? 0.7 : 0.25), c: CONFETTI[i % CONFETTI.length], star: i % 5 === 0,
  })), [kind]);
  if (kind === 'lose') return <div className="fx lose" aria-hidden="true" />;
  return (
    <div className={`fx ${kind}`} aria-hidden="true">
      {bits.map((b, i) => (
        <i key={i} className={b.star ? 'star' : ''} style={{
          left: `${b.x}%`, ['--dx' as string]: `${b.dx}px`, ['--r' as string]: `${b.r}deg`, ['--c' as string]: b.c,
          animationDuration: `${b.t}s`, animationDelay: `${b.d}s`,
        }}>{b.star ? '★' : ''}</i>
      ))}
      {kind === 'crack' && <b className="stamp">cracked!</b>}
    </div>
  );
}
