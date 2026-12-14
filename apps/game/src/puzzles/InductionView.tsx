import { useRef, useState } from 'react';
import {
  induction,
  correctAction,
  othersOnRound,
  type InductionAction,
  type InductionPuzzle,
  type InductionSkin,
} from '@ology/core';
import { Actions, Figure } from '../components.js';
import type { ViewProps } from './types.js';

type Motion = 'shrug' | 'speak' | null;

const reduced =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 80) : ms));

/**
 * The player's move is *when* they move. Passing asserts "I still cannot tell", so
 * passing one round too long fails exactly as declaring one round too early does.
 */
export default function InductionView({ level, onResolve }: ViewProps) {
  const puzzle = level.puzzle as InductionPuzzle;
  const skin = level.skin as InductionSkin;

  const [round, setRound] = useState(1);
  const [committed, setCommitted] = useState(!puzzle.requirePrediction);
  const [prediction, setPrediction] = useState<number | null>(null);
  const [bubbles, setBubbles] = useState<(string | null)[]>(() => Array(puzzle.n).fill(null));
  const [motions, setMotions] = useState<Motion[]>(() => Array(puzzle.n).fill(null));
  const [feed, setFeed] = useState<string[]>([
    puzzle.mode === 'public'
      ? `<b>${skin.announcer}</b> — "at least ${puzzle.j === 1 ? 'one' : puzzle.j} of you ${puzzle.j === 1 ? 'is' : 'are'} ${skin.marked}." Said aloud, to everyone at once.`
      : puzzle.mode === 'private'
        ? `<b>${skin.announcer}</b> goes along the line and whispers to each of you in turn.`
        : `<b>${skin.announcer}</b> says nothing at all.`,
  ]);
  const [candidateDead, setCandidateDead] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const actions = useRef<InductionAction[]>([]);

  const labelFor = (i: number) =>
    i === 0 ? 'You' : `${skin.group.replace(/s$/, '')} ${i + 1}`;

  async function play(action: InductionAction) {
    if (busy) return;
    setBusy(true);
    setError('');
    actions.current = [...actions.current, action];

    const expected = correctAction(puzzle, round);
    const mine =
      action === 'pass'
        ? 'Pass'
        : action === 'declare-marked'
          ? `I am ${skin.marked}`
          : `I am ${skin.unmarked}`;

    if (action !== expected) {
      setBubbles((b) => b.map((_, i) => (i === 0 ? mine : null)));
      setMotions((m) => m.map((_, i) => (i === 0 ? (action === 'pass' ? 'shrug' : 'speak') : null)));
      await wait(420);
      onResolve(false, induction.explain(puzzle, skin));
      return;
    }

    const others = othersOnRound(puzzle, round);
    const nextBubbles = puzzle.states.map((_, i) => {
      if (i === 0) return mine;
      const act = others[i];
      if (act === 'pass') return 'Pass';
      if (act === 'declare-marked') return skin.act;
      if (act === 'declare-unmarked') return `I am ${skin.unmarked}`;
      return null;
    });
    setBubbles(nextBubbles);
    setMotions(
      puzzle.states.map((_, i) =>
        (i === 0 ? action === 'pass' : others[i] === 'pass') ? 'shrug' : 'speak',
      ),
    );

    await wait(640);
    setMotions(Array(puzzle.n).fill(null));

    const anyDeclared = others.some((o) => o === 'declare-marked');
    setFeed((f) => [
      ...f,
      anyDeclared
        ? `<b>${skin.round} ${round}</b> — ${others.filter((o) => o === 'declare-marked').length} ${skin.act}.`
        : `<b>${skin.round} ${round}</b> — nobody moves.`,
    ]);

    if (action !== 'pass') {
      onResolve(induction.verify(puzzle, { prediction, actions: actions.current }), induction.explain(puzzle, skin));
      return;
    }

    if (puzzle.breakRound !== null && round === puzzle.breakRound && !anyDeclared) {
      setCandidateDead(true);
    }

    const next = round + 1;
    if (puzzle.actRound === null && next > puzzle.roundLimit) {
      onResolve(
        induction.verify(puzzle, { prediction, actions: actions.current }),
        induction.explain(puzzle, skin),
      );
      return;
    }

    setRound(next);
    setBubbles(Array(puzzle.n).fill(null));
    setBusy(false);
  }

  const showScaffold = puzzle.mode === 'public' && !puzzle.requirePrediction;

  if (!committed) {
    return (
      <>
        <div className="eyebrow">Call it first</div>
        <p className="note" style={{ marginTop: 8 }}>
          Before a single {skin.round} runs: which {skin.round} will you speak on? A wrong
          call voids the attempt even if you then play it perfectly.
        </p>
        <div className="acts">
          {Array.from({ length: puzzle.n + 1 }, (_, i) => i + 1).map((r) => (
            <button
              key={r}
              className={`btn${prediction === r ? ' primary' : ''}`}
              aria-pressed={prediction === r}
              onClick={() => { setPrediction(r); setError(''); }}
            >
              {r}
            </button>
          ))}
          <button
            className="btn"
            aria-pressed={prediction === null && error === ''}
            onClick={() => { setPrediction(null); setError(''); }}
          >
            Never
          </button>
        </div>
        <Actions>
          <button
            className="btn primary"
            onClick={() => {
              if (prediction !== puzzle.actRound) {
                onResolve(false, induction.explain(puzzle, skin));
                return;
              }
              setFeed((f) => [
                ...f,
                `<b>You</b> — "I will speak on ${skin.round} ${prediction ?? '—'}."`,
              ]);
              setCommitted(true);
            }}
          >
            Commit
          </button>
        </Actions>
        <p className="note">
          You can see <b>{puzzle.seen}</b> {skin.marked}.
        </p>
      </>
    );
  }

  return (
    <>
      <div className="track">
        {Array.from({ length: puzzle.roundLimit }, (_, i) => i + 1).map((r) => (
          <div key={r} className={`tick${r < round ? ' past' : r === round ? ' now' : ''}`}>
            {r}
          </div>
        ))}
      </div>

      <div className="row">
        {puzzle.states.map((marked, i) => (
          <Figure
            key={i}
            isMe={i === 0}
            name={labelFor(i)}
            state={i === 0 ? 'unknown' : marked ? 'marked' : 'clear'}
            bubble={bubbles[i]}
            quiet={bubbles[i] === 'Pass'}
            motion={motions[i]}
          />
        ))}
      </div>

      {showScaffold && (
        <div className="cands">
          <div className={`cand${candidateDead ? ' dead' : ''}`}>
            <h4>If I am {skin.unmarked}</h4>
            <p>
              then {puzzle.seen} {puzzle.seen === 1 ? 'is' : 'are'} {skin.marked}, and the
              silence breaks on {skin.round} {puzzle.seen - puzzle.j + 1}.
            </p>
          </div>
          <div className={`cand${candidateDead ? ' live' : ''}`}>
            <h4>If I am {skin.marked}</h4>
            <p>
              then {puzzle.seen + 1} are {skin.marked}, and the silence breaks on{' '}
              {skin.round} {puzzle.seen - puzzle.j + 2}.
            </p>
          </div>
        </div>
      )}

      <Actions>
        <button className="btn" disabled={busy} onClick={() => play('pass')}>Pass</button>
        <button className="btn mark" disabled={busy} onClick={() => play('declare-marked')}>
          I am {skin.marked}
        </button>
        <button className="btn clear" disabled={busy} onClick={() => play('declare-unmarked')}>
          I am {skin.unmarked}
        </button>
      </Actions>
      <p className="err">{error}</p>
      <p className="note">
        You can see <b>{puzzle.seen}</b> {skin.marked}. Passing is a move: it says you
        still cannot tell.
      </p>

      <div className="feed">
        {feed.map((line, i) => (
          <div key={i} dangerouslySetInnerHTML={{ __html: line }} />
        ))}
      </div>
    </>
  );
}
