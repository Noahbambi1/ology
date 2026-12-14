import { useEffect, useRef, useState } from 'react';
import {
  HORSES, HORSES_LANES, HORSES_RACES, horsesCanRace, horsesJudge, horsesRace, horsesStart, type HorsesState,
} from '@ology/core';
import { COATS, Horse, HorseHead } from './art.js';
import { sfx } from './sound.js';
import { EndDeck } from './tools.js';

/**
 * The twenty-five horses, staged. Tap five into the gates and race them: you see the order
 * they finish in and nothing else. Every race stays on the race card. The pencil is the
 * player's own: the game never marks a horse.
 */

const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 70) : n);
const coat = (h: number) => COATS[h % COATS.length];
const PLACE = ['1st', '2nd', '3rd'];

/** Pencil marks: nothing, still in it, out of it. */
type Mark = 0 | 1 | 2;

interface Props { puzzle: unknown; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }

export default function HorsesScene({ onResult, onAgain, onDone }: Props) {
  const [state, setState] = useState<HorsesState>(() => horsesStart(Math.random));
  const [gate, setGate] = useState<number[]>([]);
  const [marks, setMarks] = useState<Mark[]>(() => Array(HORSES).fill(0));
  const [tool, setTool] = useState<'pick' | 'mark' | 'name'>('pick');
  const [named, setNamed] = useState<number[]>([]);
  /** The race being run right now, as its finishing order. */
  const [running, setRunning] = useState<number[] | null>(null);
  const [lit, setLit] = useState<number | null>(null);
  const [done, setDone] = useState<'lost' | 'cracked' | null>(null);
  const [cap, setCap] = useState<{ text: string; good?: boolean } | null>(null);

  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => pending.current.forEach(clearTimeout), []);

  const left = HORSES_RACES - state.races.length;
  const busy = running !== null || done !== null;

  const tap = (h: number) => {
    if (busy) return;
    if (tool === 'mark') {
      sfx.tap();
      return setMarks((prev) => prev.map((m, k) => (k === h ? (((m + 1) % 3) as Mark) : m)));
    }
    if (tool === 'name') {
      sfx.tap();
      return setNamed((prev) => (prev.includes(h) ? prev.filter((k) => k !== h) : prev.length < 3 ? [...prev, h] : prev));
    }
    if (left === 0) { sfx.stay(); return; }
    if (gate.includes(h)) sfx.tap(); else if (gate.length >= HORSES_LANES) { sfx.stay(); return; } else sfx.pop();
    setGate((prev) => (prev.includes(h) ? prev.filter((k) => k !== h) : prev.length < HORSES_LANES ? [...prev, h] : prev));
  };

  const race = () => {
    if (busy || !horsesCanRace(state, gate)) return;
    const r = horsesRace(state, gate);
    sfx.step();
    setRunning(r.order);
    setGate([]);
    pending.current.push(setTimeout(() => { setRunning(null); setState(r.state); setLit(r.state.races.length - 1); sfx.stay(); }, ms(3100)));
  };

  const answer = () => {
    if (busy || named.length !== 3) return;
    const v = horsesJudge(state, named as [number, number, number]);
    onResult(v.won);
    if (v.won) { sfx.win(); setCap({ text: 'the three fastest, and no doubt about it. cracked it!', good: true }); setDone('cracked'); }
    else { sfx.lose(); setCap({ text: v.upset ? `no. horse ${v.upset.rival + 1} was faster than horse ${v.upset.named + 1}` : 'no' }); setDone('lost'); }
  };

  const MARK = ['', ', marked as still in it', ', marked as out of it'];

  return (
    <>
      <div className={`scene skin-derby tool-${tool}`}>
        <ol className="card7" aria-label="The race card">
          {Array.from({ length: HORSES_RACES }, (_, i) => {
            const r = state.races[i];
            return (
              <li key={i} className={`${r ? 'run' : ''}${lit === i ? ' new' : ''}`} aria-label={r ? `Race ${i + 1}: ${r.map((h) => h + 1).join(', then ')}` : `Race ${i + 1}: not run yet`}>
                <b>{i + 1}</b>
                {r ? r.map((h, k) => <span key={h} style={{ background: coat(h) }} className={k === 0 ? 'won' : ''}>{h + 1}</span>) : <em />}
              </li>
            );
          })}
        </ol>

        <div className="paddock" role="group" aria-label="The paddock">
          {Array.from({ length: HORSES }, (_, h) => {
            const at = named.indexOf(h);
            return (
              <button key={h} className={`nag${gate.includes(h) ? ' in' : ''} m${marks[h]}${at >= 0 ? ' named' : ''}`} onClick={() => tap(h)} disabled={busy}
                aria-pressed={gate.includes(h)}
                aria-label={`Horse ${h + 1}${gate.includes(h) ? ', in the gates' : ''}${MARK[marks[h]]}${at >= 0 ? `, named ${PLACE[at]}` : ''}`}>
                <HorseHead coat={coat(h)} />
                <b>{h + 1}</b>
                {at >= 0 ? <em className="pl" aria-hidden="true">{at + 1}</em> : marks[h] !== 0 && <em aria-hidden="true">{marks[h] === 1 ? '★' : '✕'}</em>}
              </button>
            );
          })}
        </div>

        <div className="tools">
          <button className={`tl${tool === 'mark' ? ' on' : ''}`} onClick={() => { sfx.tap(); setTool(tool === 'mark' ? 'pick' : 'mark'); }} disabled={busy} aria-pressed={tool === 'mark'} aria-label="Pencil: mark horses">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 20 L5 15 L16 4 L20 8 L9 19 Z" fill="#ffd23f" stroke="#2f2a24" strokeWidth="2.2" strokeLinejoin="round" /><path d="M14 6 L18 10" stroke="#2f2a24" strokeWidth="2.2" /></svg>
          </button>
          <button className="tl" onClick={() => { sfx.tap(); setMarks(Array(HORSES).fill(0)); }} disabled={busy || marks.every((m) => m === 0)} aria-label="Rub out every mark">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 15 L13 5 L20 11 L12 20 H7 Z" fill="#ff9fb0" stroke="#2f2a24" strokeWidth="2.2" strokeLinejoin="round" /><path d="M9 10 L16 16" stroke="#2f2a24" strokeWidth="2.2" /></svg>
          </button>
        </div>

        {running && (
          <div className="track" aria-hidden="true">
            {[...running].sort((a, b) => a - b).map((h) => {
              const at = running.indexOf(h);
              return (
                <div key={h} className="lane">
                  <span className="runner" style={{ animationDuration: `${ms(1500 + at * 260)}ms` }}><Horse coat={coat(h)} /><b>{h + 1}</b></span>
                </div>
              );
            })}
            <i className="post" />
          </div>
        )}

        <div className={`cap wrap${cap || tool !== 'pick' ? ' on' : ''}${cap ? (cap.good ? ' good' : ' warn') : ''}`} role="status" aria-live="polite">
          {cap?.text ?? (tool === 'name' ? (named.length < 3 ? `tap the ${PLACE[named.length]} fastest` : 'sure?') : tool === 'mark' ? 'tap a horse: still in it, out of it, clear' : '')}
        </div>
        <p className="sr" role="status" aria-live="polite">{lit !== null && state.races[lit] ? `Race ${lit + 1} finished: ${state.races[lit].map((h) => h + 1).join(', then ')}.` : ''}</p>
      </div>
      <div className="deck">
        {done ? (
          <EndDeck done={done} onAgain={onAgain} onDone={onDone} />
        ) : tool === 'name' ? (
          <>
            <button className="act hold" onClick={() => { sfx.tap(); setTool('pick'); setNamed([]); }}><span className="ico" aria-hidden="true">✕</span>not yet</button>
            <button className="act step" onClick={answer} disabled={named.length !== 3}><span className="ico" aria-hidden="true">🏆</span>that's my three</button>
          </>
        ) : (
          <>
            <button className="act hold" onClick={race} disabled={busy || gate.length !== HORSES_LANES || left === 0}>
              <span className="ico" aria-hidden="true">🏁</span>{left === 0 ? 'no races left' : gate.length === HORSES_LANES ? `race! (${left} left)` : `pick five (${gate.length}/5) · ${left} left`}
            </button>
            <button className="act step" onClick={() => { sfx.tap(); setTool('name'); setGate([]); }} disabled={busy}>
              <span className="ico" aria-hidden="true">☝</span>name the top three
            </button>
          </>
        )}
      </div>
    </>
  );
}
