import { useCallback, useEffect, useState, type ComponentType } from 'react';
import { dealForStreak, dealKnaves, induction, type InductionPuzzle, type KnavesPuzzle } from '@ology/core';
import Scene from './Scene.js';
import Sandbox from './Sandbox.js';
import KnavesScene from './KnavesScene.js';
import KnavesSandbox from './KnavesSandbox.js';
import GuardsScene from './GuardsScene.js';
import GuardsSandbox from './GuardsSandbox.js';
import { Dragon, GateKid, WobbleDefs } from './art.js';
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

interface PlayProps<P> {
  puzzle: P;
  /** True when winning this deal completes the run. */
  cracks: boolean;
  onResult(won: boolean): void;
  onAgain(): void;
  onDone(): void;
}

/** Everything the shell needs to know about a world. It knows nothing about its puzzle. */
interface World<P = unknown> {
  readonly id: string;
  readonly name: string;
  /** Where it sits in the arc, e.g. "1 · 2" for stage 1, level 2 (docs/GAME-DESIGN.md). */
  readonly level: string;
  /** The picture on its home card. */
  readonly Face: ComponentType;
  /** The world that must be cracked before this one opens. */
  readonly after?: string;
  deal(streak: readonly P[]): P;
  title(puzzle: P): string;
  /** The puzzle, as it is told. */
  pose(puzzle: P): readonly string[];
  readonly Play: ComponentType<PlayProps<P>>;
  /** A thinking tool for the first meeting with a core, not for a rematch. */
  readonly Sandbox?: ComponentType;
  /** Why it works. The Codex shows it only once the world is cracked. */
  readonly why: readonly string[];
}

function inductionWorld(skin: SceneSkin, opts: { level: string; sandbox: boolean; after?: string }): World<InductionPuzzle> {
  return {
    id: skin.id,
    level: opts.level,
    name: skin.name,
    Face: () => <skin.Front who={1} marked />,
    after: opts.after,
    deal(streak) {
      const [lo, hi] = skin.crowd;
      const n = lo + Math.floor(Math.random() * (hi - lo + 1));
      return dealForStreak(Math.random, n, streak, NEED);
    },
    title: (p) => skin.crowdName(p.n),
    pose: (p) => skin.pose(p.n),
    Play: (props) => <Scene skin={skin} {...props} />,
    Sandbox: opts.sandbox ? () => <Sandbox skin={skin} /> : undefined,
    why: skin.why,
  };
}

/** The two guards. Nothing is dealt: the core only ever narrows the world (see guards.ts). */
const CAVE: World<null> = {
  id: 'cave',
  name: 'the cave',
  level: '1 · 1',
  Face: () => <Dragon side={0} told={null} />,
  deal: () => null,
  title: () => 'two dragons',
  pose: () => [
    'Two doors. Behind one is the dragons’ gold. Behind the other is a very long drop.',
    'Two dragons guard them. One always tells the truth. The other always lies.',
    'They know which of them is which. You do not, and you cannot tell by looking.',
    'You may ask one dragon one question. It will answer yes or no.',
    'Then walk through a door.',
  ],
  Play: GuardsScene,
  Sandbox: GuardsSandbox,
  why: [
    'Asking a dragon about a door is useless: you cannot tell a true “yes” from a lying one.',
    'So ask one dragon what the other would say. Whichever you ask, the answer has passed through exactly one liar, so it is always wrong. Take the other door.',
    'Asking a dragon what it would say itself works too: the liar lies about its own lie, and the two cancel.',
    'Luck never helped. If your question left two possibilities open, the cave was always the one you did not want.',
  ],
};

const CASTLE: World<KnavesPuzzle> = {
  id: 'castle',
  name: 'the castle',
  level: '1 · 2',
  after: 'cave',
  Face: () => <GateKid who={0} nature="knight" />,
  deal: (streak) => dealKnaves(Math.random, 3, streak),
  title: () => 'three at the gate',
  pose: () => [
    'Three people stand at the castle gate. Each one is either a knight or a knave.',
    'Knights always tell the truth. Knaves always lie.',
    'They all know what each other is. You do not, and you cannot tell by looking.',
    'Each of them says one thing.',
    'Work out who is a knight and who is a knave.',
  ],
  Play: KnavesScene,
  Sandbox: KnavesSandbox,
  why: [
    'Nobody can say “I am a knave”: a knight would be lying and a knave would be telling the truth. So when a statement amounts to that, something else in it has to give.',
    'Pick one person and suppose they are a knight. Then what they said is true — follow what that forces about the others, and what those others said in turn.',
    'If you end up needing someone to be both, the supposition was wrong and your person is a knave. Only one arrangement ever survives.',
  ],
};

// Order is the order of the arc. Stage 1 is deduction: the two guards, then knights and
// knaves. Stage 3 is common knowledge and its rematch.
const WORLDS: readonly World<any>[] = [ // eslint-disable-line @typescript-eslint/no-explicit-any
  CAVE,
  CASTLE,
  inductionWorld(MUD, { level: '3 · 1', sandbox: true }),
  inductionWorld(ISLE, { level: '3 · 2', sandbox: false, after: 'mud' }),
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
      Array.isArray(v) ? v.filter((x): x is string => WORLDS.some((w) => w.id === x)) : [];
    return raw ? { cracked: ids(raw.cracked), posed: ids(raw.posed) } : EMPTY;
  } catch {
    return EMPTY;
  }
}
function saveProgress(p: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage is optional */ }
}

const cracked = (p: Progress, id: string) => p.cracked.includes(id);
const open = (p: Progress, w: World) => !w.after || cracked(p, w.after);

type Screen =
  | { at: 'home' }
  | {
      at: 'play';
      world: number;
      puzzle: unknown;
      /** The deals won so far in this run. */
      streak: readonly unknown[];
      attempt: number;
      sandbox: boolean;
      posing: boolean;
    };

const enter = (world: number, posing: boolean): Screen => ({
  at: 'play', world, puzzle: WORLDS[world].deal([]), streak: [], attempt: 0, sandbox: false, posing,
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
              const isOpen = open(progress, w);
              const isCracked = cracked(progress, w.id);
              return (
                <button
                  key={w.id}
                  className={`card${isOpen ? '' : ' locked'}${isCracked ? ' done' : ''}`}
                  disabled={!isOpen}
                  onClick={() => { sfx.tap(); setScreen(enter(i, !progress.posed.includes(w.id))); }}
                  aria-label={isOpen ? `${w.name}${isCracked ? ', cracked' : ''}` : 'Locked'}
                >
                  <span className="pic">
                    {isOpen ? <w.Face /> : <span className="q">?</span>}
                  </span>
                  <span className="lvl">level {w.level}</span>
                  <span className="name">{isOpen ? w.name : '? ? ?'}</span>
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
  const { puzzle, streak } = screen;
  const patch = (p: Partial<Extract<Screen, { at: 'play' }>>) =>
    setScreen((prev) => (prev.at === 'play' ? { ...prev, ...p } : prev));

  const result = (won: boolean) => {
    const next = won ? [...streak, puzzle] : [];
    patch({ streak: next });
    if (next.length >= NEED) {
      update((p) => (p.cracked.includes(world.id) ? p : { ...p, cracked: [...p.cracked, world.id] }));
    }
  };
  const again = () => patch({ puzzle: world.deal(streak), attempt: screen.attempt + 1 });
  const closePose = () => {
    sfx.tap();
    patch({ posing: false });
    update((p) => (p.posed.includes(world.id) ? p : { ...p, posed: [...p.posed, world.id] }));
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
        <h1 className="chip">{screen.sandbox ? 'sandbox' : world.title(puzzle)}</h1>
        {!screen.sandbox && (
          <div className="run" role="img" aria-label={`${streak.length} of ${NEED} in a row`}>
            {Array.from({ length: NEED }, (_, i) => <i key={i} className={i < streak.length ? 'on' : ''} />)}
          </div>
        )}
        <div className="right">
          {world.Sandbox && (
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

      {screen.sandbox && world.Sandbox ? (
        <world.Sandbox />
      ) : (
        <world.Play
          key={`${world.id}:${screen.attempt}`}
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
            {world.pose(puzzle).map((line, i) => <p key={i}>{line}</p>)}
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
  const done = WORLDS.filter((w) => cracked(progress, w.id));
  if (done.length === 0) return null;
  const merged = cracked(progress, 'mud') && cracked(progress, 'isle');
  const title = (id: string) => induction.skins.find((s) => s.id === id)?.title ?? id;
  return (
    <>
      {done.filter((w) => w.why.length > 0).map((w) => (
        <section key={w.id} className="codex" aria-label={`Codex: ${w.name}`}>
          <h2>{w.name} · why it works</h2>
          {w.why.map((line, i) => <p key={i} className="why">{line}</p>)}
        </section>
      ))}
      {merged && (
        <section className="codex" aria-label="Codex: the same puzzle">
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
        </section>
      )}
    </>
  );
}
