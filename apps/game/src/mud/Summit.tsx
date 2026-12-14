import { useMemo, useState, type CSSProperties } from 'react';
import {
  CODE_COLOURS, CODE_LEN, CODE_LIMIT, REVE_LIMIT, REVE_START, TABLE_START, TABLE_TURNS, WYTHOFF_START,
  busJudge, codeAll, codeReply, reveMove, reveSolved, tableAfter, tableFeel, wythoffMoves, wythoffReply,
  type Code, type Pegs, type Reach, type TableSet,
} from '@ology/core';
import { Cap, useLater, type Props } from './BatchA.js';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn } from './tools.js';

/**
 * The five hardest lean puzzles, given their own scenes in the hardening pass: the dairy
 * (the Reve's puzzle), the lock (the code), the owl's board (the cornered queen), the bus
 * (Conway's wizards) and the dark room (the spinning table).
 */

const INK = '#2f2a24';
type End = 'lost' | 'cracked' | null;
const Done = ({ onDone }: { onDone(): void }) => <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>;
const Again = ({ onAgain, off }: { onAgain(): void; off: boolean }) => <button className="act hold" onClick={() => { sfx.tap(); onAgain(); }} disabled={off}><span className="ico" aria-hidden="true">↺</span>start again</button>;

// ---------- the Reve's puzzle: the dairy ----------

export const ReveFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 70 60"><g stroke={INK} strokeWidth="3" strokeLinejoin="round"><rect x="22" y="6" width="26" height="13" rx="5" fill="#ffe680" /><rect x="14" y="19" width="42" height="13" rx="5" fill="#ffd23f" /><rect x="6" y="32" width="58" height="13" rx="5" fill="#ffb93f" /><rect x="2" y="45" width="66" height="7" rx="3" fill="#b9814a" /><path d="M12 52 V59 M58 52 V59" strokeLinecap="round" /></g></svg>
  </span>
);

export function ReveScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [hist, setHist] = useState<{ p: Pegs; moved: number }[]>([{ p: REVE_START, moved: -1 }]);
  const [from, setFrom] = useState<number | null>(null);
  const [done, setDone] = useState<End>(null);
  const { p, moved } = hist[hist.length - 1], used = hist.length - 1;
  const tap = (i: number) => {
    if (done) return;
    if (from === null) { if (!p[i].length) return sfx.stay(); sfx.tap(); return setFrom(i); }
    if (from === i) { sfx.tap(); return setFrom(null); }
    const next = reveMove(p, from, i), disc = p[from][p[from].length - 1];
    setFrom(null);
    if (next === p) return sfx.stay();
    sfx.step(); setHist([...hist, { p: next, moved: disc }]);
    if (reveSolved(next)) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (used + 1 >= REVE_LIMIT) { sfx.lose(); onResult(false); setDone('lost'); }
  };
  const back = () => { if (hist.length > 1) { sfx.tap(); setHist(hist.slice(0, -1)); setDone(null); setFrom(null); } };
  const cap = done === 'cracked' ? 'all six, in seventeen. cracked it!' : done === 'lost' ? 'seventeen moves, and the cheeses are not across' : from !== null ? 'onto which stool?' : used === 0 ? 'tap a stool to lift its top cheese' : '';
  return (
    <>
      <div className="scene skin-dairy">
        <div className="mleft" role="status"><b>{REVE_LIMIT - used}</b> {REVE_LIMIT - used === 1 ? 'move' : 'moves'} left</div>
        <div className="mstools" role="group" aria-label="Four stools">
          {p.map((peg, i) => (
            <button key={i} className={`mstool${from === i ? ' sel' : ''}${i === 3 ? ' goal' : ''}`} onClick={() => tap(i)} disabled={done !== null}
              aria-label={`Stool ${i + 1}${i === 3 ? ', where they must end' : ''}: ${peg.length ? `cheeses ${peg.join(', ')} from the bottom` : 'empty'}`}>
              <u aria-hidden="true" />
              {peg.map((d, k) => <i key={d === moved ? `${d}-${hist.length}` : d} className={`${from === i && k === peg.length - 1 ? 'up' : ''}${d === moved ? ' land' : ''}`} style={{ width: `${34 + d * 11}%`, '--h': `${50 - d * 3}`, '--l': `${74 - d * 4}%` } as CSSProperties} />)}
            </button>
          ))}
        </div>
        <Cap text={cap} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={back} /> : <><UndoBtn onClick={back} disabled={used === 0} /><Again onAgain={onAgain} off={used === 0} /></>}
      </div>
    </>
  );
}

// ---------- the code: the lock ----------

const GEM = ['#ff5d73', '#ffd23f', '#58b84f', '#4db5f0', '#9b6bd0', '#ff9f43'];
const Gem = ({ c }: { c: number }) => <span className="mgem" style={{ background: GEM[c] }}>{c + 1}</span>;
function Padlock({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 70 80" className={`mlock${open ? ' free' : ''}`} aria-hidden="true">
      <g stroke={INK} strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round">
        <path className="mshackle" d="M20 40 V24 Q20 8 35 8 Q50 8 50 24 V40" fill="none" stroke={INK} strokeWidth="11" /><path className="mshackle" d="M20 40 V24 Q20 8 35 8 Q50 8 50 24 V40" fill="none" stroke="#dfe3ea" strokeWidth="4.5" />
        <rect x="8" y="36" width="54" height="40" rx="9" fill="#ffd23f" /><circle cx="35" cy="52" r="6" fill={INK} /><path d="M35 54 V65" strokeWidth="5" />
      </g>
    </svg>
  );
}
export const CodeFace = () => <span className="fit" aria-hidden="true"><svg viewBox="0 0 70 80"><g stroke={INK} strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"><path d="M20 40 V24 Q20 8 35 8 Q50 8 50 24 V40" fill="none" strokeWidth="9" /><rect x="8" y="36" width="54" height="40" rx="9" fill="#ffd23f" />{[0, 1, 2, 3].map((k) => <circle key={k} cx={17 + k * 12} cy="56" r="4.6" fill={GEM[[0, 3, 2, 4][k]]} strokeWidth="2.6" />)}</g></svg></span>;

export function CodeScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const all = useMemo(codeAll, []);
  const [left, setLeft] = useState<readonly Code[]>(all);
  const [rows, setRows] = useState<{ guess: Code; score: [number, number] }[]>([]);
  const [cur, setCur] = useState<number[]>([]);
  const [done, setDone] = useState<End>(null);
  const guess = () => {
    if (cur.length < CODE_LEN || done) return;
    const r = codeReply(left, cur);
    const next = [...rows, { guess: cur, score: r.score }];
    setRows(next); setCur([]); setLeft(r.left);
    if (r.score[0] === CODE_LEN) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (next.length >= CODE_LIMIT) { sfx.lose(); onResult(false); setDone('lost'); }
    else sfx.step();
  };
  const cap = done === 'cracked' ? 'the lock opens. cracked it!' : done === 'lost' ? `it could still have been ${left[0].map((c) => c + 1).join(' ')}` : rows.length === 0 && cur.length === 0 ? 'tap colours to make a guess' : '';
  return (
    <>
      <div className="scene skin-lockup">
        <div className="mdoor">
          <Padlock open={done === 'cracked'} />
          <div className="mrows" role="log" aria-label="Guesses so far">
            {Array.from({ length: CODE_LIMIT }, (_, i) => {
              const r = rows[i], mine = i === rows.length && !done;
              return (
                <div key={i} className={`mrow${mine ? ' cur' : ''}${r && i === rows.length - 1 ? ' fresh' : ''}`} aria-label={r ? `Guess ${i + 1}: ${r.guess.map((c) => c + 1).join(' ')}. ${r.score[0]} in the right place, ${r.score[1]} more of the right colour` : mine ? 'Your next guess' : undefined}>
                  {Array.from({ length: CODE_LEN }, (_, k) => {
                    const c = r ? r.guess[k] : mine ? cur[k] : undefined;
                    return c === undefined ? <span key={k} className="mgem none" /> : mine ? <button key={k} className="mback" onClick={() => { sfx.tap(); setCur(cur.slice(0, k)); }} aria-label={`Take back from colour ${k + 1}`}><Gem c={c} /></button> : <Gem key={k} c={c} />;
                  })}
                  <span className="mscore" aria-hidden="true">{r && <>{Array.from({ length: r.score[0] }, (_, k) => <i key={k} className="b" />)}{Array.from({ length: r.score[1] }, (_, k) => <i key={`w${k}`} />)}{r.score[0] + r.score[1] === 0 && <em>–</em>}</>}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className={`mpalette${done ? ' off' : ''}`} role="group" aria-label="Colours" aria-hidden={done !== null}>
          {Array.from({ length: CODE_COLOURS }, (_, c) => <button key={c} onClick={() => { if (cur.length < CODE_LEN) { sfx.pop(); setCur([...cur, c]); } }} disabled={done !== null || cur.length >= CODE_LEN} aria-label={`Colour ${c + 1}`}><Gem c={c} /></button>)}
        </div>
        <Cap text={cap} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} /> : (
          <button className="act big step" onClick={guess} disabled={cur.length < CODE_LEN}><span className="ico" aria-hidden="true">🔒</span>{cur.length < CODE_LEN ? `${CODE_LEN - cur.length} more` : 'try it'}</button>
        )}
      </div>
    </>
  );
}

// ---------- Wythoff's queen: the owl's board ----------

function Owl() {
  return (
    <svg viewBox="0 0 80 84" aria-hidden="true">
      <g stroke={INK} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M12 10 L24 22 M68 10 L56 22" /><path d="M10 44 Q10 14 40 14 Q70 14 70 44 Q70 78 40 78 Q10 78 10 44 Z" fill="#a8784a" />
        <path d="M24 52 Q40 44 56 52 Q58 72 40 74 Q22 72 24 52 Z" fill="#f3d9a4" />
        <circle cx="28" cy="36" r="12" fill="#fffdf4" /><circle cx="52" cy="36" r="12" fill="#fffdf4" /><circle className="mpupil" cx="28" cy="36" r="5" fill={INK} stroke="none" /><circle className="mpupil" cx="52" cy="36" r="5" fill={INK} stroke="none" />
        <path d="M36 44 L40 52 L44 44 Z" fill="#ff9f43" />
      </g>
    </svg>
  );
}
const Queen = () => <svg viewBox="0 0 60 56" aria-hidden="true"><g stroke={INK} strokeWidth="3.4" strokeLinejoin="round"><path d="M10 40 L5 14 L19 26 L30 6 L41 26 L55 14 L50 40 Z" fill="#ffd23f" /><rect x="8" y="40" width="44" height="11" rx="4" fill="#ff9f43" /><circle cx="30" cy="31" r="4" fill="#ff5d73" /></g></svg>;
export const WythoffFace = () => <span className="fit" aria-hidden="true"><svg viewBox="0 0 70 64"><g stroke={INK} strokeWidth="3" strokeLinejoin="round"><rect x="4" y="6" width="62" height="54" rx="5" fill="#fffdf4" /><rect x="4" y="42" width="20" height="18" fill="#ffd23f" /><path d="M50 16 L22 46" strokeDasharray="3 6" strokeLinecap="round" /><path d="M40 24 L37 10 L45 16 L51 6 L57 16 L65 10 L62 24 Z" fill="#ffd23f" /></g><text x="14" y="57" textAnchor="middle" fontSize="15" fill={INK} fontFamily="inherit">★</text></svg></span>;

export function WythoffScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [at, setAt] = useState<readonly [number, number]>(WYTHOFF_START);
  const [busy, setBusy] = useState(false);
  const [hoots, setHoots] = useState(0);
  const [said, setSaid] = useState('you move first');
  const [done, setDone] = useState<End>(null);
  const later = useLater();
  const [W, H] = [WYTHOFF_START[0] + 1, WYTHOFF_START[1] + 1];
  const can = busy || done ? [] : wythoffMoves(at[0], at[1]);
  const go = (x: number, y: number) => {
    if (!can.some(([a, b]) => a === x && b === y)) return;
    sfx.step(); setAt([x, y]);
    if (x === 0 && y === 0) { sfx.win(); onResult(true); setSaid('you put her in the corner. cracked it!'); return setDone('cracked'); }
    setBusy(true); setSaid('');
    later(() => {
      const [a, b] = wythoffReply(x, y);
      sfx.pop(); setAt([a, b]); setBusy(false); setHoots((n) => n + 1);
      if (a === 0 && b === 0) { sfx.lose(); onResult(false); setSaid('the owl puts her in the corner'); setDone('lost'); } else setSaid('the owl has moved her');
    }, 800);
  };
  return (
    <>
      <div className="scene skin-owl">
        <span key={hoots} className={`mowl${hoots ? ' hoot' : ''}${done === 'lost' ? ' glad' : ''}`} aria-hidden="true"><Owl /></span>
        <div className="mboard" style={{ gridTemplateColumns: `repeat(${W}, minmax(0, 1fr))`, aspectRatio: `${W} / ${H}` }} role="group" aria-label="The board. The corner is at the bottom left.">
          {Array.from({ length: W * H }, (_, i) => {
            const x = i % W, y = H - 1 - Math.floor(i / W), here = at[0] === x && at[1] === y, ok = can.some(([a, b]) => a === x && b === y);
            return <button key={i} className={`msq${(x + y) % 2 ? ' dark' : ''}${ok ? ' can' : ''}${x === 0 && y === 0 ? ' corner' : ''}`} disabled={!ok} onClick={() => go(x, y)}
              aria-label={`${x} from the left edge, ${y} from the bottom${here ? ': the queen' : ok ? ': she can move here' : ''}`}>{x === 0 && y === 0 ? '★' : ''}</button>;
          })}
          <span className="mqueen" style={{ left: `${((at[0] + 0.5) / W) * 100}%`, top: `${((H - 1 - at[1] + 0.5) / H) * 100}%`, width: `${86 / W}%` }} aria-hidden="true"><Queen /></span>
        </div>
        <Cap text={said} out={done} />
      </div>
      <div className="deck">{done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} /> : <Again onAgain={onAgain} off={busy || (at[0] === WYTHOFF_START[0] && at[1] === WYTHOFF_START[1])} />}</div>
    </>
  );
}

// ---------- Conway's wizards: the bus ----------

function Bus({ n }: { n: string }) {
  const hat = (x: number, fill: string) => <g><path d={`M${x} 62 L${x + 13} 30 L${x + 26} 62 Z`} fill={fill} /><path d={`M${x - 5} 62 H${x + 31}`} /><circle cx={x + 13} cy="50" r="2.6" fill="#ffd23f" stroke="none" /></g>;
  return (
    <svg viewBox="0 0 250 140" aria-hidden="true">
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M10 118 V34 Q10 14 30 14 H206 Q238 14 240 62 V118 Z" fill="#ff5d73" />
        <path d="M10 84 H240" stroke="#ffd23f" strokeWidth="7" /><path d="M10 80 H240 M10 88 H240" strokeWidth="2.5" />
        <rect x="24" y="28" width="52" height="38" rx="6" fill="#cfe4f7" /><rect x="86" y="28" width="52" height="38" rx="6" fill="#cfe4f7" /><rect x="148" y="28" width="40" height="38" rx="6" fill="#cfe4f7" /><path d="M200 28 H222 Q230 44 231 66 H200 Z" fill="#cfe4f7" />
        <g strokeWidth="3">{hat(37, '#9b6bd0')}{hat(99, '#4db5f0')}</g>
        <rect x="94" y="94" width="60" height="24" rx="5" fill="#fffdf4" />
        <circle cx="62" cy="118" r="17" fill="#4a4458" /><circle cx="62" cy="118" r="6" fill="#dfe3ea" /><circle cx="186" cy="118" r="17" fill="#4a4458" /><circle cx="186" cy="118" r="6" fill="#dfe3ea" />
      </g>
      <text x="124" y="112" textAnchor="middle" fontSize="18" fontWeight="700" fill={INK} fontFamily="inherit">{n || '?'}</text>
    </svg>
  );
}
export const BusFace = () => <span className="fit" aria-hidden="true"><svg viewBox="0 0 80 56"><g stroke={INK} strokeWidth="3" strokeLinejoin="round"><path d="M4 44 V14 Q4 6 12 6 H62 Q76 6 76 26 V44 Z" fill="#ff5d73" /><rect x="10" y="12" width="18" height="14" rx="3" fill="#cfe4f7" /><rect x="32" y="12" width="18" height="14" rx="3" fill="#cfe4f7" /><path d="M14 26 L19 13 L24 26 Z" fill="#9b6bd0" strokeWidth="2.2" /><path d="M36 26 L41 13 L46 26 Z" fill="#4db5f0" strokeWidth="2.2" /><circle cx="20" cy="45" r="7" fill="#4a4458" /><circle cx="60" cy="45" r="7" fill="#4a4458" /></g></svg></span>;

export function BusScene({ cracks, onResult, onDone }: Props<unknown>) {
  const [bus, setBus] = useState(''), [age, setAge] = useState('');
  const [out, setOut] = useState<{ won: boolean; cracked: boolean; breaks: number } | null>(null);
  const b = Number(bus), a = Number(age), ok = b >= 1 && a >= 1;
  const answer = () => {
    const v = busJudge(b, a);
    onResult(v.won); if (v.won) sfx.win(); else sfx.lose();
    setOut({ won: v.won, cracked: v.won && cracks, breaks: v.breaks });
  };
  const edit = (set: (s: string) => void, len: number) => (e: { target: { value: string } }) => { set(e.target.value.replace(/\D/g, '').slice(0, len)); if (!out?.won) setOut(null); };
  const cap = !out ? '' : out.won ? `the number ${b} bus, and he is ${a}. cracked it!` : out.breaks === 1 ? 'then his answer would not have been “no”' : 'then she still could not have known his age';
  return (
    <>
      <div className="scene skin-route">
        <div className={`mbus${out?.won ? ' off' : ''}`}><Bus n={bus} /></div>
        <i className="mroad" aria-hidden="true" />
        <div className={`mpair${out ? (out.won ? ' right' : ' wrong') : ''}`}>
          <label>the bus<input inputMode="numeric" value={bus} placeholder="?" disabled={out?.won} onChange={edit(setBus, 3)} /></label>
          <label>his age<input inputMode="numeric" value={age} placeholder="?" disabled={out?.won} onChange={edit(setAge, 4)} /></label>
        </div>
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {out?.won ? <Done onDone={onDone} /> : <button className="act big step" onClick={answer} disabled={!ok || out !== null}><span className="ico" aria-hidden="true">✎</span>{ok ? `bus ${b}, aged ${a}` : 'two numbers'}</button>}
      </div>
    </>
  );
}

// ---------- the spinning table: the dark room ----------

const Tumbler = () => <svg viewBox="0 0 50 60" aria-hidden="true"><g stroke={INK} strokeWidth="3.6" strokeLinejoin="round"><path d="M7 6 H43 L37 54 H13 Z" fill="#cfe4f7" /><path d="M10 20 H40" stroke="#fff" strokeWidth="3" /><path d="M14 12 L17 46" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></g></svg>;
function Bell({ ring }: { ring: boolean }) {
  return <svg viewBox="0 0 60 60" className={`mbell${ring ? ' ring' : ''}`} aria-hidden="true"><g stroke={INK} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"><path d="M30 4 V10" /><path d="M10 44 Q16 40 16 26 Q16 10 30 10 Q44 10 44 26 Q44 40 50 44 Z" fill="#ffd23f" /><circle cx="30" cy="50" r="5" fill="#ff9f43" /></g></svg>;
}
export const TableFace = () => <span className="fit" aria-hidden="true"><svg viewBox="0 0 70 70"><g stroke={INK} strokeWidth="3" strokeLinejoin="round"><rect x="5" y="5" width="60" height="60" rx="10" fill="#c98a4b" />{[[14, 12, 0], [42, 12, 1], [14, 40, 1], [42, 40, 0]].map(([x, y, d], i) => <path key={i} d={d ? `M${x + 3} ${y} H${x + 11} L${x + 14} ${y + 18} H${x} Z` : `M${x} ${y} H${x + 14} L${x + 11} ${y + 18} H${x + 3} Z`} fill="#cfe4f7" />)}</g></svg></span>;

const SPOT = { side: [2, 3], across: [0, 3] } as const;   // which corners the hands are drawn on: 0 1 / 2 3
export function TableScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [set, setSet] = useState<TableSet>(TABLE_START);
  const [turn, setTurn] = useState(0);
  const [hand, setHand] = useState<{ reach: Reach; felt: [boolean, boolean]; now: [boolean, boolean] } | null>(null);
  const [spin, setSpin] = useState(0);
  const [done, setDone] = useState<End>(null);
  const [said, setSaid] = useState('reach for two glasses');
  const reach = (r: Reach) => { if (hand || done) return; sfx.tap(); const felt = tableFeel(set, r); setHand({ reach: r, felt, now: felt }); setSaid('turn either over, or leave them'); };
  const letGo = () => {
    if (!hand) return;
    const next = tableAfter(set, hand.reach, hand.felt, hand.now);
    setHand(null); setSet(next); setTurn(turn + 1);
    if (next.length === 0) { sfx.win(); onResult(true); setSaid('the bell rings. cracked it!'); return setDone('cracked'); }
    if (turn + 1 >= TABLE_TURNS) { sfx.lose(); onResult(false); setSaid('five turns, and no bell. this is how they stood'); return setDone('lost'); }
    sfx.night(); setSpin(spin + 1); setSaid('no bell. the table spins');
  };
  const shown = done === 'lost' ? set[0] : null;
  return (
    <>
      <div className={`scene skin-seance${done === 'cracked' ? ' lit' : ''}`}>
        <div className="mtop"><Bell ring={done === 'cracked'} /><div className="mturns" role="status" aria-label={`${TABLE_TURNS - turn} turns left`}>{Array.from({ length: TABLE_TURNS }, (_, i) => <i key={i} className={i < TABLE_TURNS - turn ? 'on' : ''} />)}</div></div>
        <div className="mtable" style={{ transform: `rotate(${spin * 450}deg)` }}>
          {[0, 1, 2, 3].map((c) => {
            const k = hand ? (SPOT[hand.reach] as readonly number[]).indexOf(c) : -1;
            const up = k >= 0 && hand ? hand.now[k] : done === 'cracked' ? true : shown !== null ? ((shown >> [0, 1, 3, 2][c]) & 1) === 1 : null;
            return <button key={c} className={`mglass${up === null ? ' unseen' : up ? ' up' : ' down'}${k >= 0 ? ' held' : ''}`} disabled={k < 0} style={{ transform: `rotate(${-spin * 450}deg)` }}
              onClick={() => { if (hand && k >= 0) { sfx.pop(); setHand({ ...hand, now: hand.now.map((v, i) => (i === k ? !v : v)) as [boolean, boolean] }); } }}
              aria-label={up === null ? 'A glass you cannot see' : `A glass, ${up ? 'the right way up' : 'upside down'}${k >= 0 ? ', under your hand: tap to turn it over' : ''}`}><span><Tumbler /></span></button>;
          })}
        </div>
        <Cap text={said} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} /> : hand ? (
          <button className="act big step" onClick={letGo}><span className="ico" aria-hidden="true">✋</span>hands off</button>
        ) : (
          <><button className="act step" onClick={() => reach('side')}>two side by side</button><button className="act step" onClick={() => reach('across')}>two across</button></>
        )}
      </div>
    </>
  );
}
