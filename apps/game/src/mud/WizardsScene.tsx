import { useEffect, useRef, useState } from 'react';
import { WIZARDS, wizardJudge, wizardView, wizardsSay, type WizardDeal, type WizardSays } from '@ology/core';
import { sfx } from './sound.js';

/**
 * Three hats in a row, staged as three wizards facing left on a tower top. The player
 * sees the hats in front of their place, hears the answers given behind it, and gives
 * their own: red, blue, or "I can't know". Then every hat is shown.
 */

const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 60) : n);
const ROBES = ['#9b6bd0', '#19b4a6', '#ff9f43'];
const WORD: Record<WizardSays, string> = { red: 'red', blue: 'blue', unsure: '?' };
const SPOKEN: Record<WizardSays, string> = { red: 'red', blue: 'blue', unsure: 'I can’t know' };

/** A wizard side on, facing the front. `hat` null is a hat this place cannot see. */
export function Wizard({ who, hat, dim }: { who: number; hat: boolean | null; dim?: boolean }) {
  return (
    <svg viewBox="0 0 70 130" aria-hidden="true" opacity={dim ? 0.45 : 1}>
      <g stroke="#2f2a24" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M14 126 L22 72 Q22 64 35 64 Q48 64 48 72 L56 126 Z" fill={ROBES[who % ROBES.length]} />
        <path d="M35 76 V126" stroke="#2f2a2433" />
        <circle cx="35" cy="54" r="14" fill="#ffe0bd" />
        <path d="M24 60 Q22 84 30 92 Q36 82 40 66 Z" fill="#fff" />
        <circle cx="28" cy="52" r="2.2" fill="#2f2a24" stroke="none" />
        <path d="M12 44 H58" strokeWidth="5" />
        <path d="M18 44 Q30 30 38 4 Q48 26 52 44 Z" fill={hat === null ? '#c9c2b0' : hat ? '#ff5d73' : '#4db5f0'} strokeDasharray={hat === null ? '4 4' : undefined} />
        {hat === null
          ? <text x="36" y="39" textAnchor="middle" fontSize="15" fontWeight="700" fill="#2f2a24" stroke="none">?</text>
          : <path d="M36 24 l2 5 5 .5 -4 3.5 1.2 5 -4.2 -2.8 -4.2 2.8 1.2 -5 -4 -3.5 5 -.5 z" fill="#ffd23f" strokeWidth="1.6" />}
      </g>
    </svg>
  );
}

interface LineProps {
  hats: readonly (boolean | null)[];
  said: readonly (WizardSays | null)[];
  me?: number;
  dim?: readonly boolean[];
  onHat?: (i: number) => void;
}

export function WizardLine({ hats, said, me, dim, onHat }: LineProps) {
  return (
    <div className="wizline">
      {hats.map((hat, i) => {
        const where = i === hats.length - 1 ? 'at the back' : i === 0 ? 'at the front' : 'in the middle';
        const label = `${i === me ? 'You, ' : ''}${where}: ${hat === null ? 'hat not seen' : `${hat ? 'red' : 'blue'} hat`}${said[i] ? `, said ${SPOKEN[said[i] as WizardSays]}` : ''}`;
        const body = <Wizard who={i} hat={hat} dim={dim?.[i]} />;
        return (
          <div key={i} className={`wcol${i === me ? ' mine' : ''}`}>
            <span className={`wsay${said[i] ? ` on ${said[i]}` : ''}`} aria-hidden="true">{said[i] ? WORD[said[i] as WizardSays] : ''}</span>
            {onHat ? <button className="wman" onClick={() => onHat(i)} aria-label={`${label}. Tap to change the hat`}>{body}</button> : <span className="wman" role="img" aria-label={label}>{body}</span>}
            <i className="wtag" aria-hidden="true">{i === me ? 'you' : ''}</i>
          </div>
        );
      })}
    </div>
  );
}

function Tower() {
  return (
    <>
      <div className="stars" aria-hidden="true" />
      <div className="battlement" aria-hidden="true" />
      <div className="arrow" aria-hidden="true">← front</div>
    </>
  );
}

interface Props { puzzle: WizardDeal; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function WizardsScene({ puzzle: d, cracks, onResult, onAgain, onDone }: Props) {
  const back = WIZARDS - 1;
  const view = wizardView(d);
  const [said, setSaid] = useState<(WizardSays | null)[]>(() => Array(WIZARDS).fill(null));
  const [heard, setHeard] = useState(0);
  const [mine, setMine] = useState<WizardSays | null>(null);
  const [out, setOut] = useState<{ won: boolean; cracked: boolean; right: WizardSays } | null>(null);

  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, t: number) => { pending.current.push(setTimeout(fn, ms(t))); };
  useEffect(() => {
    view.heard.forEach((w, k) => later(() => { setSaid((p) => p.map((x, i) => (i === back - k ? w : x))); setHeard(k + 1); sfx.tap(); }, 700 + k * 850));
    return () => pending.current.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ready = heard >= view.heard.length && mine === null;

  const say = (w: WizardSays) => {
    if (!ready) return;
    const v = wizardJudge(d, w);
    sfx.step();
    setMine(w);
    setSaid((p) => p.map((x, i) => (i === d.me ? w : x)));
    later(() => {
      // The ones in front answer as they would have, had the player answered perfectly.
      setSaid(wizardsSay(d.hats).map((x, i) => (i === d.me ? w : x)));
      onResult(v.won);
      if (v.won) sfx.win(); else sfx.lose();
      setOut({ won: v.won, cracked: v.won && cracks, right: v.right });
    }, 800);
  };

  const hats = d.hats.map((h, i) => (out || i < d.me ? h : null));
  const dim = d.hats.map((_, i) => !out && i > d.me);
  const colour = d.hats[d.me] ? 'red' : 'blue';
  const cap = out
    ? (out.cracked ? 'three wizards, three right answers. cracked it!'
      : out.won ? (out.right === 'unsure' ? `right. it was ${colour}, and you could not have known` : 'right')
      : out.right === 'unsure' ? `your hat was ${colour}, but you could not have known that` : `your hat was ${colour}, and you could have known`)
    : mine ? '' : !ready ? 'behind you…' : d.me === back ? 'you are at the back. you answer first' : 'your answer';

  return (
    <>
      <div className={`scene skin-wiz${out ? ' turned' : ''}`}>
        <Tower />
        <WizardLine hats={hats} said={said} me={d.me} dim={dim} />
        <div className={`cap wrap${cap ? ' on' : ''}${out ? (out.won ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap}</div>
        <p className="sr" role="status" aria-live="polite">{view.heard.slice(0, heard).map((w, k) => `${k === 0 && d.me !== back ? 'The back' : 'The middle'} said ${SPOKEN[w]}.`).join(' ')}</p>
      </div>
      <div className="deck">
        {out ? (
          out.cracked
            ? <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
            : <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}><span className="ico" aria-hidden="true">{out.won ? '→' : '↺'}</span>{out.won ? 'next line' : 'again'}</button>
        ) : (
          <>
            <button className="act wizbtn red" onClick={() => say('red')} disabled={!ready}>“red”</button>
            <button className="act wizbtn unsure" onClick={() => say('unsure')} disabled={!ready}>“I can’t know”</button>
            <button className="act wizbtn blue" onClick={() => say('blue')} disabled={!ready}>“blue”</button>
          </>
        )}
      </div>
    </>
  );
}

/** The tower top seen from the side: every hat in plain sight, and what each wizard answers. */
export function WizardsSandbox() {
  const [hats, setHats] = useState<boolean[]>([true, false, true]);
  const blue = hats.filter((h) => !h).length;
  const flip = (i: number) => {
    const next = hats.map((h, k) => (k === i ? !h : h));
    if (next.filter((h) => !h).length > 2) return sfx.stay();   // there are only two blue hats
    sfx.pop();
    setHats(next);
  };
  return (
    <>
      <div className="scene skin-wiz sandbox">
        <Tower />
        <WizardLine hats={hats} said={wizardsSay(hats)} onHat={flip} />
        <div className="cap wrap on" role="status">seen from the side. tap a hat to change it{blue === 2 ? ' (only two are blue)' : ''}</div>
      </div>
      <div className="deck">
        <button className="act big" onClick={() => { sfx.tap(); setHats([true, true, true]); }}><span className="ico" aria-hidden="true">↺</span>all red</button>
      </div>
    </>
  );
}
