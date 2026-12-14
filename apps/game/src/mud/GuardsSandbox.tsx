import { useEffect, useRef, useState } from 'react';
import { askReply, type Asked, type GuardsWorld, type Side } from '@ology/core';
import AskBox, { SIDE_NAMES, heardAs, replyText } from './AskBox.js';
import { CaveDoor, Dragon, Torch } from './art.js';
import { sfx } from './sound.js';
import { understand } from './understand.js';

/**
 * The cave with the lights on. You decide which dragon lies and which door has the gold,
 * then ask either dragon anything, as often as you like. It answers; it never says why.
 */

const flip = (s: Side): Side => (s === 0 ? 1 : 0);
const GROWL = {
  cant: 'it only growls. ask something it can answer with yes, no, or by pointing',
  offline: 'it cannot hear you. no connection: try plainer words',
  slow: 'it needs a moment. try again shortly',
} as const;

export default function GuardsSandbox() {
  const [world, setWorld] = useState<GuardsWorld>({ liar: 0, safe: 0 });
  const [to, setTo] = useState<Side>(0);
  const [thinking, setThinking] = useState(false);
  const [asked, setAsked] = useState<{ text: string; q: Asked } | null>(null);
  const [growl, setGrowl] = useState<string | null>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const ask = async (text: string) => {
    sfx.tap(); sfx.think();
    setGrowl(null);
    setThinking(true);
    const u = await understand(text);
    if (!alive.current) return;
    setThinking(false);
    if (!u.ok) { sfx.stay(); setAsked(null); setGrowl(GROWL[u.why]); return; }
    sfx.pop();
    setAsked({ text, q: u.q });
  };

  // The question stays up while the player swaps things round: the reply follows the world.
  const guard = (side: Side) => {
    const shout = asked && to === side ? replyText(askReply(world, side, asked.q), side) : '';
    return (
      <div className="gcol">
        <div className={`roar${shout ? ' on' : ''}${shout.length > 3 ? ' long' : ''}`} role="status" aria-live="polite">{shout}</div>
        <button
          className={`dragon${to === side && !shout ? ' picked' : ''}${thinking && to === side ? ' hum' : ''}`}
          onClick={() => { sfx.tap(); setTo(side); }}
          aria-pressed={to === side}
          aria-label={`The ${SIDE_NAMES[side]} dragon, the ${world.liar === side ? 'liar' : 'truth-teller'}. Tap to ask this one`}
        >
          <Dragon side={side} told={world.liar === side ? 'liar' : 'true'} flip={side === 1} />
          <span className={`tag ${world.liar === side ? 'liar' : 'true'}`}>{world.liar === side ? 'liar' : 'truth'}</span>
        </button>
      </div>
    );
  };

  const gate = (side: Side) => (
    <button
      className="cdoor open"
      onClick={() => { sfx.tap(); setWorld((w) => ({ ...w, safe: flip(w.safe) })); }}
      aria-label={`The ${SIDE_NAMES[side]} door: ${world.safe === side ? 'gold' : 'a long drop'}. Tap to swap the doors`}
    >
      <CaveDoor open={world.safe === side ? 'gold' : 'drop'} />
    </button>
  );

  return (
    <>
      <div className="scene skin-cave sandbox">
        <div className="rock" />
        <Torch style={{ left: '7%', top: '17%' }} />
        <Torch style={{ right: '7%', top: '17%' }} />
        <div className="ground" style={{ height: '19%' }} />
        <div className="lair">{guard(0)}{gate(0)}{gate(1)}{guard(1)}</div>
        {asked && (
          <div className="ask">
            <small>you asked the {SIDE_NAMES[to]} dragon</small>
            {asked.text}
            <em>it heard: {heardAs(asked.q)}</em>
          </div>
        )}
        <div className="cap on" role="note">{growl ?? 'tap a door to swap the gold'}</div>
      </div>

      <div className="deck guards">
        <button className="act small swap" onClick={() => { sfx.tap(); setWorld((w) => ({ ...w, liar: flip(w.liar) })); }} aria-label="Swap which dragon is the liar">
          <span className="ico" aria-hidden="true">⇄</span>swap liar
        </button>
        <AskBox to={to} busy={thinking} onAsk={ask} />
      </div>
    </>
  );
}
