import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LIGHTS_SIDE, SEND_LETTERS, censusJudge, josephusOrder, lightsPress, lightsSolved, sendJudge, type CensusDeal, type JosephusDeal } from '@ology/core';
import { sfx } from './sound.js';
import { UndoBtn } from './tools.js';

/**
 * Twelve lean scenes, built in the push to a hundred puzzles (14 Dec 2026). Each has its
 * own skin and works end to end; the polish pass comes after the hundredth. Shared bits
 * (the result deck, the timers) are at the top.
 */

export interface Props<T> { puzzle: T; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }
export type Out = { won: boolean; cracked: boolean } | null;
const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 80) : n);

export function Cap({ text, out }: { text: string; out?: { won: boolean } | null | 'lost' | 'cracked' }) {
  const tone = !out ? '' : out === 'cracked' || (typeof out === 'object' && out.won) ? ' good' : ' warn';
  return <div className={`cap wrap${text ? ' on' : ''}${tone}`} role="status" aria-live="polite">{text}</div>;
}
/** The deck after a result in a run of several: done when cracked, otherwise on to the next deal. */
function RunDeck({ out, next, onAgain, onDone }: { out: NonNullable<Out>; next: string; onAgain(): void; onDone(): void }) {
  return out.cracked
    ? <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
    : <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}><span className="ico" aria-hidden="true">{out.won ? '→' : '↺'}</span>{out.won ? next : 'again'}</button>;
}
export function useLater() {
  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => pending.current.forEach(clearTimeout), []);
  return (fn: () => void, t: number) => { pending.current.push(setTimeout(fn, ms(t))); };
}

// ---------- lights out ----------

export function LightsScene({ onResult, onDone }: Props<unknown>) {
  const [hist, setHist] = useState<boolean[][]>(() => [Array(LIGHTS_SIDE * LIGHTS_SIDE).fill(true)]);
  const [won, setWon] = useState(false);
  const g = hist[hist.length - 1];
  const press = (i: number) => {
    if (won) return;
    sfx.pop();
    const next = lightsPress(g, i);
    setHist([...hist, next]);
    if (lightsSolved(next)) { sfx.win(); onResult(true); setWon(true); }
  };
  const lit = g.filter(Boolean).length;
  return (
    <>
      <div className="scene skin-lamps">
        <div className="lit" role="status" aria-label={`${lit} lamps lit`}><b>{lit}</b> lit</div>
        <div className="lamps" role="group" aria-label="Twenty-five lamps">
          {g.map((on, i) => <button key={i} className={`lamp${on ? ' on' : ''}`} onClick={() => press(i)} disabled={won} aria-label={`Row ${Math.floor(i / LIGHTS_SIDE) + 1}, column ${(i % LIGHTS_SIDE) + 1}: ${on ? 'lit' : 'dark'}`} />)}
        </div>
        <Cap text={won ? 'every lamp is out. cracked it!' : hist.length === 1 ? 'tap a lamp' : ''} out={won ? 'cracked' : null} />
      </div>
      <div className="deck">
        {won ? <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button> : (
          <><UndoBtn onClick={() => { sfx.tap(); setHist(hist.slice(0, -1)); }} disabled={hist.length === 1} /><button className="act hold" onClick={() => { sfx.tap(); setHist([hist[0]]); }} disabled={hist.length === 1}><span className="ico" aria-hidden="true">↺</span>all lit again</button></>
        )}
      </div>
    </>
  );
}

// ---------- the census taker ----------

export function CensusScene({ puzzle: d, cracks, onResult, onDone }: Props<CensusDeal>) {
  const [ages, setAges] = useState(['', '', '']);
  const [out, setOut] = useState<{ won: boolean; cracked: boolean; breaks: number } | null>(null);
  const nums = ages.map((a) => (/^\d{1,3}$/.test(a) ? Number(a) : NaN)), ok = nums.every((n) => n >= 1);
  const answer = () => {
    const v = censusJudge(d, nums);
    onResult(v.won); if (v.won) sfx.win(); else sfx.lose();
    setOut({ won: v.won, cracked: v.won && cracks, breaks: v.breaks });
  };
  const cap = !out ? '' : out.won ? `${[...nums].sort((a, b) => a - b).join(', ')}. cracked it!`
    : out.breaks === 1 ? `those multiply to ${nums[0] * nums[1] * nums[2]}, not ${d.product}` : out.breaks === 2 ? 'then the house number alone would have told him' : `then there would be no one ${d.clue}`;
  return (
    <>
      <div className="scene skin-census">
        <div className="door" aria-hidden="true"><b>?</b><i /></div>
        <div className="facts" aria-hidden="true"><span>× = <b>{d.product}</b></span><span>+ = <b>next door</b></span><span>the <b>{d.clue}</b></span></div>
        <div className={`ages${out ? (out.won ? ' right' : ' wrong') : ''}`}>
          {ages.map((a, i) => <input key={i} inputMode="numeric" value={a} placeholder="?" disabled={out?.won} aria-label={`Age of daughter ${i + 1}`}
            onChange={(e) => { setAges(ages.map((x, k) => (k === i ? e.target.value.replace(/\D/g, '').slice(0, 3) : x))); if (!out?.won) setOut(null); }} />)}
        </div>
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {out?.won ? <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
          : <button className="act big step" onClick={answer} disabled={!ok || out !== null}><span className="ico" aria-hidden="true">✎</span>{ok ? `they are ${nums.join(', ')}` : 'three ages'}</button>}
      </div>
    </>
  );
}

// ---------- SEND + MORE = MONEY ----------

export function SendScene({ cracks, onResult, onDone }: Props<unknown>) {
  const [m, setM] = useState<Record<string, number>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [out, setOut] = useState<{ won: boolean; cracked: boolean; line: string } | null>(null);
  const locked = out?.won === true;
  const put = (v: number | null) => {
    if (!sel || locked) return;
    sfx.pop(); setOut(null);
    const next = { ...m }, holder = SEND_LETTERS.find((l) => m[l] === v);
    if (holder && v !== null) { if (m[sel] === undefined) delete next[holder]; else next[holder] = m[sel]; }
    if (v === null) delete next[sel]; else next[sel] = v;
    setM(next);
  };
  const full = SEND_LETTERS.every((l) => m[l] !== undefined);
  const check = () => {
    const v = sendJudge(m);
    onResult(v.won); if (v.won) sfx.win(); else sfx.lose();
    setSel(null);
    setOut({ won: v.won, cracked: v.won && cracks, line: v.won ? `${v.send} + ${v.more} = ${v.money}. cracked it!` : v.lead ? 'a number cannot start with a nought' : `${v.send} + ${v.more} makes ${v.send + v.more}, not ${v.money}` });
  };
  const word = (w: string) => (
    <div className="word" role="group" aria-label={w}>
      {[...w].map((l, i) => <button key={i} className={`ltr${sel === l ? ' sel' : ''}`} onClick={() => { sfx.tap(); setSel(sel === l ? null : l); }} disabled={locked} aria-label={`${l}: ${m[l] ?? 'no digit yet'}`}><b>{l}</b><i>{m[l] ?? ''}</i></button>)}
    </div>
  );
  return (
    <>
      <div className="scene skin-telegram">
        <div className="slip">{word('SEND')}<span className="plus" aria-hidden="true">+</span>{word('MORE')}<hr />{word('MONEY')}</div>
        {sel && !locked && (
          <div className="numpad ten" role="group" aria-label={`A digit for ${sel}`}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => <button key={v} className={m[sel] === v ? 'on' : SEND_LETTERS.some((l) => m[l] === v) ? 'taken' : ''} onClick={() => put(v)}>{v}</button>)}
            <button onClick={() => put(null)} disabled={m[sel] === undefined} aria-label={`No digit for ${sel}`}>✕</button>
          </div>
        )}
        <Cap text={out ? out.line : sel ? `which digit is ${sel}?` : full ? '' : Object.keys(m).length ? '' : 'tap a letter'} out={out} />
      </div>
      <div className="deck">
        {locked ? <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button> : (
          <><button className="act small" onClick={() => { sfx.stay(); setM({}); setOut(null); setSel(null); }} disabled={!Object.keys(m).length}><span className="ico" aria-hidden="true">↺</span>clear</button>
            <button className="act step" onClick={check} disabled={!full || out !== null}><span className="ico" aria-hidden="true">✓</span>{full ? 'send it' : `${SEND_LETTERS.filter((l) => m[l] === undefined).length} letters to go`}</button></>
        )}
      </div>
    </>
  );
}

// ---------- Josephus ----------

export function JosephusScene({ puzzle: d, cracks, onResult, onAgain, onDone }: Props<JosephusDeal>) {
  const [seat, setSeat] = useState<number | null>(null);
  const [gone, setGone] = useState<number[] | null>(null);
  const [out, setOut] = useState<Out>(null);
  const later = useLater();
  const begin = () => {
    if (seat === null || gone) return;
    sfx.sign();
    const order = josephusOrder(d);
    setGone([]);
    order.slice(0, -1).forEach((s, i) => later(() => { setGone(order.slice(0, i + 1)); if (s === seat) sfx.lose(); else sfx.tap(); }, 500 + i * 420));
    later(() => { const won = order[order.length - 1] === seat; onResult(won); if (won) sfx.win(); setOut({ won, cracked: won && cracks }); }, 500 + (order.length - 1) * 420 + 200);
  };
  const order = josephusOrder(d), last = order[order.length - 1];
  const cap = out ? (out.cracked ? `seat ${last} walks free. cracked it!` : out.won ? `seat ${last} walks free` : `seat ${last} walks free. you were in ${seat}`) : gone ? '' : seat === null ? 'tap the seat you want' : `seat ${seat}?`;
  return (
    <>
      <div className="scene skin-ring">
        <div className="ring" role="group" aria-label={`${d.n} seats in a ring`}>
          <b className="every" aria-hidden="true">every<br /><i>{d.k === 2 ? '2nd' : '3rd'}</i></b>
          {Array.from({ length: d.n }, (_, i) => {
            const n = i + 1, th = (2 * Math.PI * i) / d.n, out0 = gone?.includes(n);
            return <button key={n} className={`seat${seat === n ? ' mine' : ''}${out0 ? ' out' : ''}${out && n === last ? ' free' : ''}`} style={{ left: `${50 + 43 * Math.sin(th)}%`, top: `${50 - 43 * Math.cos(th)}%` }}
              onClick={() => { sfx.tap(); setSeat(n); }} disabled={gone !== null} aria-pressed={seat === n} aria-label={`Seat ${n}${n === 1 ? ', where the count starts' : ''}${out0 ? ', stepped out' : ''}`}>{n}</button>;
          })}
        </div>
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {out ? <RunDeck out={out} next="another ring" onAgain={onAgain} onDone={onDone} /> : (
          <button className="act big step" onClick={begin} disabled={seat === null || gone !== null}><span className="ico" aria-hidden="true">▶</span>{gone ? 'counting…' : seat === null ? 'choose a seat' : 'start the count'}</button>
        )}
      </div>
    </>
  );
}

/** A big letter, number or emoji as a card face, until each of these gets its own drawing. */
export const Glyph = ({ children }: { children: ReactNode }) => <span className="fit glyph" aria-hidden="true">{children}</span>;
