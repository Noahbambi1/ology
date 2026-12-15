import { useEffect, useRef, useState } from 'react';
import { HAT_LINE, hatBackWord, hatJudge, hatView, type HatDeal } from '@ology/core';
import { sfx } from './sound.js';

/**
 * The hat line, staged. The line faces left: the front is on the left, the back on the
 * right. The player sees the hats in front of their place, hears the words said behind
 * it, and says one word. Then everyone turns out their hats.
 */

const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 60) : n);
const word = (black: boolean) => (black ? 'black' : 'white');
const SHIRTS = ['#ff9f43', '#4db5f0', '#58b84f', '#ff5d73', '#9b6bd0', '#19b4a6'];

/** One of the six, side on, facing the front of the line. `hat` null is a hat nobody here can see. */
export function Hatter({ who, hat, dim }: { who: number; hat: boolean | null; dim?: boolean }) {
  return (
    <svg viewBox="0 0 60 110" aria-hidden="true" opacity={dim ? 0.45 : 1}>
      <g stroke="#2f2a24" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M22 106 V84 M38 106 V84" strokeWidth="6" />
        <path d="M14 62 Q14 50 30 50 Q46 50 46 62 V88 H14 Z" fill={SHIRTS[who % SHIRTS.length]} />
        <path d="M14 66 H46 M14 76 H46" stroke="#2f2a2455" strokeWidth="3" />
        <circle cx="30" cy="38" r="14" fill="#ffe0bd" />
        <circle cx="23" cy="37" r="2.2" fill="#2f2a24" stroke="none" />
        <path d="M18 43 q4 3 8 0" fill="none" strokeWidth="2.4" />
        <path d="M11 26 H49" strokeWidth="5" />
        <path d="M17 26 V8 Q17 4 21 4 H39 Q43 4 43 8 V26 Z" fill={hat === null ? '#c9c2b0' : hat ? '#2f2a24' : '#ffffff'} strokeDasharray={hat === null ? '4 4' : undefined} />
        {hat === null && <text x="30" y="21" textAnchor="middle" fontSize="15" fontWeight="700" fill="#2f2a24" stroke="none">?</text>}
        {hat === false && <path d="M17 19 H43" stroke="#2f2a2433" strokeWidth="4" />}
        {hat === true && <path d="M17 19 H43" stroke="#ffffff55" strokeWidth="4" />}
      </g>
    </svg>
  );
}

interface LineProps {
  /** The hat to draw on each head: null hides it. */
  hats: readonly (boolean | null)[];
  /** The word in each bubble: null is no bubble. */
  words: readonly (boolean | null)[];
  me?: number;
  dim?: readonly boolean[];
  fate?: readonly (boolean | null)[];
  onHat?: (i: number) => void;
}

export function Line({ hats, words, me, dim, fate, onHat }: LineProps) {
  return (
    <div className="hatline">
      {hats.map((hat, i) => {
        const body = <Hatter who={i} hat={hat} dim={dim?.[i]} />;
        const where = i === hats.length - 1 ? 'at the back' : i === 0 ? 'at the front' : `place ${i + 1} from the front`;
        const label = `${i === me ? 'You, ' : ''}${where}: ${hat === null ? 'hat not seen' : `${word(hat)} hat`}${words[i] !== null && words[i] !== undefined ? `, said ${word(words[i] as boolean)}` : ''}${fate?.[i] === true ? ', free' : fate?.[i] === false ? ', wrong' : ''}`;
        return (
          <div key={i} className={`hcol${i === me ? ' me' : ''}${fate?.[i] === true ? ' free' : fate?.[i] === false ? ' lost' : ''}`}>
            <span className={`hsay${words[i] === null || words[i] === undefined ? '' : ` on ${word(words[i] as boolean)}`}`} aria-hidden="true">{words[i] === null || words[i] === undefined ? '' : word(words[i] as boolean)}</span>
            {onHat
              ? <button className="hman" onClick={() => onHat(i)} aria-label={`${label}. Tap to change the hat`}>{body}</button>
              : <span className="hman" role="img" aria-label={label}>{body}</span>}
            <i className="htag" aria-hidden="true">{i === me ? 'you' : fate?.[i] === true ? '✓' : fate?.[i] === false ? '✕' : ''}</i>
          </div>
        );
      })}
    </div>
  );
}

interface Props { puzzle: HatDeal; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function HatsScene({ puzzle: d, cracks, onResult, onAgain, onDone }: Props) {
  const n = HAT_LINE, back = n - 1;
  const view = hatView(d);
  /** How many of the words behind the player have been said so far. */
  const [heard, setHeard] = useState(0);
  const [words, setWords] = useState<(boolean | null)[]>(() => Array(n).fill(null));
  const [out, setOut] = useState<{ won: boolean; free: boolean[]; cracked: boolean } | null>(null);
  const [said, setSaid] = useState(false);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, t: number) => { pending.current.push(setTimeout(fn, ms(t))); };
  useEffect(() => {
    view.heard.forEach((w, k) => later(() => {
      setWords((prev) => prev.map((x, i) => (i === back - k ? w : x)));
      setHeard(k + 1);
      sfx.tap();
    }, 700 + k * 750));
    return () => pending.current.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ready = heard >= view.heard.length && !said;

  const say = (w: boolean) => {
    if (!ready) return;
    const v = hatJudge(d, w);
    if (d.memo) d.memo.odd = v.odd;   // the opening word is the run's plan (hatDeal reads it)
    sfx.step();
    setSaid(true);
    setWords((prev) => prev.map((x, i) => (i === d.me ? w : x)));
    for (let i = d.me - 1; i >= 0; i--) later(() => { setWords((prev) => prev.map((x, k) => (k === i ? v.words[i] : x))); sfx.tap(); }, (d.me - i) * 520);
    later(() => {
      setOut({ won: v.won, free: v.free, cracked: v.won && cracks });
      onResult(v.won);
      const next = d.me > 0 && !v.free[d.me - 1];
      if (v.won) { sfx.win(); setCap({ text: cracks ? 'the line walks free. cracked it!' : d.me === back ? 'the five in front walk free. now stand somewhere else' : 'right. you walk free', good: true }); }
      else { sfx.lose(); setCap({ text: `your hat was ${word(d.hats[d.me])}${next ? ', and the one in front paid for it too' : ''}` }); }
    }, d.me * 520 + 700);
  };

  const hats = d.hats.map((h, i) => (out || i < d.me ? h : null));
  const dim = d.hats.map((_, i) => !out && i > d.me);
  const tip = cap?.text ?? (said ? '' : !ready ? 'behind you…' : d.me === back ? 'you are at the back. you speak first' : 'they are playing your plan. your word');

  return (
    <>
      <div className={`scene skin-yard${out ? ' turned' : ''}`}>
        <div className="wall" />
        <div className="ground" style={{ height: '24%' }} />
        <div className="arrow" aria-hidden="true">← front</div>
        <Line hats={hats} words={words} me={d.me} dim={dim} fate={out ? out.free.map((f, i) => (i === back ? null : f)) : undefined} />
        <div className={`cap wrap${tip ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{tip}</div>
        <p className="sr" role="status" aria-live="polite">
          {view.heard.slice(0, heard).map((w, k) => `${k === 0 ? 'The back' : `Place ${back - k + 1}`} said ${word(w)}.`).join(' ')}
        </p>
      </div>
      <div className="deck">
        {out ? (
          out.cracked
            ? <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
            : <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}><span className="ico" aria-hidden="true">{out.won ? '→' : '↺'}</span>{out.won ? 'next line' : 'again'}</button>
        ) : (
          <>
            <button className="act hatbtn black" onClick={() => say(true)} disabled={!ready}><span className="ico" aria-hidden="true">🎩</span>“black”</button>
            <button className="act hatbtn white" onClick={() => say(false)} disabled={!ready}><span className="ico" aria-hidden="true">🎩</span>“white”</button>
          </>
        )}
      </div>
    </>
  );
}

/**
 * The yard from the outside: every hat in plain sight, and what each of the six says.
 * Tap a hat to change it. It never says why anyone says what they say.
 */
export function HatsSandbox() {
  const [hats, setHats] = useState<boolean[]>(() => Array.from({ length: HAT_LINE }, () => Math.random() < 0.5));
  // Either plan is a plan: the back's meaning can be swapped.
  const [odd, setOdd] = useState(true);
  const words = hats.map((h, i) => (i === HAT_LINE - 1 ? hatBackWord(hats, odd) : h));
  return (
    <>
      <div className="scene skin-yard sandbox">
        <div className="wall" />
        <div className="ground" style={{ height: '24%' }} />
        <div className="arrow" aria-hidden="true">← front</div>
        <Line hats={hats} words={words} onHat={(i) => { sfx.pop(); setHats((prev) => prev.map((h, k) => (k === i ? !h : h))); }} />
        <div className="cap wrap on" role="status">the line, seen from the side. tap a hat to change it</div>
      </div>
      <div className="deck">
        <button className="act" onClick={() => { sfx.tap(); setHats(Array.from({ length: HAT_LINE }, () => Math.random() < 0.5)); }}><span className="ico" aria-hidden="true">↺</span>six new hats</button>
        <button className="act" onClick={() => { sfx.tap(); setOdd((o) => !o); }}><span className="ico" aria-hidden="true">⇄</span>the other plan</button>
      </div>
    </>
  );
}
