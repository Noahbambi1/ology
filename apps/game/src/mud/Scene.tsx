import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { playRound, type InductionPuzzle, type Verb } from '@ology/core';
import type { SceneSkin } from './skins.js';
import { sfx } from './sound.js';

/**
 * One deal of the common-knowledge puzzle, staged, in whichever skin it is wearing.
 * See ADR-0007.
 *
 * The puzzle has already been posed, in words, the way it is posed to a person. From
 * here the scene gives the player nothing but consequences: who moved when the question
 * was asked, and, at the end, their own face. It never says why.
 *
 * This file owns timing and staging only. Who moves, when, and whether the player was
 * right all come from `playRound` in the core; nothing here decides anything.
 */

const reduced =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

type Tone = 'plain' | 'good' | 'warn';

interface Stage {
  entered: boolean;
  sign: boolean;
  cap: { text: string; tone: Tone } | null;
  fwd: readonly number[];
  hopping: readonly number[];
  turning: boolean;
  /** The player has turned round: their own face is finally on show. */
  turned: boolean;
  night: boolean;
  asking: boolean;
  done: 'won' | 'lost' | 'cracked' | null;
}

const START: Stage = {
  entered: false, sign: false, cap: null, fwd: [], hopping: [],
  turning: false, turned: false, night: false, asking: false, done: null,
};

export interface Layout {
  fw: number;
  ground: number;
  x: readonly number[]; // by participant index
  slot: readonly number[];
  signX: number;
  post: number;
}

/**
 * Everything is stacked up from the ground: the line of kids, then the sign on its post
 * behind them. Nothing floats.
 */
export function place(W: number, H: number, n: number): Layout {
  const ground = Math.round(H * 0.19);
  const wide = W >= 640;
  const BOARD = 56, TOP = 78, TAG = 24;
  const gap = n >= 5 ? 0.8 : n >= 3 ? 0.92 : 1.06;
  const availH = H - ground - TOP - (W >= 900 ? 0 : BOARD + 26) - TAG;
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
  const rowR = x0 + (n - 1) * gap * fw + fw / 2;
  const rowL = x0 - fw / 2;
  let signX: number;
  let boardBottom: number;
  if (wide && rowR + 130 < W) { signX = rowR + 66; boardBottom = ground + kidH * 0.6; }        // beside the line
  else if (wide && rowL - 130 > 0) { signX = rowL - 66; boardBottom = ground + kidH * 0.6; }
  else { signX = W - 66; boardBottom = ground + kidH + 14; }                                     // above their heads
  return { fw, ground, x, slot, signX, post: Math.round(boardBottom - ground + 6) };
}

const CANCELLED = Symbol('cancelled');

interface Props {
  skin: SceneSkin;
  puzzle: InductionPuzzle;
  /** True when winning this deal completes the run. */
  cracks: boolean;
  onResult(won: boolean): void;
  onAgain(): void;
  onDone(): void;
}

export default function Scene({ skin, puzzle: p, cracks, onResult, onAgain, onDone }: Props) {
  const [s, setS] = useState<Stage>(START);
  const [lay, setLay] = useState<Layout | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const answer = useRef<((v: Verb) => void) | null>(null);
  const live = useRef({ onResult, cracks });
  live.current = { onResult, cracks };

  useLayoutEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    const measure = () => setLay(place(el.clientWidth, el.clientHeight, p.n));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [p.n]);

  useEffect(() => {
    let cancelled = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const ms = (n: number) => (reduced ? Math.min(n, 70) : n);
    const later = (fn: () => void, n: number) => {
      const t = setTimeout(() => { timers.delete(t); if (!cancelled) fn(); }, ms(n));
      timers.add(t);
    };
    const beat = (n: number) =>
      new Promise<void>((res, rej) => {
        const t = setTimeout(() => { timers.delete(t); cancelled ? rej(CANCELLED) : res(); }, ms(n));
        timers.add(t);
      });
    const set = (patch: Partial<Stage>) => { if (!cancelled) setS((prev) => ({ ...prev, ...patch })); };
    const cap = (text: string | null, tone: Tone = 'plain') => set({ cap: text ? { text, tone } : null });
    const ask = () =>
      new Promise<Verb>((res) => {
        answer.current = (v) => { answer.current = null; set({ asking: false }); res(v); };
        set({ asking: true });
      });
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
    /** The one thing the player could never see: turn round and show it. */
    const reveal = async () => {
      set({ turning: true });
      later(() => set({ turned: true }), 280);
      await beat(700);
      set({ turning: false });
    };
    const finish = async (won: boolean, text: string) => {
      await reveal();
      cap(text, won ? 'good' : 'warn');
      const cracked = won && live.current.cracks;
      live.current.onResult(won);
      if (!won) { sfx.lose(); return set({ done: 'lost' }); }
      sfx.win();
      if (!cracked) return set({ done: 'won' });
      await beat(1500);
      sfx.win();
      cap(skin.t.cracked, 'good');
      set({ done: 'cracked' });
    };

    const t = skin.t;
    const others = Array.from({ length: p.n - 1 }, (_, i) => i + 1);

    (async () => {
      setS(START);
      await beat(60);
      set({ entered: true });
      for (let k = 0; k < p.n; k++) later(() => sfx.enter(k), k * 90);
      await beat(p.n * 90 + 380);
      set({ sign: true });
      later(() => sfx.sign(), 180);
      await beat(900);

      for (let round = 1; ; round++) {
        // The question is asked again. Nothing else is said.
        cap(t.ask(round));
        const verb = await ask();
        const { movers, outcome } = playRound(p, round, verb);
        cap(null);

        if (verb === 'step') {
          sfx.step();
          set({ fwd: [0] });
          await beat(520);
          if (outcome.kind === 'won') {
            stepOut(movers, 60);
            await beat(520);
            return finish(true, t.wonStepped);
          }
          return finish(false, outcome.kind === 'lost' && outcome.why === 'unmarked' ? t.lostUnmarked : t.lostEarly);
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
          await beat(500);
          return finish(outcome.kind === 'won', outcome.kind === 'won' ? t.wonResolved : t.lostLeftBehind);
        }
        if (outcome.kind === 'lost') return finish(false, t.lostLate);
      }
    })().catch((e) => { if (e !== CANCELLED) throw e; });

    return () => {
      cancelled = true;
      answer.current = null;
      timers.forEach(clearTimeout);
    };
  }, [p, skin]);

  const act = (v: Verb) => answer.current?.(v);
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
                      ? (s.turned ? skin.t.ariaYouRevealed(p.states[0]) : skin.t.ariaYou)
                      : `${skin.t.aria(who, p.states[who])}${s.fwd.includes(who) ? ', gone' : ''}`
                  }
                >
                  {who === 0
                    ? (s.turned ? <skin.Front who={0} marked={p.states[0]} /> : <skin.Back who={0} />)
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
        ) : s.done === 'cracked' ? (
          <button className="act big" onClick={() => { sfx.tap(); onDone(); }}>
            <span className="ico" aria-hidden="true">★</span>done
          </button>
        ) : (
          <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}>
            <span className="ico" aria-hidden="true">{s.done === 'won' ? '▸' : '↺'}</span>
            {s.done === 'won' ? 'next' : 'again'}
          </button>
        )}
      </div>
    </>
  );
}
