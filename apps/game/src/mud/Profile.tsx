import { useState, type ComponentType } from 'react';
import { Dragon, Fox, Goat, Hare, Snail, Tortoise } from './art.js';
import { showCode } from './cloud.js';
import { achievements, dayStreak, isNative, platformName, type Save } from './player.js';

/** The player's own page: who they are, what they have cracked, and their settings. */

export const AVATARS: readonly ComponentType[] = [
  Fox, Snail, Goat, () => <Dragon side={0} told={null} />, Hare, Tortoise,
];

interface Props {
  save: Save;
  cracked: readonly string[];
  total: number;
  stages: readonly { n: number; ids: readonly string[] }[];
  muted: boolean;
  onSave(next: Save): void;
  onSound(): void;
  onReset(): void;
  onFeedback(): void;
  /** This save's code on the backup, once it has one (null while offline or with sharing off). */
  code: string | null;
  /** Bring in the save behind a typed code. Resolves to whether one was found. */
  onCode(typed: string): Promise<boolean>;
}

export default function Profile({ save, cracked, total, stages, muted, onSave, onSound, onReset, onFeedback, code, onCode }: Props) {
  const [sure, setSure] = useState(false);
  const [typed, setTyped] = useState('');
  const [said, setSaid] = useState<'' | 'busy' | 'in' | 'none'>('');
  const redeem = async () => {
    if (said === 'busy' || typed.replace(/[^A-Za-z0-9]/g, '').length !== 8) return;
    setSaid('busy');
    const ok = await onCode(typed);
    setSaid(ok ? 'in' : 'none');
    if (ok) setTyped('');
  };
  const { player, stats } = save;
  const list = achievements(save, cracked, stages);
  const attempts = Object.values(stats.attempts).reduce((a, b) => a + b, 0);
  const Me = AVATARS[player.avatar % AVATARS.length];
  const set = (p: Partial<Save['player']>) => onSave({ ...save, player: { ...player, ...p } });

  return (
    <>
      <section className="me">
        <button className="face" onClick={() => set({ avatar: (player.avatar + 1) % AVATARS.length })} aria-label="Change your picture">
          <Me />
        </button>
        <input
          className="nameIn" value={player.name} maxLength={20} aria-label="Your name" enterKeyHint="done" autoCapitalize="words"
          onChange={(e) => set({ name: e.target.value })}
          onBlur={(e) => { if (!e.target.value.trim()) set({ name: 'Player' }); }}
        />
        <p className="guest">Playing as a guest. {player.share ? 'Your progress is saved on this device and backed up.' : `Your progress is saved on this ${isNative() ? 'phone' : 'device'} only.`}</p>
      </section>

      <section className="keep" aria-label="Your save">
        <h2>your save</h2>
        {code ? (
          <>
            <p>Your save code. Type it on another device to carry your progress over.</p>
            <output className="code" aria-label={`Your save code: ${showCode(code).split('').join(' ')}`}>{showCode(code)}</output>
          </>
        ) : (
          <p>{player.share ? 'No backup yet. It is made when you are online.' : 'The backup is off while sharing is off (see settings).'}</p>
        )}
        {player.share && (
          <form className="codeIn" onSubmit={(e) => { e.preventDefault(); void redeem(); }}>
            <input value={typed} onChange={(e) => { setTyped(e.target.value.toUpperCase().slice(0, 9)); setSaid(''); }} placeholder="code from another device" aria-label="A save code from another device" autoCapitalize="characters" autoComplete="off" spellCheck={false} enterKeyHint="go" />
            <button type="submit" disabled={said === 'busy' || typed.replace(/[^A-Za-z0-9]/g, '').length !== 8}>{said === 'busy' ? '…' : 'bring in'}</button>
          </form>
        )}
        {said === 'in' && <p className="fine" role="status">Done. That progress is on this device now.</p>}
        {said === 'none' && <p className="fine" role="status">No save has that code. Check it and try again.</p>}
      </section>

      <section className="testnote" aria-label="About this test build">
        <h2>this is a test build</h2>
        <p>Thank you for trying it. Tell the maker what was fun, what was confusing and what broke.</p>
        <button className="act hold" onClick={onFeedback}>send feedback</button>
      </section>

      <section className="tally" aria-label="Your numbers">
        <div><b>{cracked.length}<small>/{total}</small></b><span>cracked</span></div>
        <div><b>{attempts}</b><span>attempts</span></div>
        <div><b>{dayStreak(stats.days)}</b><span>day streak</span></div>
      </section>

      <section className="badges" aria-label="Achievements">
        <h2>achievements · {list.filter((a) => a.got).length} of {list.length}</h2>
        <ul>
          {list.map((a) => (
            <li key={a.id} className={a.got ? 'got' : ''}>
              <i aria-hidden="true">{a.got ? '★' : '☆'}</i>
              <span><b>{a.name}</b>{a.how}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="prefs" aria-label="Settings">
        <h2>settings</h2>
        <button className="row" onClick={onSound} aria-pressed={!muted}><span>Sound</span><b>{muted ? 'off' : 'on'}</b></button>
        <button className="row" onClick={() => set({ haptics: !player.haptics })} aria-pressed={player.haptics}><span>Vibration</span><b>{player.haptics ? 'on' : 'off'}</b></button>
        <button className="row" onClick={() => set({ share: !player.share })} aria-pressed={player.share}><span>Share anonymous play stats<small>which puzzles you open, win, lose and leave, and the backup of your progress. No name, nothing you type.</small></span><b>{player.share ? 'on' : 'off'}</b></button>
        {sure ? (
          <div className="row danger">
            <span>Erase everything you have cracked?</span>
            <button onClick={() => { setSure(false); onReset(); }}>erase</button>
            <button onClick={() => setSure(false)}>keep</button>
          </div>
        ) : (
          <button className="row" onClick={() => setSure(true)}><span>Start over</span><b>…</b></button>
        )}
        <p className="ver">Ology {__APP_VERSION__} · {platformName()}</p>
      </section>
    </>
  );
}
