import { useMemo, useState } from 'react';
import {
  CODE_COLOURS, CODE_LEN, CODE_LIMIT, REVE_LIMIT, REVE_START, TABLE_START, TABLE_TURNS, WYTHOFF_START,
  busJudge, codeAll, codeReply, reveMove, reveSolved, tableAfter, tableFeel,
  wythoffMoves, wythoffReply,
  type Code, type Pegs, type Reach, type TableSet,
} from '@ology/core';
import { Cap, useLater, type Props } from './BatchA.js';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn } from './tools.js';

/** The last twelve lean scenes (14 Dec 2026): fifty-two worlds, then the polish pass. */

type End = 'lost' | 'cracked' | null;
const Done = ({ onDone }: { onDone(): void }) => <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>;
const Again = ({ onAgain, off }: { onAgain(): void; off: boolean }) => <button className="act hold" onClick={() => { sfx.tap(); onAgain(); }} disabled={off}><span className="ico" aria-hidden="true">↺</span>start again</button>;

// ---------- the Reve's puzzle ----------

export function ReveScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [hist, setHist] = useState<Pegs[]>([REVE_START]);
  const [from, setFrom] = useState<number | null>(null);
  const [done, setDone] = useState<End>(null);
  const p = hist[hist.length - 1], used = hist.length - 1;
  const tap = (i: number) => {
    if (done) return;
    if (from === null) { if (!p[i].length) return sfx.stay(); sfx.tap(); return setFrom(i); }
    if (from === i) { sfx.tap(); return setFrom(null); }
    const next = reveMove(p, from, i);
    setFrom(null);
    if (next === p) return sfx.stay();
    sfx.step(); setHist([...hist, next]);
    if (reveSolved(next)) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (used + 1 >= REVE_LIMIT) { sfx.lose(); onResult(false); setDone('lost'); }
  };
  const back = () => { if (hist.length > 1) { sfx.tap(); setHist(hist.slice(0, -1)); setDone(null); setFrom(null); } };
  const cap = done === 'cracked' ? 'all six, in seventeen. cracked it!' : done === 'lost' ? 'seventeen moves, and the cheeses are not across' : from !== null ? 'onto which stool?' : used === 0 ? 'tap a stool to lift its top cheese' : '';
  return (
    <>
      <div className="scene skin-reve">
        <div className="xcount" role="status"><b>{REVE_LIMIT - used}</b> {REVE_LIMIT - used === 1 ? 'move' : 'moves'} left</div>
        <div className="xstools" role="group" aria-label="Four stools">
          {p.map((peg, i) => (
            <button key={i} className={`xstool${from === i ? ' sel' : ''}${i === 3 ? ' goal' : ''}`} onClick={() => tap(i)} disabled={done !== null}
              aria-label={`Stool ${i + 1}${i === 3 ? ', where they must end' : ''}: ${peg.length ? `cheeses ${peg.join(', ')} from the bottom` : 'empty'}`}>
              {peg.map((d, k) => <i key={d} className={from === i && k === peg.length - 1 ? 'up' : ''} style={{ width: `${28 + d * 12}%`, background: `hsl(${48 - d * 4} 95% ${72 - d * 4}%)` }}>{d}</i>)}
            </button>
          ))}
        </div>
        <Cap text={cap} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={back} /> : <><UndoBtn onClick={back} disabled={used === 0} /><Again onAgain={onAgain} off={used === 0} /></>}
      </div>
    </>
  );
}

// ---------- the code ----------

const HUES = ['#ff5d73', '#ffd23f', '#58b84f', '#4db5f0', '#9b6bd0', '#ff9f43'];
const Pin = ({ c }: { c: number }) => <span className="xpin" style={{ background: HUES[c] }}>{c + 1}</span>;

export function CodeScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const all = useMemo(codeAll, []);
  const [left, setLeft] = useState<readonly Code[]>(all);
  const [rows, setRows] = useState<{ guess: Code; score: [number, number] }[]>([]);
  const [cur, setCur] = useState<number[]>([]);
  const [done, setDone] = useState<End>(null);
  const guess = () => {
    if (cur.length < CODE_LEN || done) return;
    const r = codeReply(left, cur);
    const next = [...rows, { guess: cur, score: r.score }];
    setRows(next); setCur([]); setLeft(r.left);
    if (r.score[0] === CODE_LEN) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (next.length >= CODE_LIMIT) { sfx.lose(); onResult(false); setDone('lost'); }
    else sfx.step();
  };
  const cap = done === 'cracked' ? 'the lock opens. cracked it!' : done === 'lost' ? `it could still have been ${left[0].map((c) => c + 1).join(' ')}` : rows.length === 0 && cur.length === 0 ? 'tap colours to make a guess' : '';
  return (
    <>
      <div className="scene skin-code">
        <div className="xrows" role="log" aria-label="Guesses so far">
          {Array.from({ length: CODE_LIMIT }, (_, i) => {
            const r = rows[i], mine = i === rows.length && !done;
            return (
              <div key={i} className={`xrow${mine ? ' cur' : ''}`} aria-label={r ? `Guess ${i + 1}: ${r.guess.map((c) => c + 1).join(' ')}. ${r.score[0]} in the right place, ${r.score[1]} more of the right colour` : mine ? 'Your next guess' : undefined}>
                {Array.from({ length: CODE_LEN }, (_, k) => {
                  const c = r ? r.guess[k] : mine ? cur[k] : undefined;
                  return c === undefined ? <span key={k} className="xpin none" /> : mine ? <button key={k} className="xclear" onClick={() => { sfx.tap(); setCur(cur.slice(0, k)); }} aria-label={`Take back from colour ${k + 1}`}><Pin c={c} /></button> : <Pin key={k} c={c} />;
                })}
                <span className="xscore" aria-hidden="true">{r && <>{Array.from({ length: r.score[0] }, (_, k) => <i key={k} className="b" />)}{Array.from({ length: r.score[1] }, (_, k) => <i key={`w${k}`} />)}{r.score[0] + r.score[1] === 0 && <em>–</em>}</>}</span>
              </div>
            );
          })}
        </div>
        {!done && (
          <div className="xpalette" role="group" aria-label="Colours">
            {Array.from({ length: CODE_COLOURS }, (_, c) => <button key={c} onClick={() => { if (cur.length < CODE_LEN) { sfx.pop(); setCur([...cur, c]); } }} disabled={cur.length >= CODE_LEN} aria-label={`Colour ${c + 1}`}><Pin c={c} /></button>)}
          </div>
        )}
        <Cap text={cap} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} /> : (
          <button className="act big step" onClick={guess} disabled={cur.length < CODE_LEN}><span className="ico" aria-hidden="true">🔒</span>{cur.length < CODE_LEN ? `${CODE_LEN - cur.length} more` : 'try it'}</button>
        )}
      </div>
    </>
  );
}

// ---------- Wythoff's queen ----------

export function WythoffScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [at, setAt] = useState<readonly [number, number]>(WYTHOFF_START);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('you move first');
  const [done, setDone] = useState<End>(null);
  const later = useLater();
  const [W, H] = [WYTHOFF_START[0] + 1, WYTHOFF_START[1] + 1];
  const can = busy || done ? [] : wythoffMoves(at[0], at[1]);
  const go = (x: number, y: number) => {
    if (!can.some(([a, b]) => a === x && b === y)) return;
    sfx.step(); setAt([x, y]);
    if (x === 0 && y === 0) { sfx.win(); onResult(true); setSaid('you put her in the corner. cracked it!'); return setDone('cracked'); }
    setBusy(true); setSaid('');
    later(() => {
      const [a, b] = wythoffReply(x, y);
      sfx.pop(); setAt([a, b]); setBusy(false);
      if (a === 0 && b === 0) { sfx.lose(); onResult(false); setSaid('the owl puts her in the corner'); setDone('lost'); } else setSaid('the owl has moved her');
    }, 800);
  };
  return (
    <>
      <div className="scene skin-wythoff">
        <div className="xowl" aria-hidden="true">🦉</div>
        <div className="xgrid" style={{ gridTemplateColumns: `repeat(${W}, 1fr)` }} role="group" aria-label="The board. The corner is at the bottom left.">
          {Array.from({ length: W * H }, (_, i) => {
            const x = i % W, y = H - 1 - Math.floor(i / W), here = at[0] === x && at[1] === y, ok = can.some(([a, b]) => a === x && b === y);
            return <button key={i} className={`xsq${(x + y) % 2 ? ' dark' : ''}${ok ? ' can' : ''}${x === 0 && y === 0 ? ' corner' : ''}`} disabled={!ok} onClick={() => go(x, y)}
              aria-label={`${x} from the left edge, ${y} from the bottom${here ? ': the queen' : ok ? ': she can move here' : ''}`}>{here ? '♛' : x === 0 && y === 0 ? '★' : ''}</button>;
          })}
        </div>
        <Cap text={said} out={done} />
      </div>
      <div className="deck">{done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} /> : <Again onAgain={onAgain} off={busy} />}</div>
    </>
  );
}

// ---------- Conway's wizards ----------

export function BusScene({ cracks, onResult, onDone }: Props<unknown>) {
  const [bus, setBus] = useState(''), [age, setAge] = useState('');
  const [out, setOut] = useState<{ won: boolean; cracked: boolean; breaks: number } | null>(null);
  const b = Number(bus), a = Number(age), ok = b >= 1 && a >= 1;
  const answer = () => {
    const v = busJudge(b, a);
    onResult(v.won); if (v.won) sfx.win(); else sfx.lose();
    setOut({ won: v.won, cracked: v.won && cracks, breaks: v.breaks });
  };
  const edit = (set: (s: string) => void, len: number) => (e: { target: { value: string } }) => { set(e.target.value.replace(/\D/g, '').slice(0, len)); if (!out?.won) setOut(null); };
  const cap = !out ? '' : out.won ? `the number ${b} bus, and he is ${a}. cracked it!` : out.breaks === 1 ? 'then his answer would not have been “no”' : 'then she still could not have known his age';
  return (
    <>
      <div className="scene skin-bus">
        <div className="xbus" aria-hidden="true"><b>{bus || '?'}</b><i /><i /><i /><u /><u /></div>
        <div className={`xpair${out ? (out.won ? ' right' : ' wrong') : ''}`}>
          <label>the bus<input inputMode="numeric" value={bus} placeholder="?" disabled={out?.won} onChange={edit(setBus, 3)} /></label>
          <label>his age<input inputMode="numeric" value={age} placeholder="?" disabled={out?.won} onChange={edit(setAge, 4)} /></label>
        </div>
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {out?.won ? <Done onDone={onDone} /> : <button className="act big step" onClick={answer} disabled={!ok || out !== null}><span className="ico" aria-hidden="true">✎</span>{ok ? `bus ${b}, aged ${a}` : 'two numbers'}</button>}
      </div>
    </>
  );
}

// ---------- the spinning table ----------

const SPOT = { side: [2, 3], across: [0, 3] } as const;   // which corners the hands are drawn on: 0 1 / 2 3
export function TableScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [set, setSet] = useState<TableSet>(TABLE_START);
  const [turn, setTurn] = useState(0);
  const [hand, setHand] = useState<{ reach: Reach; felt: [boolean, boolean]; now: [boolean, boolean] } | null>(null);
  const [spin, setSpin] = useState(0);
  const [done, setDone] = useState<End>(null);
  const [said, setSaid] = useState('reach for two glasses');
  const reach = (r: Reach) => { if (hand || done) return; sfx.tap(); const felt = tableFeel(set, r); setHand({ reach: r, felt, now: felt }); setSaid('turn either over, or leave them'); };
  const letGo = () => {
    if (!hand) return;
    const next = tableAfter(set, hand.reach, hand.felt, hand.now);
    setHand(null); setSet(next); setTurn(turn + 1);
    if (next.length === 0) { sfx.win(); onResult(true); setSaid('the bell rings. cracked it!'); return setDone('cracked'); }
    if (turn + 1 >= TABLE_TURNS) { sfx.lose(); onResult(false); setSaid('five turns, and no bell. this is how they stood'); return setDone('lost'); }
    sfx.night(); setSpin(spin + 1); setSaid('no bell. the table spins');
  };
  const shown = done === 'lost' ? set[0] : null;
  return (
    <>
      <div className="scene skin-table">
        <div className="xturns" role="status" aria-label={`${TABLE_TURNS - turn} turns left`}>{Array.from({ length: TABLE_TURNS }, (_, i) => <i key={i} className={i < TABLE_TURNS - turn ? 'on' : ''} />)}</div>
        <div className="xtable" style={{ transform: `rotate(${spin * 450}deg)` }}>
          {[0, 1, 2, 3].map((c) => {
            const k = hand ? (SPOT[hand.reach] as readonly number[]).indexOf(c) : -1;
            const up = k >= 0 && hand ? hand.now[k] : done === 'cracked' ? true : shown !== null ? ((shown >> [0, 1, 3, 2][c]) & 1) === 1 : null;
            return <button key={c} className={`xglass${up === null ? ' unseen' : up ? ' up' : ' down'}${k >= 0 ? ' held' : ''}`} disabled={k < 0} style={{ transform: `rotate(${-spin * 450}deg)` }}
              onClick={() => { if (hand && k >= 0) { sfx.pop(); setHand({ ...hand, now: hand.now.map((v, i) => (i === k ? !v : v)) as [boolean, boolean] }); } }}
              aria-label={up === null ? 'A glass you cannot see' : `A glass, ${up ? 'the right way up' : 'upside down'}${k >= 0 ? ', under your hand: tap to turn it over' : ''}`} />;
          })}
        </div>
        <Cap text={said} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} /> : hand ? (
          <button className="act big step" onClick={letGo}><span className="ico" aria-hidden="true">✋</span>hands off</button>
        ) : (
          <><button className="act step" onClick={() => reach('side')}>two side by side</button><button className="act step" onClick={() => reach('across')}>two across</button></>
        )}
      </div>
    </>
  );
}
