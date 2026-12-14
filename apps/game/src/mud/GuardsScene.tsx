import { useEffect, useRef, useState } from 'react';
import { askChooseDoor, askHear, type Asked, type GuardsVerdict, type Reply, type Side } from '@ology/core';
import AskBox, { SIDE_NAMES, heardAs, replyText } from './AskBox.js';
import { CaveDoor, Dragon, DRAGON_INKS, Torch } from './art.js';
import { sfx } from './sound.js';
import { understand } from './understand.js';

/**
 * The two dragons, staged. See ADR-0007 and the notes at the top of `guards.ts` and
 * `ask.ts`.
 *
 * The puzzle has been posed in words. The player picks a dragon and types one question
 * in their own words. No menu, no tiles: the question is theirs to think of. A dragon
 * that cannot make sense of it growls and the question is not used up. Nothing here
 * decides anything: the reply and what was behind the door both come from the core.
 */

const reduced =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 70) : n);

const GROWL = {
  cant: 'it only growls. ask something it can answer with yes, no, or by pointing',
  offline: 'it cannot hear you. no connection: try plainer words',
  slow: 'it needs a moment. try again shortly',
} as const;

interface Props {
  puzzle: unknown;
  cracks: boolean;
  onResult(won: boolean): void;
  onAgain(): void;
  onDone(): void;
}

export default function GuardsScene({ cracks, onResult, onAgain, onDone }: Props) {
  const [to, setTo] = useState<Side | null>(null);
  const [thinking, setThinking] = useState(false);
  /** The one question, once it has been understood, and what came back. */
  const [asked, setAsked] = useState<{ to: Side; text: string; q: Asked; reply: Reply | null } | null>(null);
  const [door, setDoor] = useState<Side | null>(null);
  const [verdict, setVerdict] = useState<GuardsVerdict | null>(null);
  const [done, setDone] = useState<'won' | 'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const alive = useRef(true);
  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; pending.current.forEach(clearTimeout); }; }, []);
  const after = (fn: () => void, n: number) => { pending.current.push(setTimeout(fn, ms(n))); };

  const walked = door !== null;
  const answered = asked !== null && asked.reply !== null;
  const canAsk = asked === null && !walked && !thinking;

  const ask = async (text: string) => {
    if (to === null || !canAsk) return;
    const dragon = to;
    sfx.tap();
    setCap(null);
    setThinking(true);
    sfx.think();
    const u = await understand(text);
    if (!alive.current) return;
    setThinking(false);
    if (!u.ok) { sfx.stay(); setCap({ text: GROWL[u.why] }); return; }
    setAsked({ to: dragon, text, q: u.q, reply: null });
    after(() => { setAsked({ to: dragon, text, q: u.q, reply: askHear(Math.random, dragon, u.q) }); sfx.pop(); }, 700);
  };

  const walk = (d: Side) => {
    if (walked || thinking || (asked !== null && !answered)) return;
    const v = askChooseDoor(Math.random, asked && asked.reply ? { to: asked.to, q: asked.q, reply: asked.reply } : null, d);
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

  const guard = (side: Side) => {
    const shout = answered && asked?.to === side && asked.reply ? replyText(asked.reply, side) : '';
    return (
      <div className="gcol">
        <div className={`roar${shout ? ' on' : ''}${shout.length > 3 ? ' long' : ''}`} role="status" aria-live="polite">{shout}</div>
        <button
          className={`dragon${to === side && !walked && !asked ? ' picked' : ''}${(thinking && to === side) || (asked && asked.reply === null && asked.to === side) ? ' hum' : ''}`}
          onClick={() => { if (canAsk) { sfx.tap(); setTo(side); setCap(null); } }}
          disabled={!canAsk}
          aria-pressed={to === side}
          aria-label={`The ${SIDE_NAMES[side]} dragon${verdict ? (verdict.world.liar === side ? ', the liar' : ', the truth-teller') : ''}${canAsk ? '. Tap to ask it' : ''}`}
        >
          <Dragon side={side} told={told(side)} flip={side === 1} />
          {verdict && <span className={`tag ${told(side)}`}>{verdict.world.liar === side ? 'liar' : 'truth'}</span>}
        </button>
      </div>
    );
  };

  const gate = (side: Side) => (
    <button
      className={`cdoor${door === side ? ' open' : ''}`}
      onClick={() => walk(side)}
      disabled={walked || thinking || (asked !== null && !answered)}
      aria-label={`The ${SIDE_NAMES[side]} door${behind(side) ? (behind(side) === 'gold' ? ': gold' : ': a long drop') : '. Tap to walk through'}`}
    >
      <CaveDoor open={behind(side)} />
    </button>
  );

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

        {asked && (
          <div className="ask" style={{ ['--tint' as string]: DRAGON_INKS[asked.to] }}>
            <small>you asked the {SIDE_NAMES[asked.to]} dragon</small>
            {asked.text}
            <em>it heard: {heardAs(asked.q)}</em>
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
          <p className="tip">one question, in your own words. tap a dragon to ask it</p>
        ) : (
          <AskBox to={to} busy={thinking} onAsk={ask} />
        )}
      </div>
    </>
  );
}
