import { useEffect, useRef, useState } from 'react';
import { PIRATES, PIRATE_GOLD, piratesJudge, type PiratesVerdict } from '@ology/core';
import { sfx } from './sound.js';

/**
 * The pirates and the gold, staged on deck. The player is the oldest, on the left. Tap a
 * pirate, hand out coins from the chest, and put it to the vote. The crew answers one by
 * one. A split that fails sends the player overboard; one that passes but keeps less than
 * could be kept is not the answer either. The split stays as it was for the next try.
 */

const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 60) : n);
const HATS = ['#2f2a24', '#ff5d73', '#4db5f0', '#58b84f', '#9b6bd0'];
const WHO = ['you, the oldest', 'the second oldest', 'the third', 'the fourth', 'the youngest'];

function Pirate({ who }: { who: number }) {
  const hat = HATS[who % HATS.length];
  return (
    <svg viewBox="0 0 60 96" aria-hidden="true">
      <g stroke="#2f2a24" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M22 92 V74 M38 92 V74" strokeWidth="6" />
        {who === 3 && <path d="M38 92 V74" stroke="#b9814a" strokeWidth="5" />}
        <path d="M13 52 Q13 42 30 42 Q47 42 47 52 V78 H13 Z" fill="#fff" />
        <path d="M13 56 H47 M13 64 H47 M13 72 H47" stroke={who === 0 ? '#2f2a24' : hat} strokeWidth="3.4" />
        <circle cx="30" cy="30" r="15" fill="#ffe0bd" />
        {who === 0
          ? <path d="M8 20 Q30 -6 52 20 Q30 12 8 20 Z M30 4 v9 M26 8.5 h8" fill="#2f2a24" />
          : <path d="M15 24 Q30 8 45 24 Q30 19 15 24 Z M45 23 l8 5 M45 23 l6 9" fill={hat} />}
        {who % 2 === 0
          ? <><path d="M16 24 L44 30" strokeWidth="2.4" /><ellipse cx="24" cy="30" rx="4.6" ry="4" fill="#2f2a24" /><circle cx="37" cy="31" r="2.4" fill="#2f2a24" stroke="none" /></>
          : <><circle cx="24" cy="31" r="2.4" fill="#2f2a24" stroke="none" /><circle cx="37" cy="31" r="2.4" fill="#2f2a24" stroke="none" /></>}
        {who === 0 && <path d="M18 37 Q30 54 42 37 Q30 42 18 37 Z" fill="#e9e4dc" />}
        {who !== 0 && <path d="M25 38 q5 3 10 0" fill="none" strokeWidth="2.4" />}
      </g>
    </svg>
  );
}

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function PiratesScene({ onResult, onDone }: Props) {
  const [split, setSplit] = useState<number[]>(() => Array(PIRATES).fill(0));
  const [sel, setSel] = useState(0);
  const [verdict, setVerdict] = useState<PiratesVerdict | null>(null);
  /** How many votes have been called out so far. */
  const [shown, setShown] = useState(0);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);

  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => pending.current.forEach(clearTimeout), []);

  const chest = PIRATE_GOLD - split.reduce((a, b) => a + b, 0);
  const voting = verdict !== null;

  const give = (d: number) => {
    if (voting) return;
    const by = d > 0 ? Math.min(d, chest) : -Math.min(-d, split[sel]);
    if (by === 0) return sfx.stay();
    sfx.pop();
    setSplit(split.map((g, i) => (i === sel ? g + by : g)));
  };

  const propose = () => {
    if (voting || chest !== 0) return;
    const v = piratesJudge(split);
    sfx.sign();
    setVerdict(v);
    setShown(0);
    for (let i = 0; i < PIRATES; i++) pending.current.push(setTimeout(() => { setShown(i + 1); if (v.ayes[i]) sfx.pop(); else sfx.stay(); }, ms(500 + i * 550)));
    pending.current.push(setTimeout(() => {
      onResult(v.won);
      if (v.won) sfx.win(); else sfx.lose();
      setDone(v.won ? 'cracked' : 'lost');
    }, ms(500 + PIRATES * 550 + 300)));
  };

  const retry = () => { sfx.tap(); setVerdict(null); setShown(0); setDone(null); };

  const ayes = verdict ? verdict.ayes.filter(Boolean).length : 0;
  const cap = !verdict ? (chest > 0 ? `${chest} ${chest === 1 ? 'coin' : 'coins'} still in the chest` : 'the chest is empty. put it to the vote')
    : !done ? 'the crew votes…'
    : verdict.won ? `${ayes} ayes. you keep ${split[0]}, and no split keeps more. cracked it!`
    : verdict.passed ? `${ayes} ayes, it stands. you keep ${split[0]}, but you could have kept more`
    : `${PIRATES - ayes} nays. over the side you go`;

  return (
    <>
      <div className={`scene skin-ship${done === 'lost' && verdict && !verdict.passed ? ' sunk' : ''}`}>
        <div className="sea" aria-hidden="true" />
        <div className="sail" aria-hidden="true" />
        <div className="planks" aria-hidden="true" />
        <div className={`chest${chest === 0 ? ' empty' : ''}`} role="img" aria-label={`${chest} coins in the chest`}><b>{chest}</b><span>in the chest</span></div>
        <div className="crew" role="group" aria-label="The crew, oldest on the left">
          {split.map((g, i) => {
            const said = verdict && shown > i ? (verdict.ayes[i] ? 'aye' : 'nay') : null;
            return (
              <button key={i} className={`mate${sel === i && !voting ? ' sel' : ''}${i === 0 ? ' own' : ''}${said ? ` ${said}` : ''}`} onClick={() => { if (!voting) { sfx.tap(); setSel(i); } }} disabled={voting}
                aria-pressed={sel === i && !voting} aria-label={`${WHO[i]}: ${g} ${g === 1 ? 'coin' : 'coins'}${said ? `, votes ${said}` : ''}`}>
                <span className={`vote${said ? ' on' : ''}`} aria-hidden="true">{said ?? ''}</span>
                <Pirate who={i} />
                <span className="pile" aria-hidden="true"><i style={{ height: `${g === 0 ? 0 : Math.max(7, Math.round(Math.sqrt(g) * 3.4))}px` }} /><b>{g}</b></span>
                <span className="mtag" aria-hidden="true">{i === 0 ? 'you' : ''}</span>
              </button>
            );
          })}
        </div>
        {!voting && (
          <div className="purse" role="group" aria-label={`Coins for ${WHO[sel]}`}>
            <button onClick={() => give(-10)} disabled={split[sel] === 0} aria-label="Take back ten">−10</button>
            <button onClick={() => give(-1)} disabled={split[sel] === 0} aria-label="Take back one">−1</button>
            <button onClick={() => give(1)} disabled={chest === 0} aria-label="Give one">+1</button>
            <button onClick={() => give(10)} disabled={chest === 0} aria-label="Give ten">+10</button>
            <button className="all" onClick={() => give(chest)} disabled={chest === 0} aria-label="Give everything left in the chest">all</button>
          </div>
        )}
        <div className={`cap wrap on${done ? (done === 'cracked' ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap}</div>
      </div>
      <div className="deck">
        {done === 'cracked' ? (
          <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
        ) : done === 'lost' ? (
          <button className="act big" onClick={retry}><span className="ico" aria-hidden="true">↺</span>try another split</button>
        ) : (
          <>
            <button className="act small" onClick={() => { sfx.stay(); setSplit(Array(PIRATES).fill(0)); }} disabled={voting || chest === PIRATE_GOLD} aria-label="Put every coin back in the chest"><span className="ico" aria-hidden="true">↺</span>clear</button>
            <button className="act step" onClick={propose} disabled={voting || chest !== 0}><span className="ico" aria-hidden="true">✋</span>put it to the vote</button>
          </>
        )}
      </div>
    </>
  );
}
