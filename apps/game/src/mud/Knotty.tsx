import { useState, type CSSProperties } from 'react';
import {
  CHOMP_COLS, CHOMP_ROWS, CHOMP_START, GUARD_QUEENS, LANGFORD_N, LANGFORD_START,
  chompBite, chompOnlyPoison, chompReply, coconutJudge, coconutNight, langfordLift, langfordPlace, langfordSolved, queensCover,
  type Bar, type Row,
} from '@ology/core';
import { Cap, useLater, type Props } from './BatchA.js';
import { sfx } from './sound.js';
import { EndDeck } from './tools.js';

/**
 * Four stage-4 puzzles, first built lean and given their own scenes in the hardening
 * pass: the chocolate bar (chomp), the block shelf (Langford's pairs), the queens' board
 * (five queens) and the beach at night (the monkey and the coconuts).
 */

const INK = '#2f2a24';
type End = 'lost' | 'cracked' | null;
const Done = ({ onDone }: { onDone(): void }) => <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>;

// ---------- chomp: the chocolate bar ----------

function Mouse() {
  return (
    <svg viewBox="0 0 90 70" aria-hidden="true">
      <g stroke={INK} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
        <circle cx="20" cy="20" r="15" fill="#c9cbd6" /><circle cx="20" cy="20" r="7" fill="#ffb3c1" stroke="none" />
        <circle cx="70" cy="20" r="15" fill="#c9cbd6" /><circle cx="70" cy="20" r="7" fill="#ffb3c1" stroke="none" />
        <path d="M16 40 Q16 18 45 18 Q74 18 74 40 Q70 60 45 66 Q20 60 16 40 Z" fill="#dfe1ea" />
        <ellipse cx="45" cy="56" rx="5" ry="4" fill="#ff8a9c" />
        <circle cx="34" cy="40" r="3.2" fill={INK} stroke="none" /><circle cx="56" cy="40" r="3.2" fill={INK} stroke="none" />
        <path d="M24 54 H8 M26 59 L10 64 M66 54 H82 M64 59 L80 64" strokeWidth="2.2" />
      </g>
    </svg>
  );
}
const Skull = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true"><g stroke={INK} strokeWidth="3" strokeLinejoin="round"><path d="M6 19 Q6 5 20 5 Q34 5 34 19 Q34 26 29 28 V34 H11 V28 Q6 26 6 19 Z" fill="#fffdf4" /><circle cx="14" cy="19" r="3.6" fill={INK} stroke="none" /><circle cx="26" cy="19" r="3.6" fill={INK} stroke="none" /><path d="M17 34 V29 M23 34 V29" strokeWidth="2.2" /></g></svg>
);
export const ChompFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 70 56"><g stroke={INK} strokeWidth="3" strokeLinejoin="round">{[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (r === 2 && c > 1) || (r === 1 && c > 2) ? null : <rect key={`${r}${c}`} x={4 + c * 16} y={4 + r * 16} width="14" height="14" rx="3" fill={r === 0 && c === 0 ? '#58b84f' : '#8a5230'} />))}</g></svg>
  </span>
);

export function ChompScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [bar, setBar] = useState<Bar>(CHOMP_START);
  const [who, setWho] = useState<Record<number, 'me' | 'mouse'>>({});
  const [busy, setBusy] = useState(false);
  const [nibs, setNibs] = useState(0);
  const [said, setSaid] = useState('you bite first');
  const [done, setDone] = useState<End>(null);
  const later = useLater();
  const mark = (was: Bar, now: Bar, by: 'me' | 'mouse', w: Record<number, 'me' | 'mouse'>) => {
    const next = { ...w };
    for (let r = 0; r < CHOMP_ROWS; r++) for (let c = now[r]; c < was[r]; c++) next[r * CHOMP_COLS + c] = by;
    return next;
  };
  const bite = (r: number, c: number) => {
    if (busy || done || c >= bar[r]) return;
    if (r === 0 && c === 0) {
      if (!chompOnlyPoison(bar)) return sfx.stay();
      sfx.lose(); onResult(false); setWho(mark(bar, [0, 0, 0, 0], 'me', who)); setBar([0, 0, 0, 0]); setSaid('only the poisoned square was left for you'); return setDone('lost');
    }
    sfx.pop();
    const mine = chompBite(bar, r, c), w1 = mark(bar, mine, 'me', who);
    setBar(mine); setWho(w1); setBusy(true); setSaid('');
    later(() => {
      const reply = chompReply(mine);
      setBusy(false);
      if (!reply) { sfx.win(); onResult(true); setSaid('the mouse is left with the poison. cracked it!'); return setDone('cracked'); }
      sfx.step();
      const theirs = chompBite(mine, reply[0], reply[1]);
      setBar(theirs); setWho(mark(mine, theirs, 'mouse', w1)); setNibs((n) => n + 1);
      setSaid(chompOnlyPoison(theirs) ? 'the mouse leaves you the poisoned square' : 'the mouse takes a bite');
    }, 800);
  };
  return (
    <>
      <div className="scene skin-choc">
        <span key={nibs} className={`kmouse${nibs ? ' nib' : ''}${done === 'cracked' ? ' sick' : ''}`} aria-hidden="true"><Mouse /></span>
        <div className="kwrap">
          <div className="kbar" style={{ gridTemplateColumns: `repeat(${CHOMP_COLS}, minmax(0, 1fr))` }} role="group" aria-label="The bar of chocolate">
            {Array.from({ length: CHOMP_ROWS * CHOMP_COLS }, (_, i) => {
              const r = Math.floor(i / CHOMP_COLS), c = i % CHOMP_COLS, here = c < bar[r], bad = r === 0 && c === 0;
              return <button key={i} className={`kchoc${here ? '' : ` gone ${who[i] ?? 'me'}`}${bad ? ' poison' : ''}`} disabled={!here || busy || done !== null} onClick={() => bite(r, c)}
                aria-label={`Row ${r + 1}, column ${c + 1}: ${here ? (bad ? 'the poisoned square' : 'chocolate') : 'eaten'}`}>{bad && <Skull />}</button>;
            })}
          </div>
        </div>
        <Cap text={said} out={done} />
      </div>
      <div className="deck">{done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} /> : <button className="act hold" onClick={() => { sfx.tap(); onAgain(); }} disabled={busy || bar === CHOMP_START}><span className="ico" aria-hidden="true">↺</span>start again</button>}</div>
    </>
  );
}

// ---------- Langford's pairs: the block shelf ----------

const BLOCK = ['#ff5d73', '#ffd23f', '#58b84f', '#4db5f0', '#9b6bd0', '#ff9f43', '#3fc8b4'];
export const LangfordFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 76 56"><g stroke={INK} strokeWidth="3" strokeLinejoin="round"><path d="M14 22 Q38 -6 62 22" fill="none" stroke="#ff5d73" strokeLinecap="round" />{[['#ff5d73', '1'], ['#ffd23f', '2'], ['#ff5d73', '1']].map(([f, t], i) => <g key={i}><rect x={4 + i * 24} y="24" width="20" height="26" rx="5" fill={f} /><text x={14 + i * 24} y="43" textAnchor="middle" fontSize="15" fontWeight="700" fill={INK} stroke="none" fontFamily="inherit">{t}</text></g>)}</g></svg>
  </span>
);

export function LangfordScene({ onResult, onDone }: Props<unknown>) {
  const [row, setRow] = useState<Row>(LANGFORD_START);
  const [k, setK] = useState<number | null>(null);
  const [nope, setNope] = useState(0);
  const won = langfordSolved(row);
  const place = (i: number) => {
    if (won) return;
    if (row[i] !== null) { sfx.tap(); const v = row[i] as number; setRow(langfordLift(row, v)); return setK(v); }
    if (k === null) return sfx.stay();
    const next = langfordPlace(row, k, i);
    if (next === row) { setNope((n) => n + 1); return sfx.stay(); }
    sfx.pop(); setRow(next); setK(null);
    if (langfordSolved(next)) { sfx.win(); onResult(true); }
  };
  const n = row.length, cap = won ? 'every pair fits. cracked it!' : k !== null ? `where does the left ${k} go?` : row.every((v) => v === null) ? 'pick a number' : '';
  return (
    <>
      <div className="scene skin-shelf">
        <div key={nope} className={`krack${nope ? ' nope' : ''}${won ? ' glad' : ''}`}>
          <svg className="karcs" viewBox={`0 0 ${n * 10} 40`} preserveAspectRatio="none" aria-hidden="true">
            {Array.from({ length: LANGFORD_N }, (_, j) => j + 1).map((v) => { const a = row.indexOf(v); if (a < 0) return null; const b = a + v + 1, h = 8 + v * 4.4; return <path key={v} d={`M${a * 10 + 5} 40 C${a * 10 + 5} ${40 - h} ${b * 10 + 5} ${40 - h} ${b * 10 + 5} 40`} stroke={BLOCK[v - 1]} />; })}
          </svg>
          <div className="kslots" role="group" aria-label="Fourteen places in a row">
            {row.map((v, i) => <button key={v ? `${i}-${v}` : i} className={`kslot${v ? ' full' : ''}`} style={v ? { background: BLOCK[v - 1] } : undefined} onClick={() => place(i)} disabled={won} aria-label={`Place ${i + 1}: ${v ?? 'empty'}`}>{v}</button>)}
          </div>
        </div>
        <div className={`ktray${won ? ' off' : ''}`} role="group" aria-label="Pairs still to place" aria-hidden={won}>
          {Array.from({ length: LANGFORD_N }, (_, i) => i + 1).map((v) => <button key={v} className={k === v ? 'sel' : ''} style={{ '--b': BLOCK[v - 1] } as CSSProperties} disabled={won || row.includes(v)} onClick={() => { sfx.tap(); setK(k === v ? null : v); }} aria-pressed={k === v} aria-label={`The two ${v}s`}><b>{v}</b><b>{v}</b></button>)}
        </div>
        <Cap text={cap} out={won ? 'cracked' : null} />
      </div>
      <div className="deck">
        {won ? <Done onDone={onDone} /> : <button className="act hold" onClick={() => { sfx.stay(); setRow(LANGFORD_START); setK(null); }} disabled={row.every((v) => v === null)}><span className="ico" aria-hidden="true">↺</span>clear the row</button>}
      </div>
    </>
  );
}

// ---------- five queens: the guarded board ----------

const Crown = ({ dim }: { dim?: boolean }) => (
  <svg viewBox="0 0 60 56" aria-hidden="true" opacity={dim ? 0.25 : 1}><g stroke={INK} strokeWidth="3.4" strokeLinejoin="round"><path d="M10 40 L5 14 L19 26 L30 6 L41 26 L55 14 L50 40 Z" fill="#ffd23f" /><rect x="8" y="40" width="44" height="11" rx="4" fill="#ff9f43" /><circle cx="30" cy="31" r="4" fill="#ff5d73" /></g></svg>
);
export const GuardFace = () => <span className="fit" aria-hidden="true"><svg viewBox="0 0 70 60"><g stroke={INK} strokeWidth="3" strokeLinejoin="round"><rect x="3" y="26" width="64" height="30" rx="5" fill="#fffdf4" /><path d="M19 26 V56 M35 26 V56 M51 26 V56 M3 41 H67" /><rect x="3" y="26" width="16" height="15" fill="#9be26b" /><rect x="35" y="41" width="16" height="15" fill="#9be26b" /><path d="M22 22 L19 6 L28 13 L35 2 L42 13 L51 6 L48 22 Z" fill="#ffd23f" /></g></svg></span>;

export function GuardScene({ onResult, onDone }: Props<unknown>) {
  const [qs, setQs] = useState<number[]>([]);
  const cover = queensCover(qs), free = cover.filter((c) => !c).length, won = free === 0;
  const tap = (i: number) => {
    if (won) return;
    if (qs.includes(i)) { sfx.tap(); return setQs(qs.filter((q) => q !== i)); }
    if (qs.length >= GUARD_QUEENS) return sfx.stay();
    sfx.pop();
    const next = [...qs, i];
    setQs(next);
    if (queensCover(next).every(Boolean)) { sfx.win(); onResult(true); }
  };
  const hand = GUARD_QUEENS - qs.length;
  const cap = won ? 'not a square unguarded. cracked it!' : qs.length === 0 ? 'tap a square to put a queen on it' : qs.length === GUARD_QUEENS ? `${free} ${free === 1 ? 'square is' : 'squares are'} still safe from them` : '';
  return (
    <>
      <div className="scene skin-watch">
        <div className="khand" role="status" aria-label={`${hand} ${hand === 1 ? 'queen' : 'queens'} in hand`}>{Array.from({ length: GUARD_QUEENS }, (_, i) => <Crown key={i} dim={i >= hand} />)}</div>
        <div className={`kboard${won ? ' glad' : ''}`} role="group" aria-label="The chessboard">
          {cover.map((hit, i) => <button key={i} className={`ksq${(Math.floor(i / 8) + i) % 2 ? ' dark' : ''}${hit ? ' hit' : ''}`} onClick={() => tap(i)} disabled={won}
            aria-label={`Row ${Math.floor(i / 8) + 1}, column ${(i % 8) + 1}: ${qs.includes(i) ? 'a queen' : hit ? 'guarded' : 'not guarded'}`}>{qs.includes(i) && <span className="kqueen"><Crown /></span>}</button>)}
        </div>
        <Cap text={cap} out={won ? 'cracked' : null} />
      </div>
      <div className="deck">
        {won ? <Done onDone={onDone} /> : <button className="act hold" onClick={() => { sfx.stay(); setQs([]); }} disabled={!qs.length}><span className="ico" aria-hidden="true">↺</span>clear the board</button>}
      </div>
    </>
  );
}

// ---------- the monkey and the coconuts: the beach at night ----------

const Nut = ({ x, y, r = 9 }: { x: number; y: number; r?: number }) => <g><circle cx={x} cy={y} r={r} fill="#8a5230" /><circle cx={x - r * 0.3} cy={y - r * 0.25} r={r * 0.14} fill={INK} stroke="none" /><circle cx={x + r * 0.2} cy={y - r * 0.35} r={r * 0.14} fill={INK} stroke="none" /><circle cx={x} cy={y + r * 0.1} r={r * 0.14} fill={INK} stroke="none" /></g>;
function Monkey() {
  return (
    <svg viewBox="0 0 90 80" aria-hidden="true">
      <g stroke={INK} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
        <circle cx="14" cy="36" r="11" fill="#a86a42" /><circle cx="76" cy="36" r="11" fill="#a86a42" />
        <circle cx="45" cy="38" r="30" fill="#a86a42" />
        <path d="M24 40 Q24 22 36 24 Q45 28 54 24 Q66 22 66 40 Q66 62 45 62 Q24 62 24 40 Z" fill="#ffd9b8" />
        <circle cx="36" cy="38" r="3.2" fill={INK} stroke="none" /><circle cx="54" cy="38" r="3.2" fill={INK} stroke="none" /><path d="M36 50 q9 7 18 0" fill="none" />
      </g>
    </svg>
  );
}
export const CoconutFace = () => <span className="fit" aria-hidden="true"><svg viewBox="0 0 70 56"><g stroke={INK} strokeWidth="3"><Nut x={18} y={40} r={12} /><Nut x={50} y={40} r={12} /><Nut x={34} y={20} r={12} /></g></svg></span>;

const NTH = ['first', 'second', 'third', 'fourth', 'fifth'];
const CAPS = ['#ff5d73', '#4db5f0', '#58b84f', '#ffd23f', '#9b6bd0'];
export function CoconutScene({ cracks, onResult, onDone }: Props<unknown>) {
  const [typed, setTyped] = useState('');
  const [out, setOut] = useState<{ won: boolean; cracked: boolean; n: number } | null>(null);
  const n = /^\d{1,6}$/.test(typed) ? Number(typed) : 0;
  const count = () => {
    const v = coconutJudge(n);
    onResult(v.won); if (v.won) sfx.win(); else sfx.lose();
    setOut({ won: v.won, cracked: v.won && cracks, n });
  };
  const night = out ? coconutNight(out.n) : null;
  const cap = !out || !night ? '' : out.won ? 'the smallest pile there is. cracked it!' : night.stuck < 0 ? 'that pile works. so does a smaller one'
    : night.stuck === 5 ? `in the morning ${night.found[5]} are left, and that will not share by five` : `the ${NTH[night.stuck]} sailor finds ${night.found[night.stuck]}: one for the monkey, and the rest will not share by five`;
  return (
    <>
      <div className={`scene skin-beach${out?.won ? ' dawn' : ''}`}>
        <i className="kmoon" aria-hidden="true" />
        <div className="kcamp" aria-hidden={!night}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const f = night && i < night.found.length ? night.found[i] : null, bad = night?.stuck === i;
            return (
              <span key={f === null ? i : `${i}-${out?.n}`} className={`ksailor${f === null ? '' : ' up'}${bad ? ' bad' : ''}${i === 5 ? ' morn' : ''}`} style={{ '--c': CAPS[i % 5], '--i': i } as CSSProperties}>
                <b>{f ?? ''}</b><i />
              </span>
            );
          })}
        </div>
        <div className="kpile">
          <span className="kmonkey" aria-hidden="true"><Monkey /></span>
          <svg className="knuts" viewBox="0 0 110 60" aria-hidden="true"><g stroke={INK} strokeWidth="3"><Nut x={20} y={46} r={12} /><Nut x={46} y={46} r={12} /><Nut x={72} y={46} r={12} /><Nut x={96} y={48} r={10} /><Nut x={33} y={26} r={12} /><Nut x={59} y={26} r={12} /><Nut x={46} y={9} r={10} /></g></svg>
          <input inputMode="numeric" value={typed} placeholder="?" disabled={out?.won} aria-label="How many coconuts in the pile"
            onChange={(e) => { setTyped(e.target.value.replace(/\D/g, '').slice(0, 6)); if (!out?.won) setOut(null); }} />
        </div>
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {out?.won ? <Done onDone={onDone} /> : <button className="act big step" onClick={count} disabled={n < 1 || out !== null}><span className="ico" aria-hidden="true">🥥</span>{n < 1 ? 'how many?' : `${n} coconuts`}</button>}
      </div>
    </>
  );
}
