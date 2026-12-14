import { useState } from 'react';
import { knaves, type Claim, type KnavesPuzzle, type KnavesSkin, claimText } from '@ology/core';
import { Actions, Avatar } from '../components.js';
import type { ViewProps } from './types.js';

/**
 * Claims render as symbol strings, not sentences (ADR-0004). "Boris and I are not the
 * same kind" becomes [B] [≠] [•]. The sentence is still present as the accessible label
 * so a screen reader gets the full statement.
 */
function ClaimRow({ claim, skin }: { claim: Claim; skin: KnavesSkin }) {
  const target = (
    <Avatar index={claim.target} label={skin.names[claim.target]} initial={skin.initials[claim.target]} />
  );
  const other =
    claim.other !== null ? (
      <Avatar index={claim.other} label={skin.names[claim.other]} initial={skin.initials[claim.other]} />
    ) : null;
  const self = <Avatar index={claim.speaker} label="the speaker" self />;

  let body: React.ReactNode;
  switch (claim.kind) {
    case 'is-liar':
      body = (<>{target}<span className="glyph no">✕</span></>);
      break;
    case 'is-truthful':
      body = (<>{target}<span className="glyph yes">✓</span></>);
      break;
    case 'same':
      body = (<>{target}<span className="glyph">=</span>{self}</>);
      break;
    case 'different':
      body = (<>{target}<span className="glyph no">≠</span>{self}</>);
      break;
    case 'both-truthful':
      body = (<>{target}<span className="glyph">+</span>{other}<span className="glyph yes">✓</span></>);
      break;
    case 'one-lies':
      body = (<>{target}<span className="glyph">+</span>{other}<span className="badge">≥1</span><span className="glyph no">✕</span></>);
      break;
  }

  return (
    <div className="claim" role="img" aria-label={claimText(claim, skin)}>
      {body}
    </div>
  );
}

export default function KnavesView({ level, onResolve }: ViewProps) {
  const puzzle = level.puzzle as KnavesPuzzle;
  const skin = level.skin as KnavesSkin;
  const [answer, setAnswer] = useState<(boolean | null)[]>(() => Array(puzzle.n).fill(null));
  const [error, setError] = useState('');

  const submit = () => {
    if (answer.some((a) => a === null)) {
      setError('Label every one of them first.');
      return;
    }
    const ok = knaves.verify(puzzle, answer as boolean[]);
    onResolve(ok, knaves.explain(puzzle, skin));
  };

  return (
    <>
      <div className="says">
        {puzzle.claims.map((claim) => (
          <div className="say" key={claim.speaker}>
            <div className="speaker">
              <Avatar
                index={claim.speaker}
                label={skin.names[claim.speaker]}
                initial={skin.initials[claim.speaker]}
              />
              <span className="who">{skin.names[claim.speaker]}</span>
            </div>
            <ClaimRow claim={claim} skin={skin} />
            <div className="pick">
              {([[true, skin.truthful, 'truth'], [false, skin.liar, 'lie']] as const).map(
                ([value, label, cls]) => (
                  <button
                    key={label}
                    className={answer[claim.speaker] === value ? `on ${cls}` : ''}
                    aria-pressed={answer[claim.speaker] === value}
                    onClick={() => {
                      const next = answer.slice();
                      next[claim.speaker] = value;
                      setAnswer(next);
                      setError('');
                    }}
                  >
                    {label}
                  </button>
                ),
              )}
            </div>
          </div>
        ))}
      </div>

      <Actions>
        <button className="btn primary" onClick={submit}>Submit</button>
      </Actions>
      <p className="err">{error}</p>
      <p className="note">
        Exactly one assignment makes every speaker's nature agree with what they said.
      </p>
    </>
  );
}
