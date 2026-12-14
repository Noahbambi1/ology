import { useCallback, useEffect, useState } from 'react';
import { ISLE_LADDER, MUD_LADDER, induction, type LadderLevel } from '@ology/core';
import MudScene from './MudScene.js';
import { WobbleDefs } from './art.js';
import { ISLE, MUD, type SceneSkin } from './skins.js';
import { isMuted, setMuted, sfx, unlock } from './sound.js';
import './mud.css';

/**
 * The game shell: the worlds, which of them are open, and the Codex.
 *
 * Each world is one skin of a core with its own authored ladder; a level unlocks the
 * next because it is the proof the next one needs. The second skin is never announced
 * as the same puzzle. The Codex says so only after the player has finished both
 * (ADR-0005). Progress lives on the device.
 */

interface World {
  readonly skin: SceneSkin;
  readonly ladder: readonly LadderLevel[];
}
const WORLDS: readonly World[] = [
  { skin: MUD, ladder: MUD_LADDER },
  { skin: ISLE, ladder: ISLE_LADDER },
];

/* ---------------------------------------------------------------- progress */

const KEY = 'ology/v1/worlds';
const OLD_MUD_KEY = 'ology/v1/mud';
type Progress = Readonly<Record<string, number>>;

function loadProgress(): Progress {
  const out: Record<string, number> = {};
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    const oldMud = Number(JSON.parse(localStorage.getItem(OLD_MUD_KEY) ?? '0'));
    for (const w of WORLDS) {
      const n = Math.max(Number(raw?.[w.skin.id]) || 0, w.skin.id === 'mud' ? oldMud || 0 : 0);
      out[w.skin.id] = Math.max(0, Math.min(w.ladder.length, Math.floor(n)));
    }
  } catch {
    for (const w of WORLDS) out[w.skin.id] = 0;
  }
  return out;
}
function saveProgress(p: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage is optional */ }
}

const done = (p: Progress, w: World) => (p[w.skin.id] ?? 0) >= w.ladder.length;
/** A world opens when the one before it is finished. */
const open = (p: Progress, i: number) => i === 0 || done(p, WORLDS[i - 1]);

type Screen = { at: 'home' } | { at: 'play'; world: number; index: number; attempt: number };

export default function Game() {
  const [progress, setProgress] = useState(loadProgress);
  // A brand-new player gets no menu at all: straight onto the paper.
  const [screen, setScreen] = useState<Screen>(() =>
    Object.values(loadProgress()).every((n) => n === 0)
      ? { at: 'play', world: 0, index: 0, attempt: 0 }
      : { at: 'home' });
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

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) sfx.tap();
  };
  const play = useCallback((world: number, index: number) => {
    setScreen((prev) => ({ at: 'play', world, index, attempt: prev.at === 'play' ? prev.attempt + 1 : 0 }));
  }, []);
  const win = useCallback((world: number, index: number) => {
    setProgress((prev) => {
      const id = WORLDS[world].skin.id;
      const next = { ...prev, [id]: Math.max(prev[id] ?? 0, index + 1) };
      saveProgress(next);
      return next;
    });
  }, []);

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
    const merged = WORLDS.every((w) => done(progress, w));
    return (
      <div className="mud">
        <WobbleDefs />
        <header className="hud">{sound}</header>
        <main className="home">
          <h1 className="logo">Ology</h1>
          <div className="cards">
            {WORLDS.map((w, i) => {
              const isOpen = open(progress, i);
              const solved = progress[w.skin.id] ?? 0;
              return (
                <button
                  key={w.skin.id}
                  className={`card${isOpen ? '' : ' locked'}${done(progress, w) ? ' done' : ''}`}
                  disabled={!isOpen}
                  onClick={() => { sfx.tap(); play(i, Math.min(solved, w.ladder.length - 1)); }}
                  aria-label={isOpen ? `${w.skin.name}, ${solved} of ${w.ladder.length} solved` : 'Locked'}
                >
                  <span className="pic">
                    {isOpen ? <w.skin.Front who={i + 1} marked /> : <span className="q">?</span>}
                  </span>
                  <span className="name">{isOpen ? w.skin.name : '? ? ?'}</span>
                  <span className="pips" aria-hidden="true">
                    {w.ladder.map((_, k) => <i key={k} className={k < solved ? 'on' : ''} />)}
                  </span>
                </button>
              );
            })}
          </div>
          {merged && <Codex />}
        </main>
      </div>
    );
  }

  /* ------------------------------------------------------------------ play */
  const world = WORLDS[screen.world];
  const { index } = screen;
  const solved = progress[world.skin.id] ?? 0;
  const level = world.ladder[index];
  const last = index === world.ladder.length - 1;
  const home = () => { sfx.tap(); setScreen({ at: 'home' }); };

  return (
    <div className="mud">
      <WobbleDefs />
      <header className="hud">
        <button className="back" onClick={home} aria-label="Back to the worlds">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M14 5 L7 12 L14 19" fill="none" stroke="#2f2a24" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="chip">{world.skin.crowd(level.puzzle.n)}</h1>
        <nav className="dots" aria-label="Levels">
          {world.ladder.map((_, i) => (
            <button
              key={i}
              className={`dot${i < solved ? ' solved' : ''}${i === index ? ' here' : ''}`}
              disabled={i > solved}
              onClick={() => { sfx.tap(); play(screen.world, i); }}
              aria-label={`Level ${i + 1}${i < solved ? ', solved' : i > solved ? ', locked' : ''}`}
              aria-current={i === index ? 'step' : undefined}
            />
          ))}
        </nav>
        {sound}
      </header>
      <MudScene
        key={`${world.skin.id}:${index}:${screen.attempt}`}
        skin={world.skin}
        puzzle={level.puzzle}
        isLast={last}
        onWin={() => win(screen.world, index)}
        onNext={() => (last ? setScreen({ at: 'home' }) : play(screen.world, index + 1))}
        onRetry={() => play(screen.world, index)}
      />
    </div>
  );
}

/**
 * The reveal. It is allowed to use words, because by now the player has done the work
 * twice without being told the two were related.
 */
function Codex() {
  const title = (id: string) => induction.skins.find((s) => s.id === id)?.title ?? id;
  return (
    <section className="codex" aria-label="Codex">
      <div className="pair" aria-hidden="true">
        <span className="pic"><MUD.Front who={1} marked /></span>
        <b>=</b>
        <span className="pic"><ISLE.Front who={2} marked /></span>
      </div>
      <h2>{induction.label}</h2>
      <p>
        {title('mud')} and {title('isle').replace(/^The/, 'the')} are the same puzzle. Nobody
        moved, and that told you something: each quiet round ruled out one more possibility,
        until only one was left.
      </p>
    </section>
  );
}
