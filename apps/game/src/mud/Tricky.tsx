import { useState, type CSSProperties } from 'react';
import {
  DECANT_CAPS, DECANT_LIMIT, DECANT_START, GUARINI_LIMIT, GUARINI_START, NIM_START,
  casketsFits, decantPour, decantSolved, guariniJumps, guariniMove, guariniSolved, loshuJudge, loshuSums, nimReply,
  type CasketsDeal, type Knightly,
} from '@ology/core';
import { Cap, useLater, type Out, type Props } from './BatchA.js';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn } from './tools.js';

/**
 * Five stage-2 puzzles, first built lean in batch A and given their own scenes in the
 * hardening pass: Belmont (Portia's caskets), the fox's den (nim), the inn (the three
 * jugs), the turtle (the magic square) and the little board (the four knights).
 */

const INK = '#2f2a24';
const Again = ({ onAgain, off }: { onAgain(): void; off: boolean }) => <button className="act hold" onClick={() => { sfx.tap(); onAgain(); }} disabled={off}><span className="ico" aria-hidden="true">↺</span>start again</button>;
const Done = ({ onDone }: { onDone(): void }) => <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>;

// ---------- Portia's caskets: Belmont ----------

const METAL = ['gold', 'silver', 'lead'];
const SHINE = ['#ffd23f', '#dfe3ea', '#8d8fa3'], SHADE = ['#e0a800', '#b4bac6', '#6d6f82'];
const lid = (d: CasketsDeal, i: number) => `The portrait is ${d.says[i].not ? 'not ' : ''}in ${d.says[i].about === i ? 'this casket' : `the ${METAL[d.says[i].about]} casket`}.`;
export const portiaSays = (d: CasketsDeal): string => (d.truths === 'most1' ? 'At most one of the three lids tells the truth.' : d.truths === 0 ? 'Not one of the three lids tells the truth.' : d.truths === 1 ? 'Exactly one of the three lids tells the truth.' : 'Exactly two of the three lids tell the truth.');

function Chest({ m, open, has }: { m: number; open: boolean; has: boolean }) {
  return (
    <svg viewBox="0 0 100 96" className={`chest${open ? ' cop' : ''}`} aria-hidden="true">
      <g stroke={INK} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M10 50 H90 V58 H10 Z" fill="#4a3320" />
        {has && <g className="prize"><rect x="34" y="16" width="32" height="38" rx="4" fill="#ffd23f" /><rect x="39" y="21" width="22" height="28" rx="2" fill="#cfe4f7" /><circle cx="50" cy="36" r="6.5" fill="#ffd9b8" /><path d="M42 49 q8 -9 16 0" fill="#ff5d73" /><path d="M44 30 l2 -5 l4 4 l4 -4 l2 5" fill="#ffd23f" /></g>}
        <rect x="8" y="50" width="84" height="40" rx="7" fill={SHINE[m]} />
        <path d="M8 66 H92" stroke={SHADE[m]} strokeWidth="5" /><path d="M8 50 H92" />
        <circle cx="50" cy="66" r="7" fill="#fffdf4" /><path d="M50 64 v5" />
        <path className="clid" d="M8 50 Q8 18 50 18 Q92 18 92 50 Z" fill={SHINE[m]} />
      </g>
    </svg>
  );
}
function Portia() {
  return (
    <svg viewBox="0 0 70 84" aria-hidden="true">
      <g stroke={INK} strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M10 84 Q10 54 35 54 Q60 54 60 84 Z" fill="#9b6bd0" />
        <path d="M14 46 Q6 22 35 18 Q64 22 56 46 Q58 60 48 62 H22 Q12 60 14 46 Z" fill="#ff9f43" />
        <circle cx="35" cy="40" r="15" fill="#ffd9b8" />
        <path d="M22 22 l3 -12 l6 8 l4 -10 l4 10 l6 -8 l3 12 Z" fill="#ffd23f" />
        <circle cx="30" cy="39" r="1.8" fill={INK} stroke="none" /><circle cx="40" cy="39" r="1.8" fill={INK} stroke="none" /><path d="M30 46 q5 4 10 0" fill="none" />
      </g>
    </svg>
  );
}
export const CasketFace = () => <span className="fit" aria-hidden="true"><Chest m={0} open={false} has={false} /></span>;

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
      <div className="scene skin-belmont">
        <div className="bsays"><span className="bportia"><Portia /></span><p>{portiaSays(d)}</p></div>
        <div className="bthree" role="group" aria-label="Three caskets">
          {[0, 1, 2].map((i) => (
            <button key={i} className={`bcasket${pick === i ? ' sel' : ''}${out && pick === i && i !== d.answer ? ' empty' : ''}`} onClick={() => { sfx.tap(); setPick(i); }} disabled={out !== null} aria-pressed={pick === i}
              aria-label={`The ${METAL[i]} casket. Its lid says: ${lid(d, i)}${out && i === d.answer ? ' The portrait is inside.' : ''}`}>
              <Chest m={i} open={out !== null && (i === pick || i === d.answer)} has={i === d.answer} />
              <b>{METAL[i]}</b><span>{lid(d, i)}</span>
            </button>
          ))}
        </div>
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {out ? (out.cracked ? <Done onDone={onDone} /> : <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}><span className="ico" aria-hidden="true">{out.won ? '→' : '↺'}</span>{out.won ? 'three more' : 'again'}</button>) : (
          <button className="act big step" onClick={open} disabled={pick === null}><span className="ico" aria-hidden="true">🗝</span>{pick === null ? 'choose a casket' : `open the ${METAL[pick]} one`}</button>
        )}
      </div>
    </>
  );
}

// ---------- nim: the fox's den ----------

function Fox() {
  return (
    <svg viewBox="0 0 90 76" aria-hidden="true">
      <g stroke={INK} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M12 8 L30 28 L10 38 Z" fill="#ff9f43" /><path d="M78 8 L60 28 L80 38 Z" fill="#ff9f43" />
        <path d="M10 34 Q16 16 45 16 Q74 16 80 34 Q78 54 45 72 Q12 54 10 34 Z" fill="#ff9f43" />
        <path d="M20 50 Q34 46 45 72 Q56 46 70 50 Q62 62 45 72 Q28 62 20 50 Z" fill="#fffdf4" /><path d="M16 14 L26 26 L15 31 Z" fill="#4a4458" stroke="none" /><path d="M74 14 L64 26 L75 31 Z" fill="#4a4458" stroke="none" />
        <ellipse cx="45" cy="66" rx="5" ry="4" fill={INK} />
        <circle cx="31" cy="36" r="3.4" fill={INK} stroke="none" /><circle cx="59" cy="36" r="3.4" fill={INK} stroke="none" />
      </g>
    </svg>
  );
}
export const NimFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 60 60"><g stroke={INK} strokeWidth="3">{[14, 30, 46].map((x, i) => <g key={x} transform={`rotate(${[-8, 2, 9][i]} ${x} 34)`}><rect x={x - 3.5} y="16" width="7" height="38" rx="2" fill="#f3d9a4" /><ellipse cx={x} cy="13" rx="6.5" ry="8" fill="#ff5d73" /></g>)}</g></svg>
  </span>
);

const ROWS = ['top', 'middle', 'bottom'];
export function NimScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [took, setTook] = useState<('me' | 'fox')[][]>([[], [], []]);   // per row, taken from the right
  const [sel, setSel] = useState<{ heap: number; n: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('you go first');
  const [nods, setNods] = useState(0);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const later = useLater();
  const heaps = NIM_START.map((full, h) => full - took[h].length);
  const give = (t: ('me' | 'fox')[][], h: number, n: number, who: 'me' | 'fox') => t.map((row, i) => (i === h ? [...row, ...Array<'me' | 'fox'>(n).fill(who)] : row));
  const take = () => {
    if (!sel || busy || done) return;
    sfx.pop();
    const mine = give(took, sel.heap, sel.n, 'me'), rest = heaps.map((v, i) => (i === sel.heap ? v - sel.n : v));
    setTook(mine); setSel(null);
    if (rest.every((v) => v === 0)) { sfx.win(); onResult(true); setSaid('you took the last match. cracked it!'); return setDone('cracked'); }
    setBusy(true); setSaid('');
    later(() => {
      const [heap, n] = nimReply(rest);
      sfx.step();
      setTook(give(mine, heap, n, 'fox')); setNods((x) => x + 1); setBusy(false);
      const line = `the fox takes ${n} from the ${ROWS[heap]} row`;
      if (rest.every((v, i) => (i === heap ? v - n : v) === 0)) { sfx.lose(); onResult(false); setSaid(`${line}: the last match`); setDone('lost'); }
      else setSaid(line);
    }, 800);
  };
  return (
    <>
      <div className="scene skin-den">
        <span key={nods} className={`nfox${nods ? ' nod' : ''}${done === 'lost' ? ' glad' : ''}`} aria-hidden="true"><Fox /></span>
        <div className="ntable">
          {NIM_START.map((full, h) => (
            <div key={h} className="nrow" role="group" aria-label={`The ${ROWS[h]} row: ${heaps[h]} matches`}>
              {Array.from({ length: full }, (_, j) => {
                const who = took[h][full - 1 - j], here = !who, picked = sel?.heap === h && j >= heaps[h] - sel.n && here;
                return <button key={j} className={`nmatch${who ? ` ${who}` : ''}${picked ? ' picked' : ''}`} disabled={!here || busy || done !== null} style={{ '--r': `${((j * 5 + h * 3) % 7) - 3}deg` } as CSSProperties}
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

// ---------- the three jugs: the inn ----------

export const JugsFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 70 60"><g stroke={INK} strokeWidth="3" strokeLinejoin="round">{[[4, 8, 24, 48, 1], [30, 24, 18, 32, 0], [50, 36, 16, 20, 0]].map(([x, y, w, h, full]) => <g key={x}><rect x={x} y={y} width={w} height={h} rx="4" fill="#fffdf4" />{full ? <rect x={x} y={y + 8} width={w} height={h - 8} rx="4" fill="#e0a02a" /> : null}</g>)}</g></svg>
  </span>
);

export function DecantScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [hist, setHist] = useState<{ s: readonly number[]; from: number; to: number }[]>([{ s: DECANT_START, from: -1, to: -1 }]);
  const [from, setFrom] = useState<number | null>(null);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const cur = hist[hist.length - 1], s = cur.s, used = hist.length - 1;
  const tap = (i: number) => {
    if (done) return;
    if (from === null) { if (s[i] === 0) return sfx.stay(); sfx.tap(); return setFrom(i); }
    if (from === i) { sfx.tap(); return setFrom(null); }
    const next = decantPour(s, from, i), f = from;
    setFrom(null);
    if (next === s) return sfx.stay();
    sfx.step();
    setHist([...hist, { s: next, from: f, to: i }]);
    if (decantSolved(next)) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (used + 1 >= DECANT_LIMIT) { sfx.lose(); onResult(false); setDone('lost'); }
  };
  const back = () => { if (hist.length > 1) { sfx.tap(); setHist(hist.slice(0, -1)); setDone(null); setFrom(null); } };
  const cap = done === 'cracked' ? 'four and four. cracked it!' : done === 'lost' ? 'the innkeeper has lost patience' : from !== null ? 'pour it into which jug?' : used === 0 ? 'tap a jug to pour from' : '';
  return (
    <>
      <div className="scene skin-inn">
        <div className="ipours" role="status" aria-label={`${DECANT_LIMIT - used} pours left`}>{Array.from({ length: DECANT_LIMIT }, (_, i) => <i key={i} className={i < DECANT_LIMIT - used ? 'on' : ''} />)}</div>
        <div className="ijugs" role="group" aria-label="Three jugs on the bar">
          {s.map((v, i) => (
            <button key={i} className={`ijug${from === i ? ' sel' : ''}`} style={{ '--cap': DECANT_CAPS[i] } as CSSProperties} onClick={() => tap(i)} disabled={done !== null}
              aria-label={`The ${DECANT_CAPS[i]} pint jug: holds ${v}${from === i ? ', pouring from this one' : ''}`}>
              <span key={cur.from === i ? `tip${hist.length}` : 'still'} className={`ibody${cur.from === i ? (cur.to > i ? ' tipr' : ' tipl') : ''}`}>
                <i style={{ height: `${(v / DECANT_CAPS[i]) * 100}%` }} className={v ? '' : 'dry'} />
                <b>{v}</b>
              </span>
              <small>holds {DECANT_CAPS[i]}</small>
            </button>
          ))}
        </div>
        <div className="ibar" aria-hidden="true" />
        <Cap text={cap} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={back} /> : <><UndoBtn onClick={back} disabled={used === 0} /><Again onAgain={onAgain} off={used === 0} /></>}
      </div>
    </>
  );
}

// ---------- the magic square: the turtle ----------

export const LoshuFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 70 70"><g stroke={INK} strokeWidth="3" strokeLinejoin="round"><circle cx="35" cy="9" r="8" fill="#7fcf6a" /><circle cx="10" cy="18" r="6" fill="#7fcf6a" /><circle cx="60" cy="18" r="6" fill="#7fcf6a" /><circle cx="10" cy="58" r="6" fill="#7fcf6a" /><circle cx="60" cy="58" r="6" fill="#7fcf6a" /><rect x="10" y="14" width="50" height="50" rx="14" fill="#3f9a4a" /><path d="M27 14 V64 M43 14 V64 M10 31 H60 M10 47 H60" stroke="#2f6b38" /></g></svg>
  </span>
);

export function LoshuScene({ cracks, onResult, onDone }: Props<unknown>) {
  const [g, setG] = useState<(number | null)[]>(() => Array(9).fill(null));
  const [sel, setSel] = useState<number | null>(null);
  const [out, setOut] = useState<{ won: boolean; cracked: boolean } | null>(null);
  const locked = out?.won === true;
  const put = (v: number | null) => {
    if (sel === null || locked) return;
    sfx.pop(); setOut(null);
    const next = [...g], was = v === null ? -1 : g.indexOf(v);
    if (was >= 0) next[was] = g[sel];
    next[sel] = v;
    setG(next);
  };
  const sums = loshuSums(g), full = g.every((v) => v !== null);
  const check = () => {
    const v = loshuJudge(g);
    onResult(v.won); if (v.won) sfx.win(); else sfx.lose();
    setSel(null); setOut({ won: v.won, cracked: v.won && cracks });
  };
  const cap = out ? (out.won ? `every line makes ${sums[0]}. cracked it!` : 'the lines do not all match') : sel !== null ? 'which number?' : g.every((v) => v === null) ? 'tap a plate of the shell' : '';
  const tag = (k: number, cls: string, label: string) => <b key={k} className={`ssum ${cls}${sums[k] === null ? ' none' : ''}`} aria-label={`${label}: ${sums[k] ?? 'not full'}`}>{sums[k] ?? ''}</b>;
  return (
    <>
      <div className="scene skin-shell">
        <div className={`sturtle${locked ? ' glad' : ''}`}>
          <i className="shead" aria-hidden="true" /><i className="sleg a" aria-hidden="true" /><i className="sleg b" aria-hidden="true" /><i className="sleg c" aria-hidden="true" /><i className="sleg d" aria-hidden="true" />
          <div className="sgrid" role="group" aria-label="The shell">
            {g.map((v, i) => <button key={i} className={`splate${sel === i ? ' sel' : ''}${v ? ' full' : ''}`} onClick={() => { sfx.tap(); setSel(sel === i ? null : i); }} disabled={locked} aria-pressed={sel === i}
              aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${v ?? 'empty'}`}>{v}</button>)}
          </div>
          {[0, 1, 2].map((r) => tag(r, `r r${r}`, `Row ${r + 1}`))}{[0, 1, 2].map((c) => tag(3 + c, `c c${c}`, `Column ${c + 1}`))}{tag(6, 'd1', 'Diagonal down')}{tag(7, 'd2', 'Diagonal up')}
        </div>
        <div className={`spad${sel !== null && !locked ? '' : ' off'}`} role="group" aria-label="Numbers" aria-hidden={sel === null || locked}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => <button key={v} className={sel !== null && g[sel] === v ? 'on' : g.includes(v) ? 'taken' : ''} onClick={() => put(v)} disabled={sel === null || locked}>{v}</button>)}
          <button onClick={() => put(null)} disabled={sel === null || g[sel] === null} aria-label="Empty this plate">✕</button>
        </div>
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {locked ? <Done onDone={onDone} /> : (
          <><button className="act small" onClick={() => { sfx.stay(); setG(Array(9).fill(null)); setOut(null); setSel(null); }} disabled={g.every((v) => v === null)}><span className="ico" aria-hidden="true">↺</span>clear</button>
            <button className="act step" onClick={check} disabled={!full || out !== null}><span className="ico" aria-hidden="true">✓</span>{full ? 'that is it' : `${g.filter((v) => v === null).length} to fill`}</button></>
        )}
      </div>
    </>
  );
}

// ---------- the four knights: the little board ----------

function Horse({ white }: { white: boolean }) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <g stroke={INK} strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M14 54 H46 V48 Q46 44 42 43 Q46 22 34 12 L33 5 L27 10 Q13 14 9 31 L15 36 L24 30 Q25 37 17 43 Q14 44 14 48 Z" fill={white ? '#fff7e6' : '#4a4458'} />
        <circle cx="24" cy="21" r="2.6" fill={white ? INK : '#fff'} stroke="none" />
      </g>
    </svg>
  );
}
export const KnightsFace = () => <span className="fit" aria-hidden="true"><svg viewBox="0 0 80 60"><svg x="0" y="2" width="44" height="56" viewBox="0 0 60 60"><path d="M14 54 H46 V48 Q46 44 42 43 Q46 22 34 12 L33 5 L27 10 Q13 14 9 31 L15 36 L24 30 Q25 37 17 43 Q14 44 14 48 Z" fill="#fff7e6" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" /></svg><svg x="36" y="2" width="44" height="56" viewBox="0 0 60 60"><path d="M14 54 H46 V48 Q46 44 42 43 Q46 22 34 12 L33 5 L27 10 Q13 14 9 31 L15 36 L24 30 Q25 37 17 43 Q14 44 14 48 Z" fill="#4a4458" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" /></svg></svg></span>;

export function GuariniScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [hist, setHist] = useState<{ b: readonly Knightly[]; to: number }[]>([{ b: GUARINI_START, to: -1 }]);
  const [from, setFrom] = useState<number | null>(null);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const { b, to } = hist[hist.length - 1], used = hist.length - 1;
  const open = from === null ? [] : guariniJumps(from).filter((t) => !b[t]);
  const tap = (i: number) => {
    if (done) return;
    if (b[i]) { sfx.tap(); return setFrom(from === i ? null : i); }
    if (from === null) return;
    const next = guariniMove(b, from, i);
    if (next === b) return sfx.stay();
    sfx.step(); setFrom(null);
    setHist([...hist, { b: next, to: i }]);
    if (guariniSolved(next)) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (used + 1 >= GUARINI_LIMIT) { sfx.lose(); onResult(false); setDone('lost'); }
  };
  const back = () => { if (hist.length > 1) { sfx.tap(); setHist(hist.slice(0, -1)); setDone(null); setFrom(null); } };
  const cap = done === 'cracked' ? 'they have changed places. cracked it!' : done === 'lost' ? 'sixteen moves, and they are not home' : used === 0 && from === null ? 'tap a knight' : '';
  return (
    <>
      <div className="scene skin-joust">
        <div className="jleft" role="status" aria-label={`${GUARINI_LIMIT - used} moves left`}><b>{GUARINI_LIMIT - used}</b> {GUARINI_LIMIT - used === 1 ? 'move' : 'moves'} left</div>
        <div className="jboard" role="group" aria-label="The board">
          {b.map((who, i) => (
            <button key={i} className={`jsq${i % 2 ? ' dark' : ''}${from === i ? ' sel' : ''}${open.includes(i) ? ' can' : ''}`} onClick={() => tap(i)} disabled={done !== null}
              aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${who === 'W' ? 'a white knight' : who === 'B' ? 'a black knight' : open.includes(i) ? 'empty, the knight can jump here' : 'empty'}`}>
              {who && <span key={i === to ? `land${hist.length}` : 'stand'} className={`jhorse${i === to ? ' land' : ''}`}><Horse white={who === 'W'} /></span>}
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
