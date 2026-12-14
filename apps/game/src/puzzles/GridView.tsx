import { useState } from 'react';
import { grid, type GridPuzzle, type GridSkin, clueText } from '@ology/core';
import { Actions } from '../components.js';
import type { ViewProps } from './types.js';

/**
 * Clues are still sentences here. A relational clue ("whoever has X also has Y") has no
 * obvious pictogram, and inventing an obscure one would be worse than a short sentence.
 * Logged as a grammar gap in ADR-0004.
 */
export default function GridView({ level, onResolve }: ViewProps) {
  const puzzle = level.puzzle as GridPuzzle;
  const skin = level.skin as GridSkin;
  const [answer, setAnswer] = useState<(number | null)[][]>(() => [
    [null, null, null],
    [null, null, null],
  ]);
  const [error, setError] = useState('');

  const choose = (category: number, subject: number, value: number) => {
    const next = answer.map((row) => row.slice());
    next[category][subject] = value;
    setAnswer(next);
    setError('');
  };

  const submit = () => {
    if (answer.flat().some((v) => v === null)) {
      setError('Assign every row first.');
      return;
    }
    for (const row of answer) {
      if (new Set(row).size !== 3) {
        setError('Two of them cannot share the same value. Check your rows.');
        return;
      }
    }
    const typed = [answer[0] as number[], answer[1] as number[]] as const;
    onResolve(grid.verify(puzzle, typed), grid.explain(puzzle, skin));
  };

  return (
    <>
      <div className="eyebrow">What is known</div>
      <ul className="clues" style={{ marginTop: 12 }}>
        {puzzle.clues.map((clue, i) => (
          <li key={i}>{clueText(clue, skin)}</li>
        ))}
      </ul>

      <div style={{ display: 'grid', gap: 12, marginTop: 22 }}>
        {skin.subjects.map((subject, s) => (
          <div className="gcard" key={subject}>
            <div className="who" style={{ fontFamily: 'var(--display)', fontSize: 16, fontWeight: 600 }}>
              {subject}
            </div>
            {skin.categories.map((category, c) => (
              <div className="grow" key={category.label}>
                <span className="glab">{category.label}</span>
                {category.values.map((value, v) => (
                  <button
                    key={value}
                    className={`chip${answer[c][s] === v ? ' on' : ''}`}
                    aria-pressed={answer[c][s] === v}
                    onClick={() => choose(c, s, v)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>

      <Actions>
        <button className="btn primary" onClick={submit}>Lock it in</button>
      </Actions>
      <p className="err">{error}</p>
      <p className="note">Every clue is load-bearing. None of them is filler.</p>
    </>
  );
}
