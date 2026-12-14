import { useState } from 'react';
import { BOX_COUNT, BOX_OPENS, boxesHiding, boxesOpen, boxesOver, boxesStart, boxesWon, type BoxRoom } from '@ology/core';
import { sfx } from './sound.js';

/**
 * The prisoners and the boxes: a bare room, ten numbered crates, five lids to lift. The
 * player is the last prisoner in and has forgotten the plan. Each crate, once opened,
 * stays open and shows its slip. Nothing can be taken back: a look is a look.
 */

export interface BoxesDeal { readonly me: number }
interface Props { puzzle: BoxesDeal; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function BoxesScene({ puzzle, cracks, onResult, onAgain, onDone }: Props) {
  const [room, setRoom] = useState<BoxRoom>(() => boxesStart(puzzle.me));
  const [out, setOut] = useState<{ won: boolean; cracked: boolean; was: number } | null>(null);

  const open = (box: number) => {
    if (out) return;
    const next = boxesOpen(room, box, Math.random);
    if (next === room) return;
    sfx.pop();
    setRoom(next);
    if (boxesOver(next)) {
      const won = boxesWon(next);
      onResult(won);
      if (won) sfx.win(); else sfx.lose();
      setOut({ won, cracked: won && cracks, was: boxesHiding(next) });
    }
  };

  const left = BOX_OPENS - room.opened.length;
  const cap = out ? (out.won ? `number ${room.me}, in box ${out.was}. ${out.cracked ? 'cracked it!' : 'everyone walks free'}` : `five boxes and no ${room.me}. it was in box ${out.was}`)
    : room.opened.length === 0 ? 'tap a box to open it' : '';

  return (
    <>
      <div className={`scene skin-gaol${out ? (out.won ? ' free' : ' shut') : ''}`}>
        <div className="bars" aria-hidden="true" />
        <div className="badge" role="img" aria-label={`You are prisoner number ${room.me}`}><small>you are</small><b>{room.me}</b></div>
        <div className="looks" role="status" aria-live="polite" aria-label={`${left} ${left === 1 ? 'box' : 'boxes'} left to open`}>
          {Array.from({ length: BOX_OPENS }, (_, i) => <i key={i} className={i < left ? 'on' : ''} />)}
        </div>
        <div className="crates" role="group" aria-label="The ten boxes">
          {Array.from({ length: BOX_COUNT }, (_, i) => {
            const box = i + 1, seen = room.opened.find((o) => o.box === box);
            const mine = seen?.holds === room.me, was = out && !out.won && out.was === box;
            return (
              <button key={box} className={`crate${seen ? ' open' : ''}${mine ? ' mine' : ''}${was ? ' was' : ''}`} onClick={() => open(box)} disabled={out !== null || seen !== undefined}
                aria-label={`Box ${box}${seen ? `: holds number ${seen.holds}` : was ? `: held your number, ${room.me}` : ', closed'}`}>
                <span className="lid" aria-hidden="true">{box}</span>
                <span className="slip" aria-hidden="true">{seen ? seen.holds : was ? room.me : ''}</span>
              </button>
            );
          })}
        </div>
        <div className={`cap wrap${cap ? ' on' : ''}${out ? (out.won ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap}</div>
      </div>
      <div className="deck">
        {out ? (
          out.cracked
            ? <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>
            : <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}><span className="ico" aria-hidden="true">↺</span>{out.won ? 'another night' : 'again'}</button>
        ) : (
          <button className="act big hold" disabled><span className="ico" aria-hidden="true">👁</span>{left} {left === 1 ? 'box' : 'boxes'} left to open</button>
        )}
      </div>
    </>
  );
}
