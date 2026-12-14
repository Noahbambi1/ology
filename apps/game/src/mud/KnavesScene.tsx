import { useEffect, useRef, useState } from 'react';
import { judgeKnaves, type Claim, type KnavesPuzzle } from '@ology/core';
import { CASTLE_INKS, CASTLE_NAMES, Castle, Cloud, GateKid, NatureIcon, type Nature } from './art.js';
import { sfx } from './sound.js';

/**
 * One deal of knights and knaves, staged. See ADR-0007.
 *
 * The puzzle has been posed in words. Here the three say their one thing each and the
 * player hangs a label on every one of them, then commits. The only feedback is who
 * they really were. Whether the labels are right is decided by `judgeKnaves` in the core.
 */

const reduced =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 70) : n);

const Name = ({ who }: { who: number }) => (
  <b className="nm" style={{ color: CASTLE_INKS[who] }}>{CASTLE_NAMES[who]}</b>
);

/** A statement, the way it would be said. Names are coloured to match who they mean. */
export function Said({ claim }: { claim: Claim }) {
  const t = <Name who={claim.target} />;
  const u = claim.other !== null ? <Name who={claim.other} /> : null;
  switch (claim.kind) {
    case 'is-liar': return <>{t} is a knave.</>;
    case 'is-truthful': return <>{t} is a knight.</>;
    case 'same': return <>{t} and I are the same kind.</>;
    case 'different': return <>{t} and I are different kinds.</>;
    case 'both-truthful': return <>{t} and {u} are both knights.</>;
    case 'one-lies': return <>At least one of {t} and {u} is a knave.</>;
  }
}

/** The same statement as plain text, for screen readers. */
export function saidText(claim: Claim): string {
  const t = CASTLE_NAMES[claim.target];
  const u = claim.other !== null ? CASTLE_NAMES[claim.other] : '';
  switch (claim.kind) {
    case 'is-liar': return `${t} is a knave.`;
    case 'is-truthful': return `${t} is a knight.`;
    case 'same': return `${t} and I are the same kind.`;
    case 'different': return `${t} and I are different kinds.`;
    case 'both-truthful': return `${t} and ${u} are both knights.`;
    case 'one-lies': return `At least one of ${t} and ${u} is a knave.`;
  }
}

const natureOf = (knight: boolean): Nature => (knight ? 'knight' : 'knave');

interface Props {
  puzzle: KnavesPuzzle;
  /** True when winning this deal completes the run. */
  cracks: boolean;
  onResult(won: boolean): void;
  onAgain(): void;
  onDone(): void;
}

export default function KnavesScene({ puzzle: p, cracks, onResult, onAgain, onDone }: Props) {
  /** How many of them have walked up and spoken. */
  const [spoken, setSpoken] = useState(0);
  const [labels, setLabels] = useState<readonly (boolean | null)[]>(() => p.claims.map(() => null));
  /** How many have been unmasked; -1 until the player commits. */
  const [shown, setShown] = useState(-1);
  const [done, setDone] = useState<'won' | 'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good: boolean } | null>(null);

  useEffect(() => {
    const timers = p.claims.map((_, i) =>
      setTimeout(() => { setSpoken(i + 1); sfx.think(); }, ms(350 + i * 650)));
    return () => timers.forEach(clearTimeout);
  }, [p]);

  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => pending.current.forEach(clearTimeout), []);
  const after = (fn: () => void, n: number) => { pending.current.push(setTimeout(fn, ms(n))); };

  const ready = spoken === p.n && shown < 0;
  const committed = shown >= 0;
  const verdict = committed ? judgeKnaves(p, labels.map((l) => l === true)) : null;

  const label = (i: number) => {
    if (!ready) return;
    sfx.tap();
    setLabels((prev) => prev.map((l, k) => (k === i ? !(l ?? false) : l)));
  };

  const commit = () => {
    const v = judgeKnaves(p, labels.map((l) => l === true));
    sfx.tap();
    setShown(0);
    p.claims.forEach((_, i) => after(() => { setShown(i + 1); sfx.pop(); }, 450 + i * 520));
    const end = 450 + p.n * 520 + 250;
    after(() => {
      onResult(v.won);
      if (!v.won) {
        sfx.lose();
        const wrong = v.right.filter((r) => !r).length;
        setCap({ text: wrong === p.n ? 'all three wrong' : wrong === 1 ? 'one of them fooled you' : 'two of them fooled you', good: false });
        return setDone('lost');
      }
      sfx.win();
      setCap({ text: 'all three. you knew', good: true });
      if (!cracks) return setDone('won');
      after(() => { sfx.win(); setCap({ text: 'cracked it!', good: true }); setDone('cracked'); }, 1500);
    }, end);
  };

  const all = labels.every((l) => l !== null);

  return (
    <>
      <div className="scene skin-castle">
        <div className="sky" />
        <Cloud width={90} style={{ left: '5%', top: '12%' }} />
        <Cloud width={70} style={{ right: '6%', top: '20%' }} />
        <Castle style={{ bottom: '19%' }} />
        <div className="ground" style={{ height: '19%' }} />

        <div className="gate" style={{ ['--n' as string]: p.n }}>
          {p.claims.map((claim, i) => {
            const unmasked = shown > i;
            const mine = labels[i];
            return (
              <div key={i} className={`col${spoken > i ? ' in' : ''}`}>
                <div className="say" role="note" aria-label={`${CASTLE_NAMES[i]} says: ${saidText(claim)}`}>
                  <Said claim={claim} />
                </div>
                <button
                  className={`who${unmasked ? ' out' : ''}`}
                  onClick={() => label(i)}
                  disabled={!ready}
                  aria-label={
                    unmasked
                      ? `${CASTLE_NAMES[i]} is a ${natureOf(p.types[i])}`
                      : `${CASTLE_NAMES[i]}: ${mine === null ? 'not labelled' : `labelled ${natureOf(mine)}`}. Tap to change`
                  }
                >
                  <GateKid who={i} nature={unmasked ? natureOf(p.types[i]) : null} />
                  <span className="nm" style={{ color: CASTLE_INKS[i] }}>{CASTLE_NAMES[i]}</span>
                  <span className={`plac${mine === null ? ' blank' : mine ? ' knight' : ' knave'}${unmasked && verdict ? (verdict.right[i] ? ' right' : ' wrong') : ''}`}>
                    {mine === null ? '?' : <><NatureIcon nature={natureOf(mine)} />{natureOf(mine)}</>}
                    {unmasked && verdict && <i className="stamp" aria-hidden="true">{verdict.right[i] ? '✓' : '✗'}</i>}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        <div className={`cap${cap ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">
          {cap?.text}
        </div>
      </div>

      <div className="deck">
        {done === null ? (
          <button className="act big" disabled={!ready || !all} onClick={commit}>
            <span className="ico" aria-hidden="true">🔒</span>
            {all || !ready ? 'lock it in' : 'label all three'}
          </button>
        ) : done === 'cracked' ? (
          <button className="act big" onClick={() => { sfx.tap(); onDone(); }}>
            <span className="ico" aria-hidden="true">★</span>done
          </button>
        ) : (
          <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}>
            <span className="ico" aria-hidden="true">{done === 'won' ? '▸' : '↺'}</span>
            {done === 'won' ? 'next' : 'again'}
          </button>
        )}
      </div>
    </>
  );
}
