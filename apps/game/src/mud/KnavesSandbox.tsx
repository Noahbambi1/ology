import { useState } from 'react';
import { couldSay, type Claim, type ClaimKind } from '@ology/core';
import { CASTLE_INKS, CASTLE_NAMES, Castle, Cloud, GateKid, NatureIcon, type Nature } from './art.js';
import { Said } from './KnavesScene.js';
import { sfx } from './sound.js';

/**
 * A place to find out how knights and knaves talk. See ADR-0007.
 *
 * Two people whose natures you choose, in the open. Pick something for Red to say and
 * see whether Red, being what you made them, could ever say it. It never touches the
 * puzzle you were dealt and it never says why.
 */

const LINES: readonly ClaimKind[] = ['is-truthful', 'is-liar', 'same', 'different'];
const natureOf = (knight: boolean): Nature => (knight ? 'knight' : 'knave');

export default function KnavesSandbox() {
  const [types, setTypes] = useState<readonly boolean[]>([true, false]);
  const [line, setLine] = useState(0);
  const claim: Claim = { speaker: 0, kind: LINES[line], target: 1, other: null };
  const says = couldSay(claim, types);

  const flip = (i: number) => { sfx.tap(); setTypes((t) => t.map((v, k) => (k === i ? !v : v))); };
  const turn = (d: number) => { sfx.tap(); setLine((l) => (l + d + LINES.length) % LINES.length); };

  return (
    <>
      <div className="scene skin-castle sandbox">
        <div className="sky" />
        <Cloud width={90} style={{ left: '5%', top: '12%' }} />
        <Castle style={{ bottom: '19%' }} />
        <div className="ground" style={{ height: '19%' }} />

        <div className="gate" style={{ ['--n' as string]: 2 }}>
          {types.map((knight, i) => (
            <div key={i} className="col in">
              {i === 0
                ? <div className={`say${says ? '' : ' never'}`}><Said claim={claim} /></div>
                : <div className="say ghost" aria-hidden="true" />}
              <button
                className="who out"
                onClick={() => flip(i)}
                aria-label={`${CASTLE_NAMES[i]} is a ${natureOf(knight)}. Tap to change`}
              >
                <GateKid who={i} nature={natureOf(knight)} />
                <span className="nm" style={{ color: CASTLE_INKS[i] }}>{CASTLE_NAMES[i]}</span>
                <span className={`plac ${natureOf(knight)}`}><NatureIcon nature={natureOf(knight)} />{natureOf(knight)}</span>
              </button>
            </div>
          ))}
        </div>

        <div className={`cap on ${says ? 'good' : 'warn'}`} role="status" aria-live="polite">
          {says ? 'Red could say this' : 'Red could never say this'}
        </div>
      </div>

      <div className="deck">
        <button className="act small" onClick={() => turn(-1)} aria-label="Previous thing to say">
          <span className="ico" aria-hidden="true">←</span>say
        </button>
        <button className="act small" onClick={() => turn(1)} aria-label="Next thing to say">
          <span className="ico" aria-hidden="true">→</span>say
        </button>
      </div>
    </>
  );
}
