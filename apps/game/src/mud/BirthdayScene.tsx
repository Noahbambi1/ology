import { useState } from 'react';
import { birthdayJudge, type BirthdayDeal } from '@ology/core';
import { sfx } from './sound.js';

/**
 * Cheryl's birthday, staged as her party invitation: ten date cards under the bunting,
 * with Albert (who was told the month) and Bernard (who was told the day) either side.
 * Tapping a card strikes it out or brings it back: that is the player's pencil, and the
 * game never strikes anything itself. To answer, name the day and tap one card.
 */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const dateName = (c: { m: number; d: number }) => `${MONTHS[c.m]} ${c.d}`;

function Friend({ hue, hair }: { hue: string; hair: string }) {
  return (
    <svg viewBox="0 0 60 70" aria-hidden="true">
      <g stroke="#2f2a24" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M10 70 Q10 50 30 50 Q50 50 50 70 Z" fill={hue} />
        <circle cx="30" cy="30" r="18" fill="#ffe0bd" />
        <path d="M12 26 Q14 8 30 8 Q46 8 48 26 Q38 16 30 18 Q22 16 12 26 Z" fill={hair} />
        <circle cx="23" cy="32" r="2.5" fill="#2f2a24" stroke="none" /><circle cx="37" cy="32" r="2.5" fill="#2f2a24" stroke="none" />
        <path d="M24 40 q6 4 12 0" fill="none" strokeWidth="2.6" />
      </g>
    </svg>
  );
}

interface Props { puzzle: BirthdayDeal; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function BirthdayScene({ puzzle: deal, cracks, onResult, onAgain, onDone }: Props) {
  const [struck, setStruck] = useState<readonly boolean[]>(() => deal.dates.map(() => false));
  const [naming, setNaming] = useState(false);
  const [named, setNamed] = useState<number | null>(null);
  const [out, setOut] = useState<{ won: boolean; cracked: boolean } | null>(null);

  const months = [...new Set(deal.dates.map((c) => c.m))];

  const tap = (i: number) => {
    if (out) return;
    if (naming) { sfx.tap(); return setNamed(named === i ? null : i); }
    sfx.pop();
    setStruck(struck.map((v, k) => (k === i ? !v : v)));
  };

  const answer = () => {
    if (out || named === null) return;
    const v = birthdayJudge(deal, named);
    onResult(v.won);
    if (v.won) sfx.win(); else sfx.lose();
    setOut({ won: v.won, cracked: v.won && cracks });
  };

  const cap = out ? (out.cracked ? `${dateName(deal.dates[deal.answer])}. cracked it!` : out.won ? `${dateName(deal.dates[deal.answer])}. right` : `no. it was ${dateName(deal.dates[deal.answer])}`)
    : naming ? (named === null ? 'tap her birthday' : `${dateName(deal.dates[named])}?`) : 'tap a date to strike it out';

  return (
    <>
      <div className={`scene skin-party${naming ? ' naming' : ''}`}>
        <div className="bunting" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
        <div className="friends" aria-hidden="true">
          <span className="friend"><Friend hue="#4db5f0" hair="#2f2a24" /><b>Albert</b><small>knows the month</small></span>
          <span className="friend"><Friend hue="#58b84f" hair="#ff9f43" /><b>Bernard</b><small>knows the day</small></span>
        </div>
        <div className="invite" role="group" aria-label="The ten dates">
          {months.map((m) => (
            <div key={m} className="mrow">
              <b className="mname">{MONTHS[m]}</b>
              <div className="days">
                {deal.dates.map((c, i) => c.m !== m ? null : (
                  <button key={i} className={`day${struck[i] ? ' struck' : ''}${named === i ? ' sel' : ''}${out && i === deal.answer ? ' it' : ''}`} onClick={() => tap(i)} disabled={out !== null}
                    aria-pressed={naming ? named === i : struck[i]}
                    aria-label={`${dateName(c)}${struck[i] ? ', struck out' : ''}${out && i === deal.answer ? ': her birthday' : ''}`}>
                    <i aria-hidden="true" />{c.d}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className={`cap wrap on${out ? (out.won ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap}</div>
      </div>
      <div className="deck">
        {out ? (
          out.cracked
            ? <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
            : <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}><span className="ico" aria-hidden="true">{out.won ? '→' : '↺'}</span>{out.won ? 'another party' : 'again'}</button>
        ) : naming ? (
          <>
            <button className="act small" onClick={() => { sfx.tap(); setNaming(false); setNamed(null); }}><span className="ico" aria-hidden="true">✕</span>not yet</button>
            <button className="act step" onClick={answer} disabled={named === null}><span className="ico" aria-hidden="true">🎂</span>{named === null ? 'which day?' : `it is ${dateName(deal.dates[named])}`}</button>
          </>
        ) : (
          <>
            <button className="act small" onClick={() => { sfx.stay(); setStruck(deal.dates.map(() => false)); }} disabled={!struck.some(Boolean)} aria-label="Bring every date back"><span className="ico" aria-hidden="true">↺</span>clear</button>
            <button className="act step" onClick={() => { sfx.tap(); setNaming(true); }}><span className="ico" aria-hidden="true">🎂</span>name the day</button>
          </>
        )}
      </div>
    </>
  );
}
