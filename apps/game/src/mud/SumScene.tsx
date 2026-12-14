import { useState } from 'react';
import { productPairs, spJudge, spValid, sumSplits } from '@ology/core';
import { sfx } from './sound.js';

/**
 * Sum and product, on a blackboard. Sam holds the sum, Pat the product. The scratch pad
 * is a calculator and nothing more: give it a number and it lists every way to make it
 * as a sum and as a product. To answer, chalk up two numbers. A wrong pair is told which
 * of the four lines it would have made false.
 */

const BROKE = ['', 'then Pat would have known at once', 'then Sam could not have been sure Pat didn’t know', 'then Pat still could not have told', 'then Sam still could not have told'];
const num = (s: string) => (/^\d{1,4}$/.test(s) ? Number(s) : NaN);

function Thinker({ sign, hue }: { sign: string; hue: string }) {
  return (
    <svg viewBox="0 0 60 70" aria-hidden="true">
      <g stroke="#2f2a24" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M8 70 Q8 48 30 48 Q52 48 52 70 Z" fill={hue} />
        <circle cx="30" cy="28" r="17" fill="#ffe0bd" />
        <circle cx="23" cy="28" r="5.5" fill="#fff" /><circle cx="37" cy="28" r="5.5" fill="#fff" /><path d="M28.5 28 h3" />
        <circle cx="23" cy="28" r="1.8" fill="#2f2a24" stroke="none" /><circle cx="37" cy="28" r="1.8" fill="#2f2a24" stroke="none" />
        <path d="M25 38 q5 3 10 0" fill="none" strokeWidth="2.4" />
        <text x="30" y="65" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff" stroke="none">{sign}</text>
      </g>
    </svg>
  );
}

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function SumScene({ onResult, onDone }: Props) {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [pad, setPad] = useState('');
  const [out, setOut] = useState<{ won: boolean; breaks: number } | null>(null);

  const x = num(a), y = num(b), n = num(pad);
  const ok = spValid(x, y);
  const sums = Number.isNaN(n) ? [] : sumSplits(n), prods = Number.isNaN(n) ? [] : productPairs(n);

  const answer = () => {
    if (!ok || out?.won) return;
    const v = spJudge(x, y);
    onResult(v.won);
    if (v.won) sfx.win(); else sfx.lose();
    setOut(v);
  };
  const edit = (set: (s: string) => void) => (s: string) => { set(s.replace(/\D/g, '').slice(0, 4)); if (!out?.won) setOut(null); };

  const cap = out ? (out.won ? `${Math.min(x, y)} and ${Math.max(x, y)}. cracked it!` : BROKE[out.breaks])
    : a && b && !ok ? 'two different numbers, each above 1, adding to 100 or less' : '';

  return (
    <>
      <div className="scene skin-chalk">
        <div className="pair" aria-hidden="true">
          <span className="who"><Thinker sign="+" hue="#ff9f43" /><b>Sam</b><small>knows the sum</small></span>
          <span className="who"><Thinker sign="×" hue="#9b6bd0" /><b>Pat</b><small>knows the product</small></span>
        </div>
        <div className="slate">
          <label className="padin">scratch pad
            <input inputMode="numeric" value={pad} onChange={(e) => setPad(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="any number" aria-label="Scratch pad: a number to take apart" />
          </label>
          <div className="ways" role="status" aria-live="polite">
            {Number.isNaN(n) ? <p className="hush">a number goes in, every way to make it comes out</p> : (
              <>
                <p><b>as a sum</b>{sums.length ? sums.map(([p, q]) => <span key={p}>{p}+{q}</span>) : <i>no way</i>}</p>
                <p><b>as a product</b>{prods.length ? prods.map(([p, q]) => <span key={p}>{p}×{q}</span>) : <i>no way</i>}</p>
              </>
            )}
          </div>
        </div>
        <div className={`answer${out ? (out.won ? ' right' : ' wrong') : ''}`}>
          <input inputMode="numeric" value={a} onChange={(e) => edit(setA)(e.target.value)} disabled={out?.won} aria-label="The first number" placeholder="?" />
          <b aria-hidden="true">and</b>
          <input inputMode="numeric" value={b} onChange={(e) => edit(setB)(e.target.value)} disabled={out?.won} aria-label="The second number" placeholder="?" />
        </div>
        <div className={`cap wrap${cap ? ' on' : ''}${out ? (out.won ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap}</div>
      </div>
      <div className="deck">
        {out?.won ? (
          <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
        ) : (
          <button className="act big" onClick={answer} disabled={!ok || out !== null}><span className="ico" aria-hidden="true">✎</span>{ok ? `the numbers are ${x} and ${y}` : 'chalk up two numbers'}</button>
        )}
      </div>
    </>
  );
}
