import { useLayoutEffect, useRef, useState } from 'react';
import { sandboxRound } from '@ology/core';
import { place, type Layout } from './Scene.js';
import type { SceneSkin } from './skins.js';
import { sfx } from './sound.js';

/**
 * A blank patch of paper for thinking on. See ADR-0007.
 *
 * Set up any line-up you like and ask the question as many times as you like. You are
 * not in it: you watch from outside, so you can see every forehead. It answers with what
 * perfect thinkers would do and never with why. Trying a smaller case first is still the
 * way into this puzzle — but here it has to be the player's own idea.
 */

const MAX = 5;

export default function Sandbox({ skin }: { skin: SceneSkin }) {
  const [states, setStates] = useState<readonly boolean[]>([true, false, false]);
  const [asked, setAsked] = useState(0);
  const [gone, setGone] = useState<readonly number[]>([]);
  const [hop, setHop] = useState(0);
  const [lay, setLay] = useState<Layout | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const n = states.length;

  useLayoutEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    const measure = () => setLay(place(el.clientWidth, el.clientHeight, n));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [n]);

  const reset = (next: readonly boolean[]) => { setStates(next); setAsked(0); setGone([]); };
  const toggle = (i: number) => {
    const next = states.map((m, k) => (k === i ? !m : m));
    // The teacher never lies: somebody has to be muddy.
    if (!next.some(Boolean)) { sfx.lose(); return; }
    sfx.tap();
    reset(next);
  };
  const resize = (d: number) => {
    sfx.tap();
    if (d > 0) return reset([...states, false]);
    const next = states.slice(0, -1);
    reset(next.some(Boolean) ? next : next.map((_, k) => k === 0));
  };
  const ask = () => {
    const round = asked + 1;
    const movers = sandboxRound(states, round);
    setAsked(round);
    if (movers.length) { sfx.step(); setGone(movers); }
    else { sfx.stay(); setHop((h) => h + 1); }
  };

  const over = gone.length > 0;
  // In the sandbox nobody is "you", so the line is drawn in plain left-to-right order.
  const order = lay ? [...lay.x].sort((a, b) => a - b) : [];

  return (
    <>
      <div className={`scene skin-${skin.id} sandbox`} ref={sceneRef}>
        <div className="sky" />
        {lay && skin.backdrop(lay.ground)}
        {lay && (
          <>
            <div
              className="sign on"
              style={{ left: lay.signX, bottom: lay.ground, ['--post' as string]: `${lay.post}px` }}
              role="img"
              aria-label={skin.signLabel}
            >
              <div className="board"><b>≥1</b><skin.SignFace /></div>
              <div className="post" />
            </div>
            <svg className="hill" viewBox="0 0 400 22" preserveAspectRatio="none" style={{ bottom: lay.ground }} aria-hidden="true">
              <path
                d="M0 16 Q50 7 100 14 Q150 20 200 12 Q250 5 300 14 Q350 20 400 11 L400 22 L0 22 Z"
                fill="var(--rim)" stroke="#2f2a24" strokeWidth="3" strokeLinejoin="round"
              />
            </svg>
            <div className="ground" style={{ height: lay.ground }} />
            <div className="cast" style={{ bottom: lay.ground, ['--fw' as string]: `${lay.fw}px` }}>
              {states.map((marked, i) => (
                <button
                  key={`${i}:${gone.includes(i) ? 'g' : hop}`}
                  className={`kid tap${gone.includes(i) ? ' fwd' : hop > 0 && asked > 0 ? ' hop' : ''}`}
                  style={{ left: order[i] }}
                  onClick={() => toggle(i)}
                  aria-label={`${skin.t.aria(i + 1, marked)}. Tap to change`}
                  aria-pressed={marked}
                >
                  <skin.Front who={i + 1} marked={marked} />
                </button>
              ))}
            </div>
          </>
        )}
        <div className="cap on" role="status" aria-live="polite">
          {asked === 0 ? 'tap a kid to change them' : `asked ${asked} ${asked === 1 ? 'time' : 'times'}`}
        </div>
      </div>

      <div className="deck">
        <button className="act small" disabled={n <= 1} onClick={() => resize(-1)} aria-label="Remove a kid">
          <span className="ico" aria-hidden="true">−</span>kid
        </button>
        <button className="act small" disabled={n >= MAX} onClick={() => resize(1)} aria-label="Add a kid">
          <span className="ico" aria-hidden="true">+</span>kid
        </button>
        {over ? (
          <button className="act big" onClick={() => { sfx.tap(); reset(states); }}>
            <span className="ico" aria-hidden="true">↺</span>again
          </button>
        ) : (
          <button className="act step" onClick={ask}>
            <span className="ico" aria-hidden="true">🔔</span>ask
          </button>
        )}
      </div>
    </>
  );
}
