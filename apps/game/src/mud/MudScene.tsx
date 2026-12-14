import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { playLadderRound, type InductionPuzzle, type LadderVerb } from '@ology/core';
import type { SceneSkin } from './skins.js';
import { sfx } from './sound.js';

/**
 * One level of the common-knowledge core, staged, in whichever skin it is wearing.
 * See ADR-0005 and ADR-0006.
 *
 * This file owns timing and staging only. Who moves, when, and whether the player was
 * right all come from `playLadderRound` in the core; nothing here decides anything.
 */

const reduced =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

type Bubble = 'open' | 'alive' | 'gone';
type Tone = 'plain' | 'good' | 'warn';

interface Stage {
  entered: boolean;
  sign: boolean;
  think: boolean;
  clean: Bubble;
  mud: Bubble;
  popped: 'clean' | 'mud' | null;
  cap: { text: string; tone: Tone } | null;
  fwd: readonly number[];
  hopping: readonly number[];
  turning: boolean;
  turned: boolean;
  night: boolean;
  asking: boolean;
  done: 'won' | 'lost' | null;
}

const START: Stage = {
  entered: false, sign: false, think: false, clean: 'open', mud: 'open', popped: null,
  cap: null, fwd: [], hopping: [], turning: false, turned: false, night: false, asking: false, done: null,
};

interface Layout {
  fw: number;
  ground: number;
  x: readonly number[]; // by participant index
  slot: readonly number[];
  thinkX: number;
  thinkBottom: number;
  signX: number;
  post: number;
}

/**
 * Everything is stacked up from the ground: kids, then the two thought bubbles sitting
 * right on your head, then the sign on its post behind the line. Nothing floats.
 */
function place(W: number, H: number, n: number, BUB: number): Layout {
  const ground = Math.round(H * 0.19);
  const wide = W >= 640;
  const TAIL = 30, BOARD = 56, TOP = 78, TAG = 24;
  const gap = n >= 5 ? 0.8 : n >= 3 ? 0.92 : 1.06;
  const availH = H - ground - TOP - BUB - TAIL - (W >= 900 ? 0 : BOARD + 14) - TAG;
  const fw = Math.round(Math.max(44, Math.min(150, (W - 12) / (1 + (n - 1) * gap), availH / 1.486)));
  const kidH = fw * 1.486 + TAG;
  const mid = Math.floor((n - 1) / 2);
  const x0 = W / 2 - ((n - 1) * gap * fw) / 2;
  const x: number[] = [];
  const slot: number[] = [];
  let next = 1;
  for (let k = 0; k < n; k++) {
    const who = k === mid ? 0 : next++;
    x[who] = x0 + k * gap * fw;
    slot[who] = k;
  }
  const thinkX = Math.max(140, Math.min(W - 140, x[0]));
  const thinkBottom = ground + kidH + TAIL - TAG + 6;
  const rowR = x0 + (n - 1) * gap * fw + fw / 2;
  const rowL = x0 - fw / 2;
  let signX: number;
  let boardBottom: number;
  if (wide && rowR + 130 < W) { signX = rowR + 66; boardBottom = ground + kidH * 0.6; }        // beside the line
  else if (wide && rowL - 130 > 0) { signX = rowL - 66; boardBottom = ground + kidH * 0.6; }
  else { signX = W - 66; boardBottom = thinkBottom + BUB + 12; }                                 // above the bubbles
  return { fw, ground, x, slot, thinkX, thinkBottom, signX, post: Math.round(boardBottom - ground + 6) };
}

const CANCELLED = Symbol('cancelled');

interface Props {
  skin: SceneSkin;
  puzzle: InductionPuzzle;
  isLast: boolean;
  onWin(): void;
  onNext(): void;
  onRetry(): void;
}

export default function MudScene({ skin, puzzle: p, isLast, onWin, onNext, onRetry }: Props) {
  const [s, setS] = useState<Stage>(START);
  const [lay, setLay] = useState<Layout | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const answer = useRef<((v: LadderVerb) => void) | null>(null);
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;

  useLayoutEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    const measure = () => setLay(place(el.clientWidth, el.clientHeight, p.n, skin.scaffold ? 142 : 112));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [p.n, skin.scaffold]);

  useEffect(() => {
    let cancelled = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (fn: () => void, ms: number) => {
      const t = setTimeout(() => { timers.delete(t); if (!cancelled) fn(); }, reduced ? Math.min(ms, 70) : ms);
      timers.add(t);
    };
    const beat = (ms: number) =>
      new Promise<void>((res, rej) => {
        const t = setTimeout(() => { timers.delete(t); cancelled ? rej(CANCELLED) : res(); }, reduced ? Math.min(ms, 70) : ms);
        timers.add(t);
      });
    const set = (patch: Partial<Stage>) => { if (!cancelled) setS((prev) => ({ ...prev, ...patch })); };
    const cap = (text: string | null, tone: Tone = 'plain') => set({ cap: text ? { text, tone } : null });
    const ask = () =>
      new Promise<LadderVerb>((res) => {
        answer.current = (v) => { answer.current = null; set({ asking: false }); res(v); };
        set({ asking: true });
      });
    const pop = (which: 'clean' | 'mud') => {
      sfx.pop();
      set(which === 'clean'
        ? { popped: 'clean', clean: 'gone', mud: 'alive' }
        : { popped: 'mud', mud: 'gone', clean: 'alive' });
    };
    const hop = (who: readonly number[]) => {
      set({ hopping: who });
      later(() => set({ hopping: [] }), 580);
    };
    const stepOut = (who: readonly number[], lead: number) => {
      who.forEach((m, q) =>
        later(() => {
          sfx.step(true);
          setS((prev) => ({ ...prev, fwd: [...prev.fwd, m] }));
        }, lead + q * 90));
    };
    const finish = (won: boolean) => {
      if (won) { onWinRef.current(); sfx.win(); } else sfx.lose();
      set({ done: won ? 'won' : 'lost' });
    };

    const t = skin.t;
    const others = Array.from({ length: p.n - 1 }, (_, i) => i + 1);

    (async () => {
      setS(START);
      await beat(60);
      set({ entered: true });
      for (let k = 0; k < p.n; k++) later(() => sfx.enter(k), k * 90);
      await beat(p.n * 90 + 380);

      // The sign goes up where everyone can see everyone see it.
      set({ sign: true });
      later(() => sfx.sign(), 180);
      cap(t.announce);
      await beat(1450);

      // The two of you that are still possible.
      set({ think: true });
      sfx.think();
      await beat(850);

      if (p.seen === 0) {
        // Seeing nobody muddy, "at least one" pops the clean one on the spot.
        cap(t.seeNone);
        await beat(1000);
        pop('clean');
        cap(t.soYou);
        await beat(1200);
      } else {
        cap(t.see(p.seen));
        await beat(1350);
      }

      for (let round = 1; ; round++) {
        cap(null);
        await beat(360);
        const verb = await ask();
        const { movers, outcome } = playLadderRound(p, round, verb);

        if (verb === 'step') {
          sfx.step();
          set({ fwd: [0] });
          await beat(560);
          if (outcome.kind === 'won') {
            stepOut(movers, 110);
            set({ clean: 'gone', mud: 'alive' });
            await beat(460);
            set({ turning: true });
            later(() => set({ turned: true }), 280);
            await beat(700);
            set({ turning: false });
            cap(t.won, 'good');
            return finish(true);
          }
          cap(
            outcome.kind === 'lost' && outcome.why === 'unmarked'
              ? t.wasUnmarked
              : t.early,
            'warn',
          );
          return finish(false);
        }

        // Staying put — and so does everyone, unless this is their round.
        if (skin.nightly) {
          sfx.night();
          set({ night: true });
          later(() => set({ night: false }), 760);
          stepOut(movers, 900);
          await beat(1500);
        } else {
          sfx.stay();
          hop([0, ...others.filter((q) => !movers.includes(q))]);
          stepOut(movers, 130);
          await beat(930);
        }

        if (movers.length > 0) {
          cap(
            movers.length === 1
              ? (p.k === 1 ? t.theyKnew : t.oneWent)
              : t.went(movers.length),
          );
          await beat(1050);
          if (outcome.kind === 'won') {
            pop('mud');
            await beat(620);
            cap(t.resolved, 'good');
            return finish(true);
          }
          cap(t.leftBehind, 'warn');
          return finish(false);
        }

        if (outcome.kind === 'lost') {
          cap(t.late, 'warn');
          return finish(false);
        }

        cap(t.silence);
        if (outcome.kind === 'continue' && outcome.ruledOut) {
          // Silence. One of the two of you dies right here.
          await beat(780);
          pop('clean');
          await beat(440);
          cap(t.ruledOut);
          await beat(1200);
        } else {
          await beat(680);
        }
      }
    })().catch((e) => { if (e !== CANCELLED) throw e; });

    return () => {
      cancelled = true;
      answer.current = null;
      timers.forEach(clearTimeout);
    };
  }, [p, skin]);

  const act = (v: LadderVerb) => answer.current?.(v);
  const kidClass = (who: number) =>
    [
      'kid',
      who === 0 && 'me',
      !s.entered && 'off',
      s.fwd.includes(who) && 'fwd',
      s.hopping.includes(who) && !s.fwd.includes(who) && 'hop',
      who === 0 && s.turning && 'turn',
    ].filter(Boolean).join(' ');

  return (
    <>
      <div className={`scene skin-${skin.id}`} ref={sceneRef}>
        <div className="sky" />
        {lay && skin.backdrop(lay.ground)}

        {lay && (
          <>
            <div
              className={`think${s.think ? ' on' : ''}`}
              style={{ left: lay.thinkX, bottom: lay.thinkBottom }}
              aria-hidden={!s.think}
            >
              <div className={`bub ${s.clean}`}>
                <skin.Mini marked={false} />
                <div className="lab">{skin.t.unmarkedSelf}</div>
                {skin.scaffold && <div className="when">{skin.t.whenThey(p.seen)}</div>}
                {s.popped === 'clean' && <Zaps />}
              </div>
              <div className={`bub ${s.mud}`}>
                <skin.Mini marked />
                <div className="lab">{skin.t.markedSelf}</div>
                {skin.scaffold && <div className="when">{skin.t.whenI(p.seen + 1)}</div>}
                {s.popped === 'mud' && <Zaps />}
              </div>
            </div>

            <div
              className={`sign${s.sign ? ' on' : ''}`}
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
            <div className="ground" style={{ height: lay.ground }}>{skin.foreground?.(lay.ground)}</div>

            <div className="cast" style={{ bottom: lay.ground, ['--fw' as string]: `${lay.fw}px` }}>
              {Array.from({ length: p.n }, (_, who) => (
                <div
                  key={who}
                  className={kidClass(who)}
                  style={{ left: lay.x[who], transitionDelay: s.entered && !s.sign ? `${lay.slot[who] * 90}ms` : undefined }}
                  role="img"
                  aria-label={
                    who === 0
                      ? (s.turned ? skin.t.ariaYouRevealed : skin.t.ariaYou)
                      : `${skin.t.aria(who, p.states[who])}${s.fwd.includes(who) ? ', gone' : ''}`
                  }
                >
                  {who === 0
                    ? (s.turned ? <skin.Front who={0} marked /> : <skin.Back who={0} />)
                    : <skin.Front who={who} marked={p.states[who]} />}
                  <div className="tag">YOU</div>
                </div>
              ))}
            </div>
          </>
        )}

        <div className={`night${s.night ? ' on' : ''}`} aria-hidden="true"><span className="moon" /></div>

        <div
          className={`cap${s.cap ? ' on' : ''}${s.cap && s.cap.tone !== 'plain' ? ` ${s.cap.tone}` : ''}${s.cap && s.cap.text.length > 30 ? ' wrap' : ''}`}
          role="status"
          aria-live="polite"
        >
          {s.cap?.text}
        </div>
      </div>

      <div className="deck">
        {s.done === null ? (
          <>
            <button className="act hold" disabled={!s.asking} onClick={() => act('stay')}>
              <span className="ico" aria-hidden="true">{skin.stay.icon}</span>{skin.stay.label}
            </button>
            <button className="act step" disabled={!s.asking} onClick={() => act('step')}>
              <span className="ico" aria-hidden="true">{skin.step.icon}</span>{skin.step.label}
            </button>
          </>
        ) : s.done === 'won' ? (
          <button className="act big" onClick={() => { sfx.tap(); onNext(); }}>
            <span className="ico" aria-hidden="true">{isLast ? '★' : '▸'}</span>{isLast ? 'done' : 'next'}
          </button>
        ) : (
          <button className="act big" onClick={() => { sfx.tap(); onRetry(); }}>
            <span className="ico" aria-hidden="true">↺</span>try again
          </button>
        )}
      </div>
    </>
  );
}

function Zaps() {
  return (
    <>
      {Array.from({ length: 10 }, (_, i) => (
        <i key={i} className="zap" style={{ ['--a' as string]: `${i * 36}deg`, ['--d' as string]: `${44 + ((i * 7) % 16)}px` }} />
      ))}
    </>
  );
}
