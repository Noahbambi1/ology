import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  DECANT_CAPS, DECANT_LIMIT, DECANT_START, GUARINI_LIMIT, GUARINI_START, LIGHTS_SIDE, NIM_START, SEND_LETTERS,
  casketsFits, censusJudge, decantPour, decantSolved, guariniJumps, guariniMove, guariniSolved,
  josephusOrder, lightsPress, lightsSolved, loshuJudge, loshuSums, nimReply, sendJudge,
  type CasketsDeal, type CensusDeal, type JosephusDeal, type Knightly,
} from '@ology/core';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn } from './tools.js';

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

// ---------- nim ----------

const ROWS = ['top', 'middle', 'bottom'];
export function NimScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [heaps, setHeaps] = useState<readonly number[]>(NIM_START);
  const [sel, setSel] = useState<{ heap: number; n: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('you go first');
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const later = useLater();
  const take = () => {
    if (!sel || busy || done) return;
    sfx.pop();
    const mine = heaps.map((v, i) => (i === sel.heap ? v - sel.n : v));
    setHeaps(mine); setSel(null);
    if (mine.every((v) => v === 0)) { sfx.win(); onResult(true); setSaid('you took the last match. cracked it!'); return setDone('cracked'); }
    setBusy(true); setSaid('');
    later(() => {
      const [heap, n] = nimReply(mine);
      const theirs = mine.map((v, i) => (i === heap ? v - n : v));
      sfx.step();
      setHeaps(theirs); setBusy(false);
      const line = `the fox takes ${n} from the ${ROWS[heap]} row`;
      if (theirs.every((v) => v === 0)) { sfx.lose(); onResult(false); setSaid(`${line}: the last match`); setDone('lost'); }
      else setSaid(line);
    }, 800);
  };
  return (
    <>
      <div className="scene skin-nim">
        <div className="fox" aria-hidden="true">🦊</div>
        <div className="heaps">
          {NIM_START.map((full, h) => (
            <div key={h} className="heap" role="group" aria-label={`The ${ROWS[h]} row: ${heaps[h]} matches`}>
              {Array.from({ length: full }, (_, j) => {
                const here = j < heaps[h], picked = sel?.heap === h && j >= heaps[h] - sel.n && here;
                return <button key={j} className={`match${here ? '' : ' gone'}${picked ? ' picked' : ''}`} disabled={!here || busy || done !== null}
                  onClick={() => { sfx.tap(); setSel({ heap: h, n: heaps[h] - j }); }} aria-label={`Take ${heaps[h] - j} from the ${ROWS[h]} row`} />;
              })}
            </div>
          ))}
        </div>
        <Cap text={sel && !done ? `${sel.n} from the ${ROWS[sel.heap]} row?` : said} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} /> : (
          <button className="act big step" onClick={take} disabled={!sel || busy}><span className="ico" aria-hidden="true">✋</span>{sel ? `take ${sel.n}` : 'tap a match'}</button>
        )}
      </div>
    </>
  );
}

// ---------- the magic square ----------

export function LoshuScene({ cracks, onResult, onDone }: Props<unknown>) {
  const [g, setG] = useState<(number | null)[]>(() => Array(9).fill(null));
  const [sel, setSel] = useState<number | null>(null);
  const [out, setOut] = useState<{ won: boolean; cracked: boolean; off: number } | null>(null);
  const locked = out?.won === true;
  const put = (v: number | null) => {
    if (sel === null || locked) return;
    sfx.pop(); setOut(null);
    const next = [...g], from = v === null ? -1 : g.indexOf(v);
    if (from >= 0) next[from] = g[sel];
    next[sel] = v;
    setG(next);
  };
  const sums = loshuSums(g), full = g.every((v) => v !== null);
  const check = () => {
    const v = loshuJudge(g);
    onResult(v.won); if (v.won) sfx.win(); else sfx.lose();
    setSel(null); setOut({ won: v.won, cracked: v.won && cracks, off: v.off });
  };
  const cap = out ? (out.won ? `every line makes ${sums[0]}. cracked it!` : 'the lines do not all match') : sel !== null ? 'which number?' : full ? '' : g.every((v) => v === null) ? 'tap a square' : '';
  return (
    <>
      <div className="scene skin-loshu">
        <div className="shell">
          <div className="sq9" role="group" aria-label="The square">
            {g.map((v, i) => <button key={i} className={`cell${sel === i ? ' sel' : ''}`} onClick={() => { sfx.tap(); setSel(sel === i ? null : i); }} disabled={locked} aria-pressed={sel === i}
              aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${v ?? 'empty'}`}>{v}</button>)}
          </div>
          <div className="rowsums" aria-label="Row totals">{[0, 1, 2].map((r) => <b key={r}>{sums[r] ?? ''}</b>)}</div>
          <div className="colsums" aria-label="Column totals">{[3, 4, 5].map((c) => <b key={c}>{sums[c] ?? ''}</b>)}<b className="diag">{sums[6] ?? ''}</b></div>
          <b className="diag2" aria-label="The other diagonal">{sums[7] ?? ''}</b>
        </div>
        {sel !== null && !locked && (
          <div className="numpad" role="group" aria-label="Numbers">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => <button key={v} className={g[sel] === v ? 'on' : g.includes(v) ? 'taken' : ''} onClick={() => put(v)}>{v}</button>)}
            <button onClick={() => put(null)} disabled={g[sel] === null} aria-label="Empty this square">✕</button>
          </div>
        )}
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {locked ? <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button> : (
          <><button className="act small" onClick={() => { sfx.stay(); setG(Array(9).fill(null)); setOut(null); setSel(null); }} disabled={g.every((v) => v === null)}><span className="ico" aria-hidden="true">↺</span>clear</button>
            <button className="act step" onClick={check} disabled={!full || out !== null}><span className="ico" aria-hidden="true">✓</span>{full ? 'that is it' : `${g.filter((v) => v === null).length} to fill`}</button></>
        )}
      </div>
    </>
  );
}

// ---------- the three jugs ----------

export function DecantScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [hist, setHist] = useState<(readonly number[])[]>([DECANT_START]);
  const [from, setFrom] = useState<number | null>(null);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const s = hist[hist.length - 1], used = hist.length - 1;
  const tap = (i: number) => {
    if (done) return;
    if (from === null) { if (s[i] === 0) return sfx.stay(); sfx.tap(); return setFrom(i); }
    if (from === i) { sfx.tap(); return setFrom(null); }
    const next = decantPour(s, from, i);
    setFrom(null);
    if (next === s) return sfx.stay();
    sfx.step();
    setHist([...hist, next]);
    if (decantSolved(next)) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (used + 1 >= DECANT_LIMIT) { sfx.lose(); onResult(false); setDone('lost'); }
  };
  const back = () => { if (hist.length > 1) { sfx.tap(); setHist(hist.slice(0, -1)); setDone(null); setFrom(null); } };
  const cap = done === 'cracked' ? 'four and four. cracked it!' : done === 'lost' ? 'the innkeeper has lost patience' : from !== null ? 'pour it into which jug?' : used === 0 ? 'tap a jug to pour from' : '';
  return (
    <>
      <div className="scene skin-tavern">
        <div className="pours" role="status" aria-label={`${DECANT_LIMIT - used} pours left`}>{Array.from({ length: DECANT_LIMIT }, (_, i) => <i key={i} className={i < DECANT_LIMIT - used ? 'on' : ''} />)}</div>
        <div className="jugs" role="group" aria-label="Three jugs">
          {s.map((v, i) => (
            <button key={i} className={`jug${from === i ? ' sel' : ''}`} style={{ height: `${70 + DECANT_CAPS[i] * 22}px` }} onClick={() => tap(i)} disabled={done !== null}
              aria-label={`The ${DECANT_CAPS[i]} pint jug: holds ${v}${from === i ? ', pouring from this one' : ''}`}>
              <i style={{ height: `${(v / DECANT_CAPS[i]) * 100}%` }} /><b>{v}</b><small>of {DECANT_CAPS[i]}</small>
            </button>
          ))}
        </div>
        <Cap text={cap} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={back} /> : (
          <><UndoBtn onClick={back} disabled={used === 0} /><button className="act hold" onClick={() => { sfx.tap(); onAgain(); }} disabled={used === 0}><span className="ico" aria-hidden="true">↺</span>start again</button></>
        )}
      </div>
    </>
  );
}

// ---------- Guarini's knights ----------

export function Horse({ white }: { white: boolean }) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <g stroke="#2f2a24" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M14 54 H46 V48 Q46 44 42 43 Q46 22 34 12 L33 5 L27 10 Q13 14 9 31 L15 36 L24 30 Q25 37 17 43 Q14 44 14 48 Z" fill={white ? '#fff7e6' : '#4a4458'} />
        <circle cx="24" cy="21" r="2.6" fill={white ? '#2f2a24' : '#fff'} stroke="none" />
      </g>
    </svg>
  );
}

export function GuariniScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [hist, setHist] = useState<(readonly Knightly[])[]>([GUARINI_START]);
  const [from, setFrom] = useState<number | null>(null);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const b = hist[hist.length - 1], used = hist.length - 1;
  const open = from === null ? [] : guariniJumps(from).filter((t) => !b[t]);
  const tap = (i: number) => {
    if (done) return;
    if (b[i]) { sfx.tap(); return setFrom(from === i ? null : i); }
    if (from === null) return;
    const next = guariniMove(b, from, i);
    if (next === b) return sfx.stay();
    sfx.step(); setFrom(null);
    setHist([...hist, next]);
    if (guariniSolved(next)) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (used + 1 >= GUARINI_LIMIT) { sfx.lose(); onResult(false); setDone('lost'); }
  };
  const back = () => { if (hist.length > 1) { sfx.tap(); setHist(hist.slice(0, -1)); setDone(null); setFrom(null); } };
  const cap = done === 'cracked' ? 'they have changed places. cracked it!' : done === 'lost' ? 'sixteen moves, and they are not home' : used === 0 && from === null ? 'tap a knight' : '';
  return (
    <>
      <div className="scene skin-guarini">
        <div className="movesleft" role="status" aria-label={`${GUARINI_LIMIT - used} moves left`}><b>{GUARINI_LIMIT - used}</b> moves left</div>
        <div className="sq9" role="group" aria-label="The board">
          {b.map((who, i) => (
            <button key={i} className={`cell${i % 2 ? ' dark' : ''}${from === i ? ' sel' : ''}${open.includes(i) ? ' can' : ''}`} onClick={() => tap(i)} disabled={done !== null}
              aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${who === 'W' ? 'a white knight' : who === 'B' ? 'a black knight' : open.includes(i) ? 'empty, the knight can jump here' : 'empty'}`}>
              {who && <Horse white={who === 'W'} />}
            </button>
          ))}
        </div>
        <Cap text={cap} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={back} /> : (
          <><UndoBtn onClick={back} disabled={used === 0} /><button className="act hold" onClick={() => { sfx.tap(); onAgain(); }} disabled={used === 0}><span className="ico" aria-hidden="true">↺</span>start again</button></>
        )}
      </div>
    </>
  );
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

// ---------- Portia's caskets ----------

const METAL = ['gold', 'silver', 'lead'];
const lid = (d: CasketsDeal, i: number) => `The portrait is ${d.says[i].not ? 'not ' : ''}in ${d.says[i].about === i ? 'this casket' : `the ${METAL[d.says[i].about]} casket`}.`;
export const portiaSays = (d: CasketsDeal): string => (d.truths === 'most1' ? 'At most one of the three lids tells the truth.' : d.truths === 0 ? 'Not one of the three lids tells the truth.' : d.truths === 1 ? 'Exactly one of the three lids tells the truth.' : 'Exactly two of the three lids tell the truth.');

export function CasketsScene({ puzzle: d, cracks, onResult, onAgain, onDone }: Props<CasketsDeal>) {
  const [pick, setPick] = useState<number | null>(null);
  const [out, setOut] = useState<Out>(null);
  const open = () => {
    if (pick === null || out) return;
    const won = casketsFits(d)[0] === pick;
    onResult(won); if (won) sfx.win(); else sfx.lose();
    setOut({ won, cracked: won && cracks });
  };
  const cap = !out ? '' : out.cracked ? 'the portrait! cracked it!' : out.won ? 'the portrait!' : `empty. she was in the ${METAL[d.answer]} one`;
  return (
    <>
      <div className="scene skin-caskets">
        <p className="rule">Portia: “{portiaSays(d)}”</p>
        <div className="three" role="group" aria-label="Three caskets">
          {[0, 1, 2].map((i) => (
            <button key={i} className={`casket m${i}${pick === i ? ' sel' : ''}${out && i === d.answer ? ' has' : ''}${out && pick === i && i !== d.answer ? ' empty' : ''}`} onClick={() => { sfx.tap(); setPick(i); }} disabled={out !== null} aria-pressed={pick === i}
              aria-label={`The ${METAL[i]} casket. Its lid says: ${lid(d, i)}${out && i === d.answer ? ' The portrait is inside.' : ''}`}>
              <b>{METAL[i]}</b><span>{lid(d, i)}</span>{out && i === d.answer && <i aria-hidden="true">👸</i>}
            </button>
          ))}
        </div>
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {out ? <RunDeck out={out} next="three more" onAgain={onAgain} onDone={onDone} /> : (
          <button className="act big step" onClick={open} disabled={pick === null}><span className="ico" aria-hidden="true">🗝</span>{pick === null ? 'choose a casket' : `open the ${METAL[pick]} one`}</button>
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
