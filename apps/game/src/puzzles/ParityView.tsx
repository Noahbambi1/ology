import { useEffect, useRef, useState } from 'react';
import { parityLine, type ParityPuzzle, type ParitySkin } from '@ology/core';
import { Actions, HatFigure } from '../components.js';
import type { ViewProps } from './types.js';

const reduced =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The calls behind the player resolve one at a time, so the protocol is visibly running
 * rather than described. By the time it reaches the player they have watched it work.
 */
export default function ParityView({ level, onResolve }: ViewProps) {
  const puzzle = level.puzzle as ParityPuzzle;
  const skin = level.skin as ParitySkin;

  const [revealed, setRevealed] = useState<number>(puzzle.n + 1);
  const [ready, setReady] = useState(false);
  const [own, setOwn] = useState<boolean | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const step = reduced ? 90 : 460;
    const positions: number[] = [];
    for (let i = puzzle.n; i > puzzle.me; i--) positions.push(i);

    positions.forEach((pos, k) => {
      timers.current.push(setTimeout(() => setRevealed(pos), step * k + 260));
    });
    timers.current.push(
      setTimeout(() => setReady(true), step * positions.length + 320),
    );
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, [puzzle.n, puzzle.me]);

  const colourName = (a: boolean) => (a ? skin.colourA : skin.colourB);

  const answer = (guess: boolean) => {
    setOwn(guess);
    setTimeout(
      () => onResolve(parityLine.verify(puzzle, guess), parityLine.explain(puzzle, skin)),
      reduced ? 60 : 420,
    );
  };

  return (
    <>
      <div className="signal">
        The one at the back sees positions 1 to {puzzle.n - 1} and calls{' '}
        <b>{colourName(puzzle.announced === 1)}</b> — by the agreed protocol, that means the
        number of <b>{skin.colourA}</b> among them is{' '}
        <b>{puzzle.announced === 1 ? 'odd' : 'even'}</b>.
      </div>

      <div className="lineup">
        {Array.from({ length: puzzle.n }, (_, k) => {
          const pos = k + 1;
          const isMe = pos === puzzle.me;
          const visible = pos < puzzle.me;
          const called = pos >= revealed ? puzzle.calls[pos] : null;
          const hat = isMe ? (own === null ? null : own) : visible ? puzzle.hats[pos - 1] : null;
          return (
            <div className={`slot${isMe ? ' me' : ''}`} key={pos}>
              <HatFigure colourA={hat} name={`position ${pos}`} isMe={isMe} />
              <div className={`called${called === null ? '' : called ? ' a' : ' b'}`}>
                {called === null ? '' : colourName(called)}
              </div>
              <div className="pos">{isMe ? 'you' : `#${pos}`}</div>
            </div>
          );
        })}
      </div>

      <Actions>
        <button className="btn mark" disabled={!ready || own !== null} onClick={() => answer(true)}>
          My hat is {skin.colourA}
        </button>
        <button className="btn clear" disabled={!ready || own !== null} onClick={() => answer(false)}>
          My hat is {skin.colourB}
        </button>
      </Actions>
      <p className="note">
        You see every hat ahead of you and none behind — but you hear every call.
      </p>
    </>
  );
}
