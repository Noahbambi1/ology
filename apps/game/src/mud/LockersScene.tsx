import { useEffect, useRef, useState } from 'react';
import { LOCKERS, LOCKERS_WATCHED, lockersAfter, lockersJudge, lockersTouched } from '@ology/core';
import { sfx } from './sound.js';
import { EndDeck } from './tools.js';

/**
 * The hundred lockers, staged. The player watches the first twelve students go down the
 * hall, one at a time, as often as they like. Then they chalk the lockers they say will be
 * open once all hundred have been, and the lights come on.
 */

const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 60) : n);

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function LockersScene({ onResult, onAgain, onDone }: Props) {
  /** How many students have gone so far. */
  const [gone, setGone] = useState(0);
  const [open, setOpen] = useState<boolean[]>(() => lockersAfter(0));
  /** The locker the running student is at. Only for drawing. */
  const [at, setAt] = useState<number | null>(null);
  const [chalk, setChalk] = useState<boolean[]>(() => Array(LOCKERS).fill(false));
  const [mode, setMode] = useState<'watch' | 'chalk'>('watch');
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [wrong, setWrong] = useState<number | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => pending.current.forEach(clearTimeout), []);
  const later = (fn: () => void, n: number) => { pending.current.push(setTimeout(fn, n)); };

  const running = at !== null;
  const busy = running || done !== null;

  const send = () => {
    if (busy || gone >= LOCKERS_WATCHED) return;
    const k = gone + 1;
    const stops = lockersTouched(k);
    const gap = ms(Math.max(55, Math.min(170, 1500 / stops.length)));
    stops.forEach((i, n) => later(() => {
      setAt(i);
      setOpen((prev) => prev.map((o, j) => (j === i ? !o : o)));
      sfx.tap();
    }, n * gap));
    setAt(stops[0]);
    later(() => { setAt(null); setGone(k); }, stops.length * gap + ms(120));
  };

  const rewind = () => {
    if (busy || gone === 0) return;
    sfx.stay(); setGone(0); setOpen(lockersAfter(0));
  };

  const mark = (i: number) => {
    if (busy || mode !== 'chalk') return;
    sfx.tap();
    setChalk((prev) => prev.map((c, j) => (j === i ? !c : c)));
  };

  const answer = () => {
    if (busy) return;
    const v = lockersJudge(chalk);
    setOpen(lockersAfter(LOCKERS));
    onResult(v.won);
    if (v.won) { sfx.win(); setCap({ text: 'exactly those, and no others. cracked it!', good: true }); setDone('cracked'); }
    else {
      sfx.lose(); setWrong(v.wrong ? v.wrong.locker - 1 : null);
      setCap({ text: v.wrong ? `no. locker ${v.wrong.locker} ended up ${v.wrong.open ? 'open' : 'shut'}` : 'no' }); setDone('lost');
    }
  };

  const count = chalk.filter(Boolean).length;
  const tip = mode === 'chalk' ? (count === 0 ? 'chalk every locker that ends up open' : `${count} chalked`)
    : running ? `student ${gone + 1}…` : gone === 0 ? 'all shut. nobody has been yet' : gone >= LOCKERS_WATCHED ? 'the lights go out. 88 more students go by' : `${gone} student${gone === 1 ? ' has' : 's have'} been`;

  return (
    <>
      <div className={`scene skin-hall mode-${mode}${done ? ' lights' : ''}`}>
        <div className="hall" role="group" aria-label="The lockers">
          {open.map((o, i) => (
            <button key={i} className={`lk${o ? ' open' : ''}${chalk[i] ? ' chalk' : ''}${at === i ? ' here' : ''}${wrong === i ? ' wrong' : ''}`} onClick={() => mark(i)}
              disabled={busy || mode !== 'chalk'} aria-pressed={mode === 'chalk' ? chalk[i] : undefined}
              aria-label={`Locker ${i + 1}${mode === 'chalk' || done ? (chalk[i] ? ', chalked as open' : '') : o ? ', open' : ', shut'}${done ? (o ? ', ended open' : ', ended shut') : ''}`}>
              <span className="door"><b>{i + 1}</b></span>
            </button>
          ))}
        </div>
        <div className={`cap wrap on${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">{cap?.text ?? tip}</div>
      </div>
      <div className="deck">
        {done ? (
          <EndDeck done={done} onAgain={onAgain} onDone={onDone} />
        ) : mode === 'chalk' ? (
          <>
            <button className="act hold" onClick={() => { sfx.tap(); setMode('watch'); }}><span className="ico" aria-hidden="true">👀</span>watch again</button>
            <button className="act step" onClick={answer} disabled={count === 0}><span className="ico" aria-hidden="true">💡</span>lights on</button>
          </>
        ) : (
          <>
            <button className="act small" onClick={rewind} disabled={busy || gone === 0} aria-label="Shut every locker and start the students again"><span className="ico" aria-hidden="true">↺</span>reset</button>
            <button className="act hold" onClick={send} disabled={busy || gone >= LOCKERS_WATCHED}>
              <span className="ico" aria-hidden="true">🏃</span>{gone >= LOCKERS_WATCHED ? 'no more to watch' : `send student ${gone + 1}`}
            </button>
            <button className="act step" onClick={() => { sfx.tap(); setMode('chalk'); }} disabled={busy}><span className="ico" aria-hidden="true">✎</span>my answer</button>
          </>
        )}
      </div>
    </>
  );
}
