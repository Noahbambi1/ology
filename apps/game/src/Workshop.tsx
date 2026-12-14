import { useCallback, useMemo, useState } from 'react';
import {
  STAGES,
  LEVELS_PER_STAGE,
  LEVELS_TO_UNLOCK,
  buildLevel,
  isStageUnlocked,
  kindById,
  levelKey,
  solvedInStage,
  type BuiltLevel,
} from '@ology/core';

import * as storage from './storage.js';
import KnavesView from './puzzles/KnavesView.js';
import GridView from './puzzles/GridView.js';
import InductionView from './puzzles/InductionView.js';
import ParityView from './puzzles/ParityView.js';

type Screen =
  | { name: 'stages' }
  | { name: 'levels'; stage: number }
  | { name: 'play'; stage: number; index: number };

interface Outcome {
  readonly solved: boolean;
  readonly explanation: string;
  readonly merged: string | null;
}

const VIEWS = {
  knaves: KnavesView,
  grid: GridView,
  induction: InductionView,
  parity: ParityView,
} as const;

export default function Workshop() {
  const [progress, setProgress] = useState(storage.load);
  const [screen, setScreen] = useState<Screen>({ name: 'stages' });
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  /** Bumped to force a fresh mount when the player retries a level. */
  const [attempt, setAttempt] = useState(0);

  const solvedSet = useMemo(() => new Set(progress.solved), [progress.solved]);
  const attemptedSet = useMemo(() => new Set(progress.attempted), [progress.attempted]);

  const update = useCallback((next: storage.Progress) => {
    setProgress(next);
    storage.save(next);
  }, []);

  const openLevel = (stage: number, index: number) => {
    const key = levelKey(stage, index);
    update(storage.withAttempted(progress, key));
    setOutcome(null);
    setAttempt((a) => a + 1);
    setScreen({ name: 'play', stage, index });
  };

  const resolve = (level: BuiltLevel, solved: boolean, explanation: string) => {
    let merged: string | null = null;
    if (solved) {
      const kind = kindById(level.kindId);
      const before = progress.skins[level.kindId] ?? [];
      const next = storage.withSolved(
        progress,
        levelKey(level.plan.stage, level.plan.index),
        level.kindId,
        level.skin.id,
      );
      const after = next.skins[level.kindId] ?? [];
      // The merge fires the moment a second distinct skin of one core is solved (ADR-0005).
      if (before.length === 1 && after.length === 2) {
        const titles = after.map(
          (id) => kind.skins.find((s) => s.id === id)?.title ?? id,
        );
        merged = `${titles[0]} and ${titles[1]} are the same problem. ${kind.structure}. You solved it twice without being told they were related, which is the only way to be sure you solved it at all.`;
      }
      update(next);
    }
    setOutcome({ solved, explanation, merged });
  };

  /* ---------------- stages ---------------- */
  if (screen.name === 'stages') {
    return (
      <Shell>
        <div className="head">
          <h1>Every puzzle here is a real one.</h1>
          <p>
            Named problems from logic, mathematics and computer science. You are never
            told the method. You are put somewhere the method is the only way out.
          </p>
        </div>
        <div className="stages">
          {STAGES.map((stage) => {
            const unlocked = isStageUnlocked(stage.stage, solvedSet);
            const done = solvedInStage(stage.stage, solvedSet);
            return (
              <button
                key={stage.stage}
                className="stage"
                disabled={!unlocked}
                onClick={() => setScreen({ name: 'levels', stage: stage.stage })}
              >
                <span className="stage-num">{stage.stage}</span>
                <span>
                  <h3>{stage.name}</h3>
                  <p>
                    {unlocked
                      ? stage.teaches
                      : `Solve ${LEVELS_TO_UNLOCK} of ${LEVELS_PER_STAGE} in stage ${stage.stage - 1} to open this.`}
                  </p>
                </span>
                <span className="meter">
                  {done}/{LEVELS_PER_STAGE}
                </span>
              </button>
            );
          })}
        </div>
      </Shell>
    );
  }

  /* ---------------- level grid ---------------- */
  if (screen.name === 'levels') {
    const stage = STAGES.find((s) => s.stage === screen.stage)!;
    const done = solvedInStage(stage.stage, solvedSet);
    return (
      <Shell onBack={() => setScreen({ name: 'stages' })}>
        <div className="head">
          <div className="eyebrow">Stage {stage.stage}</div>
          <h1>{stage.name}</h1>
          <p>{stage.teaches}</p>
          <p style={{ marginTop: 10, fontSize: 14 }}>
            {done} of {LEVELS_PER_STAGE} solved. {LEVELS_TO_UNLOCK} opens the next stage.
            Take them in any order.
          </p>
        </div>
        <div className="levels">
          {Array.from({ length: LEVELS_PER_STAGE }, (_, i) => {
            const key = levelKey(stage.stage, i);
            const cls = solvedSet.has(key)
              ? 'solved'
              : attemptedSet.has(key)
                ? 'attempted'
                : '';
            return (
              <button
                key={i}
                className={`level ${cls}`}
                onClick={() => openLevel(stage.stage, i)}
                aria-label={`Level ${i + 1}${solvedSet.has(key) ? ', solved' : ''}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </Shell>
    );
  }

  /* ---------------- play ---------------- */
  const level = buildLevel(screen.stage, screen.index);
  const View = VIEWS[level.kindId as keyof typeof VIEWS];
  const nextIndex = screen.index + 1 < LEVELS_PER_STAGE ? screen.index + 1 : null;

  return (
    <Shell onBack={() => setScreen({ name: 'levels', stage: screen.stage })}>
      <div className="head" style={{ paddingBottom: 14 }}>
        <div className="eyebrow">
          Stage {screen.stage} · Level {screen.index + 1} · {level.label}
        </div>
        <h1 style={{ fontSize: 'clamp(24px, 6vw, 32px)', marginTop: 10 }}>{level.skin.title}</h1>
        <p style={{ fontSize: 15 }}>{level.skin.premise}</p>
      </div>

      {outcome === null ? (
        <div className="card">
          <View
            key={`${screen.stage}:${screen.index}:${attempt}`}
            level={level}
            onResolve={(solved, explanation) => resolve(level, solved, explanation)}
          />
        </div>
      ) : (
        <div className={`card result ${outcome.solved ? 'win' : 'lose'}`}>
          <h2>{outcome.solved ? 'Solved' : 'Not yet'}</h2>
          <p>{outcome.explanation}</p>
          {outcome.merged && (
            <div className="reveal">
              <div className="eyebrow" style={{ color: '#b3a9ea' }}>Codex — entries merged</div>
              <p>{outcome.merged}</p>
            </div>
          )}
          <div className="acts" style={{ justifyContent: 'center', marginTop: 22 }}>
            {!outcome.solved && (
              <button
                className="btn primary"
                onClick={() => { setOutcome(null); setAttempt((a) => a + 1); }}
              >
                Try again
              </button>
            )}
            {outcome.solved && nextIndex !== null && (
              <button
                className="btn primary"
                onClick={() => openLevel(screen.stage, nextIndex)}
              >
                Level {nextIndex + 1}
              </button>
            )}
            <button
              className="btn"
              onClick={() => setScreen({ name: 'levels', stage: screen.stage })}
            >
              Back to the stage
            </button>
          </div>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children, onBack }: { children: React.ReactNode; onBack?: () => void }) {
  return (
    <>
      <header className="bar">
        <div className="bar-in">
          <span className="brand">
            <span className="mark-dot" />
            Ology
          </span>
          <span className="spacer" />
          {onBack && (
            <button className="ghost" onClick={onBack}>
              Back
            </button>
          )}
        </div>
      </header>
      <main className="shell">{children}</main>
    </>
  );
}
