import { useState, type CSSProperties } from 'react';
import {
  ICOSIAN_ROADS, ICOSIAN_TOWNS, LIGHTS_SIDE, SEND_LETTERS,
  censusJudge, icosianGo, icosianMoves, icosianSolved, icosianStuck, josephusOrder, lightsPress, lightsSolved,
  pegCount, pegJump, pegMoves, pegSolved, pegStuck, sendJudge,
  type CensusDeal, type JosephusDeal, type PegBoard,
} from '@ology/core';
import { Cap, useLater, type Out, type Props } from './BatchA.js';
import { sfx } from './sound.js';
import { EndDeck, UndoBtn } from './tools.js';

/**
 * Six stage-3 puzzles, first built lean and given their own scenes in the hardening pass:
 * the lantern garden (lights out), the doorstep (the census taker), the telegram (send
 * more money), the ring of soldiers (Josephus), Hamilton's board (the Icosian game) and
 * the peg boards (the triangle here, the English board in stage 5).
 */

const INK = '#2f2a24';
type End = 'lost' | 'cracked' | null;
const Done = ({ onDone }: { onDone(): void }) => <button className="act big" onClick={() => { sfx.tap(); onDone(); }}><span className="ico" aria-hidden="true">★</span>done</button>;
const Again = ({ onAgain, off }: { onAgain(): void; off: boolean }) => <button className="act hold" onClick={() => { sfx.tap(); onAgain(); }} disabled={off}><span className="ico" aria-hidden="true">↺</span>start again</button>;

// ---------- lights out: the lantern garden ----------

export const LampsFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 60 70"><g stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"><path d="M30 2 V12" /><rect x="20" y="10" width="20" height="7" rx="2" fill="#7a4a22" /><rect x="10" y="17" width="40" height="40" rx="16" fill="#ffd23f" /><path d="M22 18 V56 M38 18 V56" stroke="#e0a800" /><rect x="22" y="57" width="16" height="6" rx="2" fill="#7a4a22" /><path d="M30 63 V69" stroke="#ff5d73" /></g></svg>
  </span>
);

export function LightsScene({ onResult, onDone }: Props<unknown>) {
  const [hist, setHist] = useState<{ g: boolean[]; at: number }[]>(() => [{ g: Array(LIGHTS_SIDE * LIGHTS_SIDE).fill(true), at: -1 }]);
  const [won, setWon] = useState(false);
  const { g, at } = hist[hist.length - 1];
  const press = (i: number) => {
    if (won) return;
    sfx.pop();
    const next = lightsPress(g, i);
    setHist([...hist, { g: next, at: i }]);
    if (lightsSolved(next)) { sfx.win(); onResult(true); setWon(true); }
  };
  const near = (i: number) => at >= 0 && (i === at || (Math.abs(i - at) === 1 && Math.floor(i / LIGHTS_SIDE) === Math.floor(at / LIGHTS_SIDE)) || Math.abs(i - at) === LIGHTS_SIDE);
  const lit = g.filter(Boolean).length;
  return (
    <>
      <div className={`scene skin-lanterns${won ? ' dark' : ''}`}>
        <i className="lmoon" aria-hidden="true" />
        <div className="llit" role="status" aria-label={`${lit} lamps lit`}><b>{lit}</b> lit</div>
        <div className="lgrid" role="group" aria-label="Twenty-five lamps">
          {g.map((on, i) => <button key={near(i) ? `${i}-${hist.length}` : i} className={`lantern${on ? ' on' : ''}${near(i) ? ' flick' : ''}`} onClick={() => press(i)} disabled={won} aria-label={`Row ${Math.floor(i / LIGHTS_SIDE) + 1}, column ${(i % LIGHTS_SIDE) + 1}: ${on ? 'lit' : 'dark'}`}><i /></button>)}
        </div>
        <Cap text={won ? 'every lamp is out. cracked it!' : hist.length === 1 ? 'tap a lamp' : ''} out={won ? 'cracked' : null} />
      </div>
      <div className="deck">
        {won ? <Done onDone={onDone} /> : (
          <><UndoBtn onClick={() => { sfx.tap(); setHist(hist.slice(0, -1)); }} disabled={hist.length === 1} /><button className="act hold" onClick={() => { sfx.tap(); setHist([hist[0]]); }} disabled={hist.length === 1}><span className="ico" aria-hidden="true">↺</span>all lit again</button></>
        )}
      </div>
    </>
  );
}

// ---------- the census taker: the doorstep ----------

function Taker() {
  return (
    <svg viewBox="0 0 80 130" aria-hidden="true">
      <g stroke={INK} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M28 128 V98 M50 128 V98" /><path d="M20 128 H30 M48 128 H58" />
        <path d="M18 60 Q40 50 60 60 L62 100 H16 Z" fill="#4db5f0" />
        <circle cx="39" cy="38" r="16" fill="#ffd9b8" />
        <path d="M20 30 H58 L54 14 H24 Z" fill="#4a4458" /><path d="M14 30 H64" />
        <circle cx="33" cy="38" r="1.9" fill={INK} stroke="none" /><circle cx="46" cy="38" r="1.9" fill={INK} stroke="none" /><path d="M34 46 q5 3 10 0" fill="none" />
        <rect x="44" y="66" width="26" height="32" rx="3" fill="#c98a4b" transform="rotate(8 57 82)" /><rect x="48" y="71" width="18" height="22" rx="1" fill="#fffdf4" transform="rotate(8 57 82)" />
        <path d="M22 66 Q30 84 48 80" fill="none" />
      </g>
    </svg>
  );
}
export const CensusFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 60 70"><g stroke={INK} strokeWidth="3" strokeLinejoin="round"><path d="M8 68 V30 Q8 6 30 6 Q52 6 52 30 V68 Z" fill="#e9573f" /><rect x="19" y="20" width="22" height="14" rx="3" fill="#ffd23f" /><circle cx="43" cy="44" r="3" fill="#ffd23f" /><path d="M2 68 H58" strokeLinecap="round" /></g><text x="30" y="32" textAnchor="middle" fontSize="13" fontWeight="700" fill={INK} fontFamily="inherit">?</text></svg>
  </span>
);

export function CensusScene({ puzzle: d, cracks, onResult, onDone }: Props<CensusDeal>) {
  const [ages, setAges] = useState(['', '', '']);
  const [out, setOut] = useState<{ won: boolean; cracked: boolean; breaks: number } | null>(null);
  const nums = ages.map((a) => (/^\d{1,3}$/.test(a) ? Number(a) : NaN)), ok = nums.every((n) => n >= 1);
  const answer = () => {
    const v = censusJudge(d, nums);
    onResult(v.won); if (v.won) sfx.win(); else sfx.lose();
    setOut({ won: v.won, cracked: v.won && cracks, breaks: v.breaks });
  };
  const cap = !out ? '' : out.won ? `${[...nums].sort((a, b) => a - b).join(', ')}. cracked it!`
    : out.breaks === 1 ? `those multiply to ${nums[0] * nums[1] * nums[2]}, not ${d.product}` : out.breaks === 2 ? 'then the house number alone would have told him' : `then there would be no one ${d.clue}`;
  return (
    <>
      <div className="scene skin-doorstep">
        <div className="dstreet" aria-hidden="true">
          <span className="dhouse next"><i className="dwin" /><b>?</b><i className="dknob" /></span>
          <span className="dtaker"><Taker /></span>
          <span className="dhouse"><i className="dwin lit" /><i className="dknob" /></span>
        </div>
        <div className={`dpad${out ? (out.won ? ' right' : ' wrong') : ''}`}>
          <i className="dclip" aria-hidden="true" />
          <p aria-hidden="true"><span>× = <b>{d.product}</b></span><span>+ = <b>next door</b></span><span>the <b>{d.clue}</b></span></p>
          <div className="dages">
            {ages.map((a, i) => <input key={i} inputMode="numeric" value={a} placeholder="?" disabled={out?.won} aria-label={`Age of daughter ${i + 1}`}
              onChange={(e) => { setAges(ages.map((x, k) => (k === i ? e.target.value.replace(/\D/g, '').slice(0, 3) : x))); if (!out?.won) setOut(null); }} />)}
          </div>
        </div>
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {out?.won ? <Done onDone={onDone} />
          : <button className="act big step" onClick={answer} disabled={!ok || out !== null}><span className="ico" aria-hidden="true">✎</span>{ok ? `they are ${nums.join(', ')}` : 'three ages'}</button>}
      </div>
    </>
  );
}

// ---------- SEND + MORE = MONEY: the telegram ----------

export const SendFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 76 56"><g stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"><rect x="3" y="6" width="70" height="46" rx="4" fill="#fffdf4" /><path d="M3 10 L38 34 L73 10" fill="none" /><circle cx="56" cy="38" r="9" fill="#ffd23f" /></g><text x="56" y="43" textAnchor="middle" fontSize="13" fontWeight="700" fill={INK} fontFamily="inherit">$</text></svg>
  </span>
);

export function SendScene({ cracks, onResult, onDone }: Props<unknown>) {
  const [m, setM] = useState<Record<string, number>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [out, setOut] = useState<{ won: boolean; cracked: boolean; line: string } | null>(null);
  const locked = out?.won === true;
  const put = (v: number | null) => {
    if (!sel || locked) return;
    sfx.pop(); setOut(null);
    const next = { ...m }, holder = SEND_LETTERS.find((l) => m[l] === v);
    if (holder && v !== null) { if (m[sel] === undefined) delete next[holder]; else next[holder] = m[sel]; }
    if (v === null) delete next[sel]; else next[sel] = v;
    setM(next);
  };
  const full = SEND_LETTERS.every((l) => m[l] !== undefined);
  const check = () => {
    const v = sendJudge(m);
    onResult(v.won); if (v.won) sfx.win(); else sfx.lose();
    setSel(null);
    setOut({ won: v.won, cracked: v.won && cracks, line: v.won ? `${v.send} + ${v.more} = ${v.money}. cracked it!` : v.lead ? 'a number cannot start with a nought' : `${v.send} + ${v.more} makes ${v.send + v.more}, not ${v.money}` });
  };
  const word = (w: string) => (
    <div className="wword" role="group" aria-label={w}>
      {[...w].map((l, i) => <button key={i} className={`wltr${sel === l ? ' sel' : ''}${m[l] !== undefined ? ' has' : ''}`} onClick={() => { sfx.tap(); setSel(sel === l ? null : l); }} disabled={locked} aria-label={`${l}: ${m[l] ?? 'no digit yet'}`}><b>{l}</b><i key={m[l] ?? 'none'}>{m[l] ?? ''}</i></button>)}
    </div>
  );
  const padOn = sel !== null && !locked;
  return (
    <>
      <div className="scene skin-wire">
        <div className={`wslip${out ? (out.won ? ' right' : ' wrong') : ''}`}>
          <i className="wstamp" aria-hidden="true" />
          {word('SEND')}<span className="wplus" aria-hidden="true">+</span>{word('MORE')}<hr />{word('MONEY')}
        </div>
        <div className={`numpad ten wpad${padOn ? '' : ' off'}`} role="group" aria-label={sel ? `A digit for ${sel}` : 'Digits'} aria-hidden={!padOn}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => <button key={v} className={sel && m[sel] === v ? 'on' : SEND_LETTERS.some((l) => m[l] === v) ? 'taken' : ''} onClick={() => put(v)} disabled={!padOn}>{v}</button>)}
          <button onClick={() => put(null)} disabled={!padOn || m[sel!] === undefined} aria-label="No digit">✕</button>
        </div>
        <Cap text={out ? out.line : sel ? `which digit is ${sel}?` : Object.keys(m).length ? '' : 'tap a letter'} out={out} />
      </div>
      <div className="deck">
        {locked ? <Done onDone={onDone} /> : (
          <><button className="act small" onClick={() => { sfx.stay(); setM({}); setOut(null); setSel(null); }} disabled={!Object.keys(m).length}><span className="ico" aria-hidden="true">↺</span>clear</button>
            <button className="act step" onClick={check} disabled={!full || out !== null}><span className="ico" aria-hidden="true">✓</span>{full ? 'send it' : `${SEND_LETTERS.filter((l) => m[l] === undefined).length} letters to go`}</button></>
        )}
      </div>
    </>
  );
}

// ---------- Josephus: the ring of soldiers ----------

export const RingFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 70 70"><g stroke={INK} strokeWidth="3">{Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <circle key={i} cx={35 + 25 * Math.sin(a)} cy={35 - 25 * Math.cos(a)} r="7.5" fill={i === 5 ? '#9be26b' : i % 2 ? '#fffdf4' : '#ffd9b8'} opacity={i === 5 || i % 3 === 0 ? 1 : 0.45} />; })}<path d="M35 35 L35 18" strokeLinecap="round" strokeWidth="4" /><circle cx="35" cy="35" r="4" fill="#e9573f" /></g></svg>
  </span>
);

export function JosephusScene({ puzzle: d, cracks, onResult, onAgain, onDone }: Props<JosephusDeal>) {
  const [seat, setSeat] = useState<number | null>(null);
  const [gone, setGone] = useState<number[] | null>(null);
  const [aim, setAim] = useState(0);
  const [out, setOut] = useState<Out>(null);
  const later = useLater();
  const order = josephusOrder(d), last = order[order.length - 1];
  const begin = () => {
    if (seat === null || gone) return;
    sfx.sign();
    setGone([]);
    let turn = 0;
    order.slice(0, -1).forEach((s, i) => {
      let to = ((s - 1) * 360) / d.n; while (to <= turn) to += 360; turn = to;
      const deg = to;
      later(() => { setAim(deg); setGone(order.slice(0, i + 1)); if (s === seat) sfx.lose(); else sfx.tap(); }, 500 + i * 460);
    });
    let home = ((last - 1) * 360) / d.n; while (home <= turn) home += 360;
    later(() => { const won = last === seat; setAim(home); onResult(won); if (won) sfx.win(); setOut({ won, cracked: won && cracks }); }, 500 + (order.length - 1) * 460 + 200);
  };
  const cap = out ? (out.cracked ? `seat ${last} walks free. cracked it!` : out.won ? `seat ${last} walks free` : `seat ${last} walks free. you were in ${seat}`) : gone ? '' : seat === null ? 'tap the seat you want' : `seat ${seat}?`;
  return (
    <>
      <div className="scene skin-cohort">
        <div className="cring" role="group" aria-label={`${d.n} seats in a ring`}>
          <div className="cmid" aria-hidden="true"><i className="cspear" style={{ transform: `rotate(${aim}deg)` }} /><b>every<br /><em>{d.k === 2 ? '2nd' : '3rd'}</em></b></div>
          {Array.from({ length: d.n }, (_, i) => {
            const n = i + 1, th = (2 * Math.PI * i) / d.n, out0 = gone?.includes(n);
            return <button key={n} className={`cman${seat === n ? ' mine' : ''}${out0 ? ' out' : ''}${out && n === last ? ' free' : ''}${n === 1 ? ' first' : ''}`} style={{ left: `${50 + 42 * Math.sin(th)}%`, top: `${50 - 42 * Math.cos(th)}%` }}
              onClick={() => { sfx.tap(); setSeat(n); }} disabled={gone !== null} aria-pressed={seat === n} aria-label={`Seat ${n}${n === 1 ? ', where the count starts' : ''}${out0 ? ', stepped out' : ''}`}><i aria-hidden="true" /><b>{n}</b></button>;
          })}
        </div>
        <Cap text={cap} out={out} />
      </div>
      <div className="deck">
        {out ? (out.cracked ? <Done onDone={onDone} /> : <button className="act big" onClick={() => { sfx.tap(); onAgain(); }}><span className="ico" aria-hidden="true">{out.won ? '→' : '↺'}</span>{out.won ? 'another ring' : 'again'}</button>) : (
          <button className="act big step" onClick={begin} disabled={seat === null || gone !== null}><span className="ico" aria-hidden="true">▶</span>{gone ? 'counting…' : seat === null ? 'choose a seat' : 'start the count'}</button>
        )}
      </div>
    </>
  );
}

// ---------- the Icosian game: Hamilton's board ----------

const TOWN_AT = Array.from({ length: ICOSIAN_TOWNS }, (_, t) => {
  const [r, deg] = t < 5 ? [44, 72 * t] : t < 15 ? [29, 36 * (t - 5)] : [14, 72 * (t - 15) + 36];
  const a = ((deg - 90) * Math.PI) / 180;
  return [50 + r * Math.cos(a), 52 + r * Math.sin(a)] as const;
});
export const IcosianFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 70 70"><g stroke={INK} strokeWidth="3" strokeLinejoin="round"><circle cx="35" cy="35" r="32" fill="#c98a4b" />{(() => { const p = (r: number, k: number, off = 0) => [35 + r * Math.sin(((72 * k + off) * Math.PI) / 180), 36 - r * Math.cos(((72 * k + off) * Math.PI) / 180)]; const o = [0, 1, 2, 3, 4].map((k) => p(24, k)), n = [0, 1, 2, 3, 4].map((k) => p(10, k, 36)); return <><path d={`M${o.map((q) => q.join(' ')).join(' L')} Z`} fill="none" stroke="#7a4a22" /><path d={`M${n.map((q) => q.join(' ')).join(' L')} Z`} fill="none" stroke="#ff5d73" />{o.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r="4.5" fill="#ffd23f" />)}{n.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r="3.6" fill="#fffdf4" />)}</>; })()}</g></svg>
  </span>
);

export function IcosianScene({ onResult, onAgain, onDone }: Props<unknown>) {
  const [path, setPath] = useState<readonly number[]>([]);
  const [done, setDone] = useState<End>(null);
  const can = done ? [] : icosianMoves(path), here = path[path.length - 1];
  const go = (t: number) => {
    const next = icosianGo(path, t);
    if (next === path) return sfx.stay();
    sfx.step(); setPath(next);
    if (icosianSolved(next)) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (icosianStuck(next)) { sfx.lose(); onResult(false); setDone('lost'); }
  };
  const back = () => { if (path.length) { sfx.tap(); setPath(path.slice(0, -1)); setDone(null); } };
  const used = (a: number, b: number) => path.some((p, i) => i > 0 && ((p === a && path[i - 1] === b) || (p === b && path[i - 1] === a)));
  const seen = new Set(path).size;
  const cap = done === 'cracked' ? 'every town, and home again. cracked it!' : done === 'lost' ? (seen === ICOSIAN_TOWNS ? 'every town seen, and no road home' : `${ICOSIAN_TOWNS - seen} ${ICOSIAN_TOWNS - seen === 1 ? 'town' : 'towns'} unseen, and no road onward`) : path.length === 0 ? 'tap the town you set out from' : '';
  return (
    <>
      <div className="scene skin-hamilton">
        <div className="hcount" role="status"><b>{seen}</b> of 20 towns</div>
        <div className={`hboard${done === 'cracked' ? ' glad' : ''}`} role="group" aria-label="Twenty towns and the roads between them">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            {ICOSIAN_ROADS.map(([a, b], i) => <line key={i} x1={TOWN_AT[a][0]} y1={TOWN_AT[a][1]} x2={TOWN_AT[b][0]} y2={TOWN_AT[b][1]} className="groove" />)}
            {ICOSIAN_ROADS.map(([a, b], i) => used(a, b) && <g key={i}><line x1={TOWN_AT[a][0]} y1={TOWN_AT[a][1]} x2={TOWN_AT[b][0]} y2={TOWN_AT[b][1]} className="cord under" /><line x1={TOWN_AT[a][0]} y1={TOWN_AT[a][1]} x2={TOWN_AT[b][0]} y2={TOWN_AT[b][1]} className="cord" /></g>)}
          </svg>
          {TOWN_AT.map(([x, y], t) => <button key={t} className={`htown${path.includes(t) ? ' seen' : ''}${t === here ? ' here' : ''}${t === path[0] ? ' home' : ''}${can.includes(t) && path.length ? ' can' : ''}`} style={{ left: `${x}%`, top: `${y}%` }} disabled={!can.includes(t)} onClick={() => go(t)}
            aria-label={`Town ${t + 1}${t === here ? ', where you are' : t === path[0] ? ', home' : path.includes(t) ? ', visited' : ''}${can.includes(t) && path.length ? ', a road leads here' : ''}`} />)}
        </div>
        <Cap text={cap} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={back} /> : <><UndoBtn onClick={back} disabled={!path.length} /><Again onAgain={onAgain} off={!path.length} /></>}
      </div>
    </>
  );
}

// ---------- peg solitaire: the triangle and the English board ----------

const TEE = ['#4db5f0', '#ff5d73', '#58b84f', '#ffd23f', '#9b6bd0'];
export const TriangleFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 70 64"><g stroke={INK} strokeWidth="3" strokeLinejoin="round"><path d="M35 4 L66 60 H4 Z" fill="#c98a4b" /><circle cx="35" cy="20" r="4.5" fill="#7a4a22" />{[[27, 34, 0], [43, 34, 1], [19, 48, 2], [35, 48, 3], [51, 48, 4]].map(([x, y, c]) => <circle key={c} cx={x} cy={y} r="5.5" fill={TEE[c]} />)}</g></svg>
  </span>
);
export const CrossFace = () => (
  <span className="fit" aria-hidden="true">
    <svg viewBox="0 0 70 70"><g stroke={INK} strokeWidth="3"><circle cx="35" cy="35" r="32" fill="#c98a4b" />{[[35, 13], [35, 57], [13, 35], [57, 35], [24, 24], [46, 24], [24, 46], [46, 46]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.5" fill={TEE[i % 5]} />)}<circle cx="35" cy="35" r="4.5" fill="#7a4a22" /></g></svg>
  </span>
);

export function PegScene({ puzzle: board, onResult, onAgain, onDone }: Props<PegBoard>) {
  const [hist, setHist] = useState<{ s: readonly boolean[]; over: number; to: number }[]>([{ s: board.start, over: -1, to: -1 }]);
  const [from, setFrom] = useState<number | null>(null);
  const [done, setDone] = useState<End>(null);
  const { s, over, to } = hist[hist.length - 1];
  const w = Math.max(...board.at.map((p) => p[0])), h = Math.max(...board.at.map((p) => p[1])), tri = w <= 5;
  const open = from === null ? [] : pegMoves(board, s).filter((j) => j[0] === from).map((j) => j[2]);
  const tap = (i: number) => {
    if (done) return;
    if (s[i]) { sfx.tap(); return setFrom(from === i ? null : i); }
    if (from === null) return;
    const jump = pegMoves(board, s).find((j) => j[0] === from && j[2] === i), next = pegJump(board, s, from, i);
    if (!jump || next === s) return sfx.stay();
    sfx.step(); setFrom(null); setHist([...hist, { s: next, over: jump[1], to: i }]);
    if (pegSolved(next)) { sfx.win(); onResult(true); setDone('cracked'); }
    else if (pegStuck(board, next)) { sfx.lose(); onResult(false); setDone('lost'); }
  };
  const back = () => { if (hist.length > 1) { sfx.tap(); setHist(hist.slice(0, -1)); setDone(null); setFrom(null); } };
  const left = pegCount(s);
  const cap = done === 'cracked' ? 'one peg left. cracked it!' : done === 'lost' ? `${left} pegs left, and no jump` : hist.length === 1 && from === null ? 'tap a peg' : '';
  return (
    <>
      <div className="scene skin-tee">
        <div className="tcount" role="status"><b>{left}</b> {left === 1 ? 'peg' : 'pegs'}</div>
        <div className={`tboard${tri ? ' tri' : ' round'}`} style={{ aspectRatio: `${w + 1} / ${h + 1}` }} role="group" aria-label="The board">
          {tri && <svg className="twood" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 -6 L110 104 H-10 Z" fill="#c98a4b" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" /><path d="M50 4 L100 97 H0 Z" fill="none" stroke="#b3763c" strokeWidth="1.6" strokeLinejoin="round" /></svg>}
          {board.at.map(([x, y], i) => (
            <button key={i === to || i === over ? `${i}-${hist.length}` : i} className={`thole${s[i] ? ' peg' : ''}${from === i ? ' sel' : ''}${open.includes(i) ? ' can' : ''}${i === to ? ' land' : ''}${i === over ? ' puff' : ''}`} disabled={done !== null}
              style={{ left: `${((x + 0.5) / (w + 1)) * 100}%`, top: `${((y + 0.5) / (h + 1)) * 100}%`, width: `${(tri ? 70 : 84) / (w + 1)}%`, '--tee': TEE[i % 5] } as CSSProperties} onClick={() => tap(i)}
              aria-label={`Hole ${i + 1}: ${s[i] ? 'a peg' : open.includes(i) ? 'empty, the peg can land here' : 'empty'}`} />
          ))}
        </div>
        <Cap text={cap} out={done} />
      </div>
      <div className="deck">
        {done ? <EndDeck done={done} onAgain={onAgain} onDone={onDone} onBack={back} /> : <><UndoBtn onClick={back} disabled={hist.length === 1} /><Again onAgain={onAgain} off={hist.length === 1} /></>}
      </div>
    </>
  );
}
