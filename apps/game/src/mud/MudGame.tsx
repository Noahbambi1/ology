import { useCallback, useEffect, useState } from 'react';
import { MUD_LADDER } from '@ology/core';
import MudScene from './MudScene.js';
import { WobbleDefs } from './art.js';
import { isMuted, setMuted, sfx, unlock } from './sound.js';
import './mud.css';

/**
 * The muddy children ladder: twelve levels, each unlocked by the one before it, because
 * each one is the proof the next one needs. Progress lives on the device.
 */

const KEY = 'ology/v1/mud';
const WORDS = ['one', 'two', 'three', 'four', 'five', 'six'];

function loadSolved(): number {
  try {
    const n = Number(JSON.parse(localStorage.getItem(KEY) ?? '0'));
    return Number.isInteger(n) ? Math.max(0, Math.min(MUD_LADDER.length, n)) : 0;
  } catch {
    return 0;
  }
}
function saveSolved(n: number) {
  try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* storage is optional */ }
}

export default function MudGame() {
  /** How many levels are solved; levels 0..solved are open. */
  const [solved, setSolved] = useState(loadSolved);
  const [index, setIndex] = useState(() => Math.min(loadSolved(), MUD_LADDER.length - 1));
  const [attempt, setAttempt] = useState(0);

  const go = useCallback((i: number) => { setIndex(i); setAttempt((a) => a + 1); }, []);
  const win = useCallback(() => {
    setSolved((prev) => {
      const next = Math.max(prev, index + 1);
      saveSolved(next);
      return next;
    });
  }, [index]);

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

  const level = MUD_LADDER[index];
  const last = index === MUD_LADDER.length - 1;
  const n = level.puzzle.n;

  return (
    <div className="mud">
      <WobbleDefs />
      <header className="hud">
        <h1 className="chip">{WORDS[n - 1]} {n === 1 ? 'kid' : 'kids'}</h1>
        <nav className="dots" aria-label="Levels">
          {MUD_LADDER.map((_, i) => (
            <button
              key={i}
              className={`dot${i < solved ? ' solved' : ''}${i === index ? ' here' : ''}`}
              disabled={i > solved}
              onClick={() => { sfx.tap(); go(i); }}
              aria-label={`Level ${i + 1}${i < solved ? ', solved' : i > solved ? ', locked' : ''}`}
              aria-current={i === index ? 'step' : undefined}
            />
          ))}
        </nav>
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
      </header>
      <MudScene
        key={`${index}:${attempt}`}
        puzzle={level.puzzle}
        isLast={last}
        onWin={win}
        onNext={() => go(last ? 0 : index + 1)}
        onRetry={() => go(index)}
      />
    </div>
  );
}
