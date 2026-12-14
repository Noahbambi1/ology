import { useState, type CSSProperties } from 'react';
import { FROGS_START, TAKE_MAX, TAKE_START, frogsHop, frogsLanding, frogsSolved, frogsStuck, takeReply, wasonFace, wasonJudge, type Pad, type WasonDeal } from '@ology/core';
import { Cap, useLater, type Out, type Props } from './BatchA.js';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn } from './tools.js';

/**
 * Three stage-1 puzzles, first built lean in batch A and then given their own scenes in
 * the hardening pass: the pond (frogs and toads), the card table (the four cards) and
 * the crow's stones (the last stone).
 */

const INK = '#2f2a24';

// ---------- frogs and toads: a pond ----------

function Hopper({ who }: { who: 'F' | 'T' }) {
  const frog = who === 'F';
  return (
    <svg viewBox="0 0 60 52" aria-hidden="true" style={frog ? undefined : { transform: 'scaleX(-1)' }}>
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M8 44 q-7 3 -5 -6 q2 -7 9 -4" fill={frog ? '#3f9a4a' : '#7d4fb5'} />
        <path d="M8 40 Q4 47 15 47 H44 Q56 47 53 35 Q52 17 31 17 Q10 17 8 40 Z" fill={frog ? '#58b84f' : '#9b6bd0'} />
        <path d="M17 38 q10 7 22 2" fill="none" stroke={frog ? '#3f9a4a' : '#7d4fb5'} />
        <circle cx="40" cy="15" r="8.5" fill="#fff" /><circle cx="42.5" cy="15" r="3.2" fill={INK} stroke="none" />
        <path d="M37 32 q8 5 14 -1" fill="none" />
        {!frog && <><circle cx="20" cy="27" r="2" fill="#7d4fb5" stroke="none" /><circle cx="28" cy="24" r="1.6" fill="#7d4fb5" stroke="none" /><circle cx="24" cy="33" r="1.6" fill="#7d4fb5" stroke="none" /></>}
      </g>
    </svg>
  );
}
export const PondFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 60 60"><ellipse cx="30" cy="50" rx="27" ry="8" fill="#3f9a4a" stroke={INK} strokeWidth="3" /><svg x="4" y="2" width="52" height="46" viewBox="0 0 60 52"><g stroke={INK} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round"><path d="M8 40 Q4 47 15 47 H44 Q56 47 53 35 Q52 17 31 17 Q10 17 8 40 Z" fill="#58b84f" /><circle cx="40" cy="15" r="8.5" fill="#fff" /><circle cx="42.5" cy="15" r="3.2" fill={INK} stroke="none" /><path d="M37 32 q8 5 14 -1" fill="none" /></g></svg></svg>
  </span>
);

export function FrogsScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [hist, setHist] = useState<{ s: readonly Pad[]; to: number; d: number }[]>([{ s: FROGS_START, to: -1, d: 0 }]);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const { s, to, d } = hist[hist.length - 1];
  const hop = (i: number) => {
    if (done) return;
    const land = frogsLanding(s, i), next = frogsHop(s, i);
    if (next === s) return sfx.stay();
    sfx.step();
    setHist([...hist, { s: next, to: land, d: i - land }]);
    if (frogsSolved(next)) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (frogsStuck(next)) { sfx.lose(); onResult(false); setDone('lost'); }
  };
  const back = () => { if (hist.length > 1) { sfx.tap(); setHist(hist.slice(0, -1).map((h, k, a) => (k === a.length - 1 ? { ...h, to: -1 } : h))); setDone(null); } };
  const cap = done === 'cracked' ? 'everyone is across. cracked it!' : done === 'lost' ? 'nobody can move' : hist.length === 1 ? 'tap a frog or a toad' : '';
  return (
    <>
      <div className="scene skin-lily">
        <div className="lsun" aria-hidden="true" /><div className="lbank" aria-hidden="true"><i /><i /><i /><i /><i /></div>
        <div className="lrow" role="group" aria-label="Seven lily pads in a row">
          {s.map((who, i) => (
            <button key={i} className={`lpad${who ? '' : ' free'}${who && !done && frogsLanding(s, i) >= 0 ? ' can' : ''}`} onClick={() => hop(i)} disabled={!who || done !== null}
              aria-label={`Pad ${i + 1}: ${who === 'F' ? 'a frog, heading right' : who === 'T' ? 'a toad, heading left' : 'empty'}${who && frogsLanding(s, i) < 0 ? ', cannot move' : ''}`}>
              {who && <span key={i === to ? `hop${hist.length}` : 'sit'} className={`lhop${i === to ? ` go${Math.abs(d)}` : ''}${done === 'cracked' ? ' joy' : ''}`} style={{ '--d': d, '--i': i } as CSSProperties}><Hopper who={who} /></span>}
            </button>
          ))}
        </div>
        <div className="lreed a" aria-hidden="true" /><div className="lreed b" aria-hidden="true" />
        <Cap text={cap} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={back} /> : (
          <><UndoBtn onClick={back} disabled={hist.length === 1} /><button className="act hold" onClick={() => { sfx.tap(); onAgain(); }} disabled={hist.length === 1}><span className="ico" aria-hidden="true">↺</span>start again</button></>
        )}
      </div>
    </>
  );
}

// ---------- the last stone: a crow on a wall ----------

function Crow() {
  return (
    <svg viewBox="0 0 90 80" aria-hidden="true">
      <g stroke={INK} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M30 70 v8 M44 70 v8" fill="none" />
        <path d="M12 52 L2 66 L22 60 Z" fill="#3b3550" />
        <path d="M14 50 Q14 26 40 24 Q52 8 68 16 Q78 22 74 36 Q72 70 40 70 Q16 70 14 50 Z" fill="#4a4458" />
        <path d="M24 48 Q34 34 52 44 Q44 62 24 48 Z" fill="#3b3550" />
        <path d="M73 24 L88 30 L73 35 Z" fill="#ffd23f" />
        <circle cx="62" cy="25" r="5.5" fill="#fff" /><circle cx="63.5" cy="25" r="2.4" fill={INK} stroke="none" />
      </g>
    </svg>
  );
}
export const StonesFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 70 60"><g stroke={INK} strokeWidth="3.4"><ellipse cx="20" cy="44" rx="15" ry="11" fill="#8d8fa3" /><ellipse cx="50" cy="45" rx="15" ry="10" fill="#b9a48a" /><ellipse cx="35" cy="24" rx="16" ry="12" fill="#a3a5b8" /></g><path d="M27 20 q6 -5 12 -2" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>
  </span>
);

export function TakeScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [took, setTook] = useState<('me' | 'crow')[]>([]);     // who took each stone, last stone first
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('you go first');
  const [pecks, setPecks] = useState(0);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const later = useLater();
  const left = TAKE_START - took.length;
  const take = (k: number) => {
    if (busy || done || k > left) return;
    sfx.pop();
    const mine = [...took, ...Array<'me'>(k).fill('me')], rest = left - k;
    setTook(mine);
    if (rest === 0) { sfx.win(); onResult(true); setSaid('you took the last stone. cracked it!'); return setDone('cracked'); }
    setBusy(true); setSaid('');
    later(() => {
      const r = takeReply(rest);
      sfx.step();
      setTook([...mine, ...Array<'crow'>(r).fill('crow')]); setPecks((p) => p + 1); setBusy(false);
      if (rest - r === 0) { sfx.lose(); onResult(false); setSaid(`the crow takes ${r}, and with it the last stone`); setDone('lost'); }
      else setSaid(`the crow takes ${r}`);
    }, 800);
  };
  return (
    <>
      <div className="scene skin-crow">
        <div className="cwall" aria-hidden="true"><span key={pecks} className={`cbird${pecks ? ' peck' : ''}${done === 'lost' ? ' glad' : ''}`}><Crow /></span></div>
        <div className="cpile" role="img" aria-label={`${left} stones left`}>
          {Array.from({ length: TAKE_START }, (_, i) => { const who = took[TAKE_START - 1 - i]; return <i key={i} className={who ?? ''} style={{ '--r': `${((i * 37) % 13) - 6}deg` } as CSSProperties} />; })}
        </div>
        <div className="cleft" aria-hidden="true"><b>{left}</b> left</div>
        <Cap text={said} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} /> : (
          Array.from({ length: TAKE_MAX }, (_, i) => <button key={i} className="act step" onClick={() => take(i + 1)} disabled={busy || i + 1 > left}>take {i + 1}</button>)
        )}
      </div>
    </>
  );
}

// ---------- the four cards: a card table ----------

const KINDS = [['a consonant', 'a vowel'], ['an odd number', 'an even number']];
export const wasonRule = (d: WasonDeal): string => `If a card has ${KINDS[d.ifSide][d.p ? 1 : 0]} on one side, it has ${KINDS[1 - d.ifSide][d.q ? 1 : 0]} on the other.`;
export const CardsFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 70 64"><g stroke={INK} strokeWidth="3.4" strokeLinejoin="round"><rect x="6" y="10" width="32" height="44" rx="6" fill="#fffdf4" transform="rotate(-10 22 32)" /><rect x="32" y="10" width="32" height="44" rx="6" fill="#ffd23f" transform="rotate(8 48 32)" /></g><g fill={INK} fontFamily="inherit" fontWeight="700" fontSize="24" textAnchor="middle"><text x="21" y="42" transform="rotate(-10 22 32)">A</text><text x="49" y="41" transform="rotate(8 48 32)">7</text></g></svg>
  </span>
);

export function WasonScene({ puzzle: d, cracks, onResult, onAgain, onDone }: Props<WasonDeal>) {
  const [pick, setPick] = useState<boolean[]>([false, false, false, false]);
  const [out, setOut] = useState<(NonNullable<Out> & { missed: number[]; needless: number[]; backs: string[] }) | null>(null);
  const turn = () => {
    if (out || !pick.some(Boolean)) return;
    const v = wasonJudge(d, pick);
    onResult(v.won); if (v.won) sfx.win(); else sfx.lose();
    setOut({ won: v.won, cracked: v.won && cracks, missed: v.missed, needless: v.needless, backs: v.backs.map((val, i) => wasonFace((1 - d.cards[i].side) as 0 | 1, val, Math.random)) });
  };
  const n = pick.filter(Boolean).length;
  const cap = !out ? '' : out.cracked ? 'those two, and only those. cracked it!' : out.won ? 'those two, and only those'
    : out.missed.length ? `you left the ${d.cards[out.missed[0]].face}, and its back breaks the claim` : 'you turned a card that could not break the claim';
  return (
    <>
      <div className="scene skin-felt">
        <p className="frule">{wasonRule(d)}</p>
        <div className="ffour" role="group" aria-label="Four cards on the table">
          {d.cards.map((c, i) => {
            const flipped = out !== null && (pick[i] || out.missed.includes(i));
            return (
              <button key={i} className={`fcard${pick[i] ? ' up' : ''}${flipped ? ' flipped' : ''}${out?.missed.includes(i) ? ' bad' : ''}${out?.needless.includes(i) ? ' waste' : ''}`} disabled={out !== null} aria-pressed={pick[i]}
                style={{ '--i': i, '--tilt': `${[-2, 1.5, -1, 2][i]}deg` } as CSSProperties} onClick={() => { sfx.tap(); setPick((was) => was.map((p, k) => (k === i ? !p : p))); }}
                aria-label={`A card showing ${c.face}${pick[i] ? ', chosen' : ''}${flipped && out ? `; on its back, ${out.backs[i]}` : ''}`}>
                <span className="fin"><b className="ffront">{c.face}</b><b className="fback">{out?.backs[i]}<small>{c.face}</small></b></span>
              </button>
            );
          })}
        </div>
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {out ? (out.cracked
          ? <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
          : <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}><span className="ico" aria-hidden="true">{out.won ? '→' : '↺'}</span>{out.won ? 'four more' : 'again'}</button>
        ) : (
          <button className="act big step" onClick={turn} disabled={!n}><span className="ico" aria-hidden="true">↻</span>{n ? `turn ${n === 1 ? 'that one' : `those ${n}`}` : 'choose cards to turn'}</button>
        )}
      </div>
    </>
  );
}
