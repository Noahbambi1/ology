import { useEffect, useRef, useState } from 'react';
import {
  GUARDS_FACTS, GUARDS_FRAMES, chooseDoor, hearAnswer,
  type GuardsFact, type GuardsFrame, type GuardsQuestion, type GuardsVerdict, type Side,
} from '@ology/core';
import { CaveDoor, Dragon, DRAGON_INKS, Torch } from './art.js';
import { sfx } from './sound.js';

/**
 * The two dragons, staged. See ADR-0007 and the note at the top of `guards.ts`.
 *
 * The puzzle has been posed in words. The player picks a dragon, builds one question,
 * hears yes or no, and walks through a door. Nothing here decides anything: the answer
 * and what was behind the door both come from the core.
 */

const reduced =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 70) : n);

export const SIDE_NAMES = ['left', 'right'] as const;
export const FRAME_TEXT: Record<GuardsFrame, string> = {
  is: 'Is it true that',
  'other-say': 'Would the other dragon say that',
  'you-say': 'If I asked you, would you say that',
};
export const FACT_TEXT: Record<GuardsFact, string> = {
  'left-safe': 'the left door leads to the gold',
  'right-safe': 'the right door leads to the gold',
  'you-lie': 'you are the liar',
  'other-lies': 'the other dragon is the liar',
};
export const questionText = (q: Pick<GuardsQuestion, 'frame' | 'fact'>) =>
  `${FRAME_TEXT[q.frame]} ${FACT_TEXT[q.fact]}?`;

const next = <T,>(list: readonly T[], v: T) => list[(list.indexOf(v) + 1) % list.length];

interface Props {
  puzzle: unknown;
  cracks: boolean;
  onResult(won: boolean): void;
  onAgain(): void;
  onDone(): void;
}

export default function GuardsScene({ cracks, onResult, onAgain, onDone }: Props) {
  const [to, setTo] = useState<Side | null>(null);
  const [frame, setFrame] = useState<GuardsFrame>('is');
  const [fact, setFact] = useState<GuardsFact>('left-safe');
  /** The one question, once it has been asked, and what came back. */
  const [asked, setAsked] = useState<{ q: GuardsQuestion; answer: boolean | null } | null>(null);
  const [door, setDoor] = useState<Side | null>(null);
  const [verdict, setVerdict] = useState<GuardsVerdict | null>(null);
  const [done, setDone] = useState<'won' | 'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => pending.current.forEach(clearTimeout), []);
  const after = (fn: () => void, n: number) => { pending.current.push(setTimeout(fn, ms(n))); };

  const walked = door !== null;
  const answered = asked !== null && asked.answer !== null;
  const canAsk = asked === null && !walked;

  const ask = () => {
    if (to === null || !canAsk) return;
    const q: GuardsQuestion = { to, frame, fact };
    sfx.tap();
    setAsked({ q, answer: null });
    after(() => { sfx.think(); }, 350);
    after(() => { setAsked({ q, answer: hearAnswer(Math.random, q) }); sfx.pop(); }, 1100);
  };

  const walk = (d: Side) => {
    if (walked || (asked !== null && !answered)) return;
    const v = chooseDoor(Math.random, asked?.q ?? null, asked?.answer ?? null, d);
    sfx.step();
    setDoor(d);
    after(() => {
      setVerdict(v);
      onResult(v.won);
      if (!v.won) {
        sfx.lose();
        setCap({ text: 'a very long drop' });
        return setDone('lost');
      }
      sfx.win();
      setCap({ text: 'gold. and you knew', good: true });
      if (!cracks) return setDone('won');
      after(() => { sfx.win(); setCap({ text: 'cracked it!', good: true }); setDone('cracked'); }, 1500);
    }, 700);
  };

  const told = (side: Side) => (verdict ? (verdict.world.liar === side ? 'liar' : 'true') : null);
  const behind = (side: Side) =>
    verdict && door === side ? (verdict.world.safe === side ? 'gold' : 'drop') : null;

  const guard = (side: Side) => (
    <div className="gcol">
      <div className={`roar${answered && asked?.q.to === side ? ' on' : ''}`} role="status" aria-live="polite">
        {answered && asked?.q.to === side ? (asked.answer ? 'YES' : 'NO') : ''}
      </div>
      <button
        className={`dragon${to === side && !walked ? ' picked' : ''}${asked && asked.answer === null && asked.q.to === side ? ' hum' : ''}`}
        onClick={() => { if (canAsk) { sfx.tap(); setTo(side); } }}
        disabled={!canAsk}
        aria-pressed={to === side}
        aria-label={`The ${SIDE_NAMES[side]} dragon${verdict ? (verdict.world.liar === side ? ', the liar' : ', the truth-teller') : ''}${canAsk ? '. Tap to ask it' : ''}`}
      >
        <Dragon side={side} told={told(side)} flip={side === 1} />
        {verdict && <span className={`tag ${told(side)}`}>{verdict.world.liar === side ? 'liar' : 'truth'}</span>}
      </button>
    </div>
  );

  const gate = (side: Side) => (
    <button
      className={`cdoor${door === side ? ' open' : ''}`}
      onClick={() => walk(side)}
      disabled={walked || (asked !== null && !answered)}
      aria-label={`The ${SIDE_NAMES[side]} door${behind(side) ? (behind(side) === 'gold' ? ': gold' : ': a long drop') : '. Tap to walk through'}`}
    >
      <CaveDoor open={behind(side)} />
    </button>
  );

  const q = asked?.q ?? (to !== null ? { to, frame, fact } : null);

  return (
    <>
      <div className="scene skin-cave">
        <div className="rock" />
        <Torch style={{ left: '7%', top: '17%' }} />
        <Torch style={{ right: '7%', top: '17%' }} />
        <div className="ground" style={{ height: '19%' }} />

        <div className="lair">
          {guard(0)}{gate(0)}{gate(1)}{guard(1)}
        </div>

        {asked && q && (
          <div className="ask" style={{ ['--tint' as string]: DRAGON_INKS[asked.q.to] }}>
            <small>you asked the {SIDE_NAMES[asked.q.to]} dragon</small>
            {questionText(asked.q)}
          </div>
        )}

        <div className={`cap${cap ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">
          {cap?.text}
        </div>
      </div>

      <div className="deck guards">
        {done === 'cracked' ? (
          <button className="act big" onClick={() => { sfx.tap(); onDone(); }}>
            <span className="ico" aria-hidden="true">★</span>done
          </button>
        ) : done !== null ? (
          <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}>
            <span className="ico" aria-hidden="true">{done === 'won' ? '▸' : '↺'}</span>
            {done === 'won' ? 'next' : 'again'}
          </button>
        ) : asked ? (
          <p className="tip">{answered ? 'pick a door' : '…'}</p>
        ) : to === null ? (
          <p className="tip">one question. tap a dragon to ask it</p>
        ) : (
          <div className="builder">
            <button className="seg" onClick={() => { sfx.tap(); setFrame(next(GUARDS_FRAMES, frame)); }} aria-label={`Start of the question: ${FRAME_TEXT[frame]}. Tap to change`}>
              {FRAME_TEXT[frame]}
            </button>
            <button className="seg" onClick={() => { sfx.tap(); setFact(next(GUARDS_FACTS, fact)); }} aria-label={`End of the question: ${FACT_TEXT[fact]}. Tap to change`}>
              {FACT_TEXT[fact]}?
            </button>
            <button className="act small" onClick={ask}>
              <span className="ico" aria-hidden="true">?</span>ask
            </button>
          </div>
        )}
      </div>
    </>
  );
}
