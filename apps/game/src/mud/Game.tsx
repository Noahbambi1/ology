import { useCallback, useEffect, useState } from 'react';
import { dealForStreak, induction, type InductionPuzzle } from '@ology/core';
import Scene from './Scene.js';
import Sandbox from './Sandbox.js';
import { WobbleDefs } from './art.js';
import { ISLE, MUD, type SceneSkin } from './skins.js';
import { isMuted, setMuted, sfx, unlock } from './sound.js';
import './mud.css';

/**
 * The game shell. See ADR-0007.
 *
 * A world is one skin of a core. Its puzzle is posed once, in words, and then played
 * cold: every attempt is a fresh deal, and the world is cracked by winning `NEED` deals
 * in a row. A second skin is never announced as the same puzzle; the Codex says so only
 * after the player has cracked both (ADR-0005). Progress lives on the device.
 */

const NEED = 3;

interface World {
  readonly skin: SceneSkin;
  /** The sandbox is a thinking tool for the first meeting with a core, not the rematch. */
  readonly sandbox: boolean;
}
const WORLDS: readonly World[] = [
  { skin: MUD, sandbox: true },
  { skin: ISLE, sandbox: false },
];

/* ---------------------------------------------------------------- progress */

const KEY = 'ology/v2/progress';
interface Progress {
  readonly cracked: readonly string[];
  /** Worlds whose posing has been read at least once. */
  readonly posed: readonly string[];
}
const EMPTY: Progress = { cracked: [], posed: [] };

function loadProgress(): Progress {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Progress> | null;
    const ids = (v: unknown) =>
      Array.isArray(v) ? v.filter((x): x is string => WORLDS.some((w) => w.skin.id === x)) : [];
    return raw ? { cracked: ids(raw.cracked), posed: ids(raw.posed) } : EMPTY;
  } catch {
    return EMPTY;
  }
}
function saveProgress(p: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage is optional */ }
}

const cracked = (p: Progress, w: World) => p.cracked.includes(w.skin.id);
/** A world opens when the one before it is cracked. */
const open = (p: Progress, i: number) => i === 0 || cracked(p, WORLDS[i - 1]);

const deal = (skin: SceneSkin, streak: readonly InductionPuzzle[]) => {
  const [lo, hi] = skin.crowd;
  const n = lo + Math.floor(Math.random() * (hi - lo + 1));
  // A different crowd size is already a different deal, so the no-repeat rule only
  // needs the streak when the size matches; the run rules always need it.
  return dealForStreak(Math.random, n, streak, NEED);
};

type Screen =
  | { at: 'home' }
  | {
      at: 'play';
      world: number;
      puzzle: InductionPuzzle;
      /** The deals won so far in this run. */
      streak: readonly InductionPuzzle[];
      attempt: number;
      sandbox: boolean;
      posing: boolean;
    };

const enter = (world: number, posing: boolean): Screen => ({
  at: 'play', world, puzzle: deal(WORLDS[world].skin, []), streak: [], attempt: 0, sandbox: false, posing,
});

export default function Game() {
  const [progress, setProgress] = useState(loadProgress);
  // A brand-new player gets no menu at all: straight to the puzzle.
  const [screen, setScreen] = useState<Screen>(() =>
    loadProgress().posed.length === 0 ? enter(0, true) : { at: 'home' });
  const [muted, setMutedState] = useState(isMuted);

  // Browsers keep audio locked until the first touch; any touch will do.
  useEffect(() => {
    addEventListener('pointerdown', unlock, true);
    addEventListener('keydown', unlock, true);
    return () => {
      removeEventListener('pointerdown', unlock, true);
      removeEventListener('keydown', unlock, true);
    };
  }, []);

  const update = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((prev) => {
      const next = fn(prev);
      saveProgress(next);
      return next;
    });
  }, []);
  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) sfx.tap();
  };

  const sound = (
    <button
      className={`snd${muted ? ' off' : ''}`}
      onClick={toggleSound}
      aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
      aria-pressed={!muted}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M4 9.5 H8 L13 5.5 V18.5 L8 14.5 H4 Z" fill="#fff" stroke="#2f2a24" strokeWidth="2.2" strokeLinejoin="round" />
        {muted
          ? <path d="M16 9 L21 15 M21 9 L16 15" stroke="#2f2a24" strokeWidth="2.4" strokeLinecap="round" />
          : <path d="M16 9 Q18.5 12 16 15 M18.5 6.5 Q23 12 18.5 17.5" fill="none" stroke="#2f2a24" strokeWidth="2.2" strokeLinecap="round" />}
      </svg>
    </button>
  );

  /* ------------------------------------------------------------------ home */
  if (screen.at === 'home') {
    return (
      <div className="mud">
        <WobbleDefs />
        <header className="hud">{sound}</header>
        <main className="home">
          <h1 className="logo">Ology</h1>
          <div className="cards">
            {WORLDS.map((w, i) => {
              const isOpen = open(progress, i);
              const isCracked = cracked(progress, w);
              return (
                <button
                  key={w.skin.id}
                  className={`card${isOpen ? '' : ' locked'}${isCracked ? ' done' : ''}`}
                  disabled={!isOpen}
                  onClick={() => { sfx.tap(); setScreen(enter(i, !progress.posed.includes(w.skin.id))); }}
                  aria-label={isOpen ? `${w.skin.name}${isCracked ? ', cracked' : ''}` : 'Locked'}
                >
                  <span className="pic">
                    {isOpen ? <w.skin.Front who={i + 1} marked /> : <span className="q">?</span>}
                  </span>
                  <span className="name">{isOpen ? w.skin.name : '? ? ?'}</span>
                  <span className={`medal${isCracked ? ' on' : ''}`} aria-hidden="true">{isCracked ? '★ cracked' : isOpen ? 'unsolved' : 'locked'}</span>
                </button>
              );
            })}
          </div>
          <Codex progress={progress} />
        </main>
      </div>
    );
  }

  /* ------------------------------------------------------------------ play */
  const world = WORLDS[screen.world];
  const { skin } = world;
  const { puzzle, streak } = screen;
  const patch = (p: Partial<Extract<Screen, { at: 'play' }>>) =>
    setScreen((prev) => (prev.at === 'play' ? { ...prev, ...p } : prev));

  const result = (won: boolean) => {
    const next = won ? [...streak, puzzle] : [];
    patch({ streak: next });
    if (next.length >= NEED) {
      update((p) => (p.cracked.includes(skin.id) ? p : { ...p, cracked: [...p.cracked, skin.id] }));
    }
  };
  const again = () => patch({ puzzle: deal(skin, streak), attempt: screen.attempt + 1 });
  const closePose = () => {
    sfx.tap();
    patch({ posing: false });
    update((p) => (p.posed.includes(skin.id) ? p : { ...p, posed: [...p.posed, skin.id] }));
  };

  return (
    <div className="mud">
      <WobbleDefs />
      <header className="hud">
        <div className="left">
          <button className="hbtn" onClick={() => { sfx.tap(); setScreen({ at: 'home' }); }} aria-label="Back to the worlds">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M14 5 L7 12 L14 19" fill="none" stroke="#2f2a24" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button className="hbtn" onClick={() => { sfx.tap(); patch({ posing: true }); }} aria-label="Read the puzzle again">?</button>
        </div>
        <h1 className="chip">{screen.sandbox ? 'sandbox' : skin.crowdName(puzzle.n)}</h1>
        {!screen.sandbox && (
          <div className="run" role="img" aria-label={`${streak.length} of ${NEED} in a row`}>
            {Array.from({ length: NEED }, (_, i) => <i key={i} className={i < streak.length ? 'on' : ''} />)}
          </div>
        )}
        <div className="right">
          {world.sandbox && (
            <button
              className={`hbtn${screen.sandbox ? ' on' : ''}`}
              onClick={() => { sfx.tap(); patch({ sandbox: !screen.sandbox, attempt: screen.attempt + 1 }); }}
              aria-label={screen.sandbox ? 'Back to the puzzle' : 'Open the sandbox'}
              aria-pressed={screen.sandbox}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M4 20 L5 15 L16 4 L20 8 L9 19 Z" fill="#ffd23f" stroke="#2f2a24" strokeWidth="2.2" strokeLinejoin="round" />
                <path d="M14 6 L18 10" stroke="#2f2a24" strokeWidth="2.2" />
              </svg>
            </button>
          )}
          {sound}
        </div>
      </header>

      {screen.sandbox ? (
        <Sandbox skin={skin} />
      ) : (
        <Scene
          key={`${skin.id}:${screen.attempt}`}
          skin={skin}
          puzzle={puzzle}
          cracks={streak.length === NEED - 1}
          onResult={result}
          onAgain={again}
          onDone={() => setScreen({ at: 'home' })}
        />
      )}

      {screen.posing && (
        <div className="pose" role="dialog" aria-modal="true" aria-label="The puzzle">
          <div className="sheet">
            {skin.pose(puzzle.n).map((line, i) => <p key={i}>{line}</p>)}
            <p className="rule">Get it right {NEED} times in a row.</p>
            <button className="act big" onClick={closePose} autoFocus>ok</button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * The explanation comes last. A world's own reasoning appears once it is cracked; the
 * line that two worlds are one puzzle appears only when both are.
 */
function Codex({ progress }: { progress: Progress }) {
  const done = WORLDS.filter((w) => cracked(progress, w));
  if (done.length === 0) return null;
  const merged = done.length === WORLDS.length;
  const title = (id: string) => induction.skins.find((s) => s.id === id)?.title ?? id;
  return (
    <section className="codex" aria-label="Codex">
      {merged && (
        <>
          <div className="pair" aria-hidden="true">
            <span className="pic"><MUD.Front who={1} marked /></span>
            <b>=</b>
            <span className="pic"><ISLE.Front who={2} marked /></span>
          </div>
          <h2>{induction.label}</h2>
          <p>
            {title('mud')} and {title('isle').replace(/^The/, 'the')} are the same puzzle. You
            cracked it twice without being told.
          </p>
        </>
      )}
      {!merged && <h2>why it works</h2>}
      {MUD.why.map((line, i) => <p key={i} className="why">{line}</p>)}
    </section>
  );
}
