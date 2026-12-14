import { useMemo, useState } from 'react';
import {
  CHOMP_COLS, CHOMP_ROWS, CHOMP_START, CODE_COLOURS, CODE_LEN, CODE_LIMIT, GUARD_QUEENS, LANGFORD_N, LANGFORD_START,
  REVE_LIMIT, REVE_START, TABLE_START, TABLE_TURNS, WYTHOFF_START,
  busJudge, chompBite, chompOnlyPoison, chompReply, codeAll, codeReply, coconutJudge, coconutNight,   langfordLift, langfordPlace, langfordSolved, queensCover, reveMove, reveSolved, tableAfter, tableFeel,
  wythoffMoves, wythoffReply,
  type Bar, type Code, type Pegs, type Reach, type Row, type TableSet,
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

// ---------- chomp ----------

export function ChompScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [bar, setBar] = useState<Bar>(CHOMP_START);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('you bite first');
  const [done, setDone] = useState<End>(null);
  const later = useLater();
  const bite = (r: number, c: number) => {
    if (busy || done || c >= bar[r]) return;
    if (r === 0 && c === 0) {
      if (!chompOnlyPoison(bar)) return sfx.stay();
      sfx.lose(); onResult(false); setBar([0, 0, 0, 0]); setSaid('only the poisoned square was left for you'); return setDone('lost');
    }
    sfx.pop();
    const mine = chompBite(bar, r, c);
    setBar(mine); setBusy(true); setSaid('');
    later(() => {
      const reply = chompReply(mine);
      setBusy(false);
      if (!reply) { sfx.win(); onResult(true); setSaid('the mouse is left with the poison. cracked it!'); return setDone('cracked'); }
      sfx.step();
      const theirs = chompBite(mine, reply[0], reply[1]);
      setBar(theirs);
      setSaid(chompOnlyPoison(theirs) ? 'the mouse leaves you the poisoned square' : 'the mouse takes a bite');
    }, 800);
  };
  return (
    <>
      <div className="scene skin-chomp">
        <div className="xowl" aria-hidden="true">🐭</div>
        <div className="xbar" style={{ gridTemplateColumns: `repeat(${CHOMP_COLS}, 1fr)` }} role="group" aria-label="The bar of chocolate">
          {Array.from({ length: CHOMP_ROWS * CHOMP_COLS }, (_, i) => {
            const r = Math.floor(i / CHOMP_COLS), c = i % CHOMP_COLS, here = c < bar[r];
            return <button key={i} className={`xchoc${here ? '' : ' gone'}${r === 0 && c === 0 ? ' poison' : ''}`} disabled={!here || busy || done !== null} onClick={() => bite(r, c)}
              aria-label={`Row ${r + 1}, column ${c + 1}: ${here ? (r === 0 && c === 0 ? 'the poisoned square' : 'chocolate') : 'eaten'}`}>{r === 0 && c === 0 && here ? '☠' : ''}</button>;
          })}
        </div>
        <Cap text={said} out={done} />
      </div>
      <div className="deck">{done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} /> : <Again onAgain={onAgain} off={busy || bar === CHOMP_START} />}</div>
    </>
  );
}

// ---------- Langford's pairs ----------

export function LangfordScene({ onResult, onDone }: Props<unknown>) {
  const [row, setRow] = useState<Row>(LANGFORD_START);
  const [k, setK] = useState<number | null>(null);
  const won = langfordSolved(row);
  const place = (i: number) => {
    if (won) return;
    if (row[i] !== null) { sfx.tap(); const v = row[i] as number; setRow(langfordLift(row, v)); return setK(v); }
    if (k === null) return sfx.stay();
    const next = langfordPlace(row, k, i);
    if (next === row) return sfx.stay();
    sfx.pop(); setRow(next); setK(null);
    if (langfordSolved(next)) { sfx.win(); onResult(true); }
  };
  const cap = won ? 'every pair fits. cracked it!' : k !== null ? `where does the left ${k} go?` : row.every((v) => v === null) ? 'pick a number' : '';
  return (
    <>
      <div className="scene skin-langford">
        <div className="xslots" role="group" aria-label="Fourteen places in a row">
          {row.map((v, i) => <button key={i} className={`xslot${v ? ' full' : ''}`} style={v ? { background: HUES[(v - 1) % 6] } : undefined} onClick={() => place(i)} disabled={won} aria-label={`Place ${i + 1}: ${v ?? 'empty'}`}>{v}</button>)}
        </div>
        {!won && (
          <div className="xtray" role="group" aria-label="Pairs still to place">
            {Array.from({ length: LANGFORD_N }, (_, i) => i + 1).map((v) => <button key={v} className={k === v ? 'sel' : ''} style={{ background: HUES[(v - 1) % 6] }} disabled={row.includes(v)} onClick={() => { sfx.tap(); setK(k === v ? null : v); }} aria-pressed={k === v} aria-label={`The two ${v}s`}>{v}<small>{v}</small></button>)}
          </div>
        )}
        <Cap text={cap} out={won ? 'cracked' : null} />
      </div>
      <div className="deck">
        {won ? <Done onDone={onDone} /> : <button className="act hold" onClick={() => { sfx.stay(); setRow(LANGFORD_START); setK(null); }} disabled={row.every((v) => v === null)}><span className="ico" aria-hidden="true">↺</span>clear the row</button>}
      </div>
    </>
  );
}

// ---------- five queens ----------

export function GuardScene({ onResult, onDone }: Props<unknown>) {
  const [qs, setQs] = useState<number[]>([]);
  const cover = queensCover(qs), free = cover.filter((c) => !c).length, won = free === 0;
  const tap = (i: number) => {
    if (won) return;
    if (qs.includes(i)) { sfx.tap(); return setQs(qs.filter((q) => q !== i)); }
    if (qs.length >= GUARD_QUEENS) return sfx.stay();
    sfx.pop();
    const next = [...qs, i];
    setQs(next);
    if (queensCover(next).every(Boolean)) { sfx.win(); onResult(true); }
  };
  const cap = won ? 'not a square unguarded. cracked it!' : qs.length === 0 ? 'tap a square to put a queen on it' : qs.length === GUARD_QUEENS ? `${free} ${free === 1 ? 'square is' : 'squares are'} still safe from them` : '';
  return (
    <>
      <div className="scene skin-guard">
        <div className="xcount" role="status"><b>{GUARD_QUEENS - qs.length}</b> {GUARD_QUEENS - qs.length === 1 ? 'queen' : 'queens'} in hand</div>
        <div className="xchess" role="group" aria-label="The chessboard">
          {cover.map((hit, i) => <button key={i} className={`xsq${(Math.floor(i / 8) + i) % 2 ? ' dark' : ''}${hit ? ' hit' : ''}`} onClick={() => tap(i)} disabled={won}
            aria-label={`Row ${Math.floor(i / 8) + 1}, column ${(i % 8) + 1}: ${qs.includes(i) ? 'a queen' : hit ? 'guarded' : 'not guarded'}`}>{qs.includes(i) ? '♛' : ''}</button>)}
        </div>
        <Cap text={cap} out={won ? 'cracked' : null} />
      </div>
      <div className="deck">
        {won ? <Done onDone={onDone} /> : <button className="act hold" onClick={() => { sfx.stay(); setQs([]); }} disabled={!qs.length}><span className="ico" aria-hidden="true">↺</span>clear the board</button>}
      </div>
    </>
  );
}

// ---------- the monkey and the coconuts ----------

const NTH = ['first', 'second', 'third', 'fourth', 'fifth'];
export function CoconutScene({ cracks, onResult, onDone }: Props<unknown>) {
  const [typed, setTyped] = useState('');
  const [out, setOut] = useState<{ won: boolean; cracked: boolean; n: number } | null>(null);
  const n = /^\d{1,6}$/.test(typed) ? Number(typed) : 0;
  const count = () => {
    const v = coconutJudge(n);
    onResult(v.won); if (v.won) sfx.win(); else sfx.lose();
    setOut({ won: v.won, cracked: v.won && cracks, n });
  };
  const night = out ? coconutNight(out.n) : null;
  const cap = !out || !night ? '' : out.won ? 'the smallest pile there is. cracked it!' : night.stuck < 0 ? 'that pile works. so does a smaller one'
    : night.stuck === 5 ? `in the morning ${night.found[5]} are left, and that will not share by five` : `the ${NTH[night.stuck]} sailor finds ${night.found[night.stuck]}: one for the monkey, and the rest will not share by five`;
  return (
    <>
      <div className="scene skin-coconut">
        <div className="xowl" aria-hidden="true">🐒</div>
        <div className="xnight" aria-hidden={!night}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const f = night && i < night.found.length ? night.found[i] : null, bad = night && night.stuck === i;
            return <span key={i} className={`${f === null ? 'none' : ''}${bad ? ' bad' : ''}`}><small>{i < 5 ? `${i + 1}` : '☀'}</small><b>{f ?? ''}</b></span>;
          })}
        </div>
        <label className="xpile">the pile<input inputMode="numeric" value={typed} placeholder="?" disabled={out?.won} aria-label="How many coconuts in the pile"
          onChange={(e) => { setTyped(e.target.value.replace(/\D/g, '').slice(0, 6)); if (!out?.won) setOut(null); }} /></label>
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {out?.won ? <Done onDone={onDone} /> : <button className="act big step" onClick={count} disabled={n < 1 || out !== null}><span className="ico" aria-hidden="true">🥥</span>{n < 1 ? 'how many?' : `${n} coconuts`}</button>}
      </div>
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
