import { useCallback, useState } from 'react';
import { MUD_LADDER } from '@ology/core';
import MudScene from './MudScene.js';
import { WobbleDefs } from './art.js';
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
              onClick={() => go(i)}
              aria-label={`Level ${i + 1}${i < solved ? ', solved' : i > solved ? ', locked' : ''}`}
              aria-current={i === index ? 'step' : undefined}
            />
          ))}
        </nav>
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
