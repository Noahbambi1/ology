import { useState } from 'react';
import { WINE_BOTTLES, WINE_MICE, wineJudge, wineMorning, wineNoSips, type WineMorning } from '@ology/core';
import { sfx } from './sound.js';
import { EndDeck } from './tools.js';

/**
 * The poisoned wine, staged in the king's cellar. Pick a mouse, tap the bottles it sips
 * (each bottle wears a dot for every mouse that tastes it), then wait for morning and
 * tap the poisoned bottle.
 */

const HUES = ['#ff5d73', '#4db5f0', '#58b84f', '#ffb02e'];
const NAMES = ['red', 'blue', 'green', 'yellow'];

function Mouse({ hue, dead }: { hue: string; dead: boolean }) {
  return (
    <svg viewBox="0 0 64 56" aria-hidden="true">
      <g stroke="#2f2a24" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <circle cx="16" cy="14" r="11" fill={dead ? '#d8d0bb' : '#f3c9d3'} />
        <circle cx="48" cy="14" r="11" fill={dead ? '#d8d0bb' : '#f3c9d3'} />
        <path d="M10 30 Q10 12 32 12 Q54 12 54 30 Q54 50 32 52 Q10 50 10 30 Z" fill={dead ? '#c9c2b0' : '#e9e4dc'} />
        <path d="M14 40 Q32 48 50 40" fill="none" stroke={hue} strokeWidth="6" />
        {dead
          ? <path d="M21 25 l6 6 m0 -6 l-6 6 M37 25 l6 6 m0 -6 l-6 6" fill="none" />
          : <><circle cx="24" cy="28" r="2.6" fill="#2f2a24" stroke="none" /><circle cx="40" cy="28" r="2.6" fill="#2f2a24" stroke="none" /></>}
        <circle cx="32" cy="37" r="3" fill="#ff8fa0" />
      </g>
    </svg>
  );
}

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function WineScene({ onResult, onAgain, onDone }: Props) {
  const [sips, setSips] = useState<boolean[][]>(wineNoSips);
  const [mouse, setMouse] = useState(0);
  const [morning, setMorning] = useState<WineMorning | null>(null);
  const [named, setNamed] = useState<number | null>(null);
  const [poison, setPoison] = useState<number | null>(null);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const bottle = (b: number) => {
    if (done) return;
    if (morning) { sfx.tap(); return setNamed(named === b ? null : b); }
    sfx.pop();
    setSips((prev) => prev.map((row, m) => (m === mouse ? row.map((v, k) => (k === b ? !v : v)) : row)));
  };

  const sleep = () => {
    if (done || morning) return;
    sfx.night();
    setMorning(wineMorning(Math.random, sips));
  };

  const answer = () => {
    if (done || !morning || named === null) return;
    const v = wineJudge(morning, named);
    setPoison(v.poison);
    onResult(v.won);
    if (v.won) { sfx.win(); setCap({ text: `bottle ${named + 1}, and it could be no other. cracked it!`, good: true }); setDone('cracked'); }
    else { sfx.lose(); setCap({ text: `no. the poison was in bottle ${v.poison + 1}` }); setDone('lost'); }
  };

  const none = morning ? morning.dead.every((d) => !d) : false;
  const tip = !morning ? `tap the bottles the ${NAMES[mouse]} mouse sips`
    : named === null ? (none ? 'morning. every mouse lived. tap the poisoned bottle' : 'morning. tap the poisoned bottle') : `bottle ${named + 1}?`;

  return (
    <>
      <div className={`scene skin-wine${morning ? ' morning' : ''}`}>
        <div className="rack" role="group" aria-label="The bottles">
          {Array.from({ length: WINE_BOTTLES }, (_, b) => {
            const who = sips.map((row, m) => (row[b] ? m : -1)).filter((m) => m >= 0);
            return (
              <button key={b} className={`btl${named === b ? ' sel' : ''}${poison === b ? ' poison' : ''}`} onClick={() => bottle(b)} disabled={done !== null}
                aria-pressed={morning ? named === b : sips[mouse][b]}
                aria-label={`Bottle ${b + 1}${who.length ? `, sipped by the ${who.map((m) => NAMES[m]).join(', ')} mouse` : ', sipped by no mouse'}${poison === b ? ': the poison' : ''}`}>
                <svg viewBox="0 0 40 70" aria-hidden="true">
                  <path d="M15 4 H25 V22 Q34 28 34 38 V62 Q34 66 30 66 H10 Q6 66 6 62 V38 Q6 28 15 22 Z" fill="#7a2f52" stroke="#2f2a24" strokeWidth="3" strokeLinejoin="round" />
                  <rect x="9" y="40" width="22" height="16" rx="3" fill="#fff7e6" stroke="#2f2a24" strokeWidth="2.4" />
                  <path d="M14 3 H26" stroke="#2f2a24" strokeWidth="5" strokeLinecap="round" />
                </svg>
                <b>{b + 1}</b>
                <span className="dots" aria-hidden="true">{Array.from({ length: WINE_MICE }, (_, m) => <i key={m} style={{ background: sips[m][b] ? HUES[m] : undefined }} className={sips[m][b] ? 'on' : ''} />)}</span>
              </button>
            );
          })}
        </div>
        <div className="mice" role="group" aria-label="The mice">
          {Array.from({ length: WINE_MICE }, (_, m) => {
            const dead = morning?.dead[m] ?? false;
            return (
              <button key={m} className={`mouse${!morning && mouse === m ? ' sel' : ''}${dead ? ' dead' : ''}`} onClick={() => { if (!morning) { sfx.tap(); setMouse(m); } }} disabled={morning !== null}
                aria-pressed={!morning && mouse === m} style={{ ['--hue' as string]: HUES[m] }}
                aria-label={`The ${NAMES[m]} mouse${morning ? (dead ? ': dead' : ': alive') : `, sipping ${sips[m].filter(Boolean).length} bottles`}`}>
                <Mouse hue={HUES[m]} dead={dead} />
              </button>
            );
          })}
        </div>
        <div className={`cap wrap on${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap?.text ?? tip}</div>
      </div>
      <div className="deck">
        {done ? (
          <EndDeck done={done} onAgain={onAgain} onDone={onDone} />
        ) : morning ? (
          <button className="act big step" onClick={answer} disabled={named === null}><span className="ico" aria-hidden="true">☠</span>{named === null ? 'which bottle?' : `it is bottle ${named + 1}`}</button>
        ) : (
          <>
            <button className="act small" onClick={() => { sfx.stay(); setSips(wineNoSips()); }} disabled={sips.every((r) => r.every((v) => !v))} aria-label="Clear every sip"><span className="ico" aria-hidden="true">↺</span>clear</button>
            <button className="act hold" onClick={sleep}><span className="ico" aria-hidden="true">🌙</span>wait till morning</button>
          </>
        )}
      </div>
    </>
  );
}
