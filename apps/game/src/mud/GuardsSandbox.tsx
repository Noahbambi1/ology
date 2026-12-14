import { useState } from 'react';
import {
  GUARDS_FACTS, GUARDS_FRAMES, guardAnswer,
  type GuardsFact, type GuardsFrame, type GuardsWorld, type Side,
} from '@ology/core';
import { CaveDoor, Dragon, Torch } from './art.js';
import { FACT_TEXT, FRAME_TEXT, SIDE_NAMES } from './GuardsScene.js';
import { sfx } from './sound.js';

/**
 * The cave with the lights on. You decide which dragon lies and which door has the gold,
 * then ask anything as often as you like. It answers; it never says why.
 */

const next = <T,>(list: readonly T[], v: T) => list[(list.indexOf(v) + 1) % list.length];
const flip = (s: Side): Side => (s === 0 ? 1 : 0);

export default function GuardsSandbox() {
  const [world, setWorld] = useState<GuardsWorld>({ liar: 0, safe: 0 });
  const [to, setTo] = useState<Side>(0);
  const [frame, setFrame] = useState<GuardsFrame>('is');
  const [fact, setFact] = useState<GuardsFact>('left-safe');
  const answer = guardAnswer(world, { to, frame, fact });

  const guard = (side: Side) => (
    <div className="gcol">
      <div className={`roar${to === side ? ' on' : ''}`} role="status" aria-live="polite">
        {to === side ? (answer ? 'YES' : 'NO') : ''}
      </div>
      <button
        className="dragon"
        onClick={() => { sfx.tap(); setWorld((w) => ({ ...w, liar: flip(w.liar) })); }}
        aria-label={`The ${SIDE_NAMES[side]} dragon, the ${world.liar === side ? 'liar' : 'truth-teller'}. Tap to swap them`}
      >
        <Dragon side={side} told={world.liar === side ? 'liar' : 'true'} flip={side === 1} />
        <span className={`tag ${world.liar === side ? 'liar' : 'true'}`}>{world.liar === side ? 'liar' : 'truth'}</span>
      </button>
    </div>
  );

  const gate = (side: Side) => (
    <button
      className="cdoor open"
      onClick={() => { sfx.tap(); setWorld((w) => ({ ...w, safe: flip(w.safe) })); }}
      aria-label={`The ${SIDE_NAMES[side]} door: ${world.safe === side ? 'gold' : 'a long drop'}. Tap to swap them`}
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
        <div className="cap on" role="note">tap a dragon or a door to swap them</div>
      </div>

      <div className="deck guards">
        <div className="builder">
          <button className="seg" onClick={() => { sfx.tap(); setTo(flip(to)); }} aria-label={`Asking the ${SIDE_NAMES[to]} dragon. Tap to change`}>
            Ask the {SIDE_NAMES[to]} dragon:
          </button>
          <button className="seg" onClick={() => { sfx.tap(); setFrame(next(GUARDS_FRAMES, frame)); }} aria-label={`Start of the question: ${FRAME_TEXT[frame]}. Tap to change`}>
            {FRAME_TEXT[frame]}
          </button>
          <button className="seg" onClick={() => { sfx.tap(); setFact(next(GUARDS_FACTS, fact)); }} aria-label={`End of the question: ${FACT_TEXT[fact]}. Tap to change`}>
            {FACT_TEXT[fact]}?
          </button>
        </div>
      </div>
    </>
  );
}
