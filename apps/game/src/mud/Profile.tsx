import { useEffect, useState, type ComponentType } from 'react';
import { Dragon, Fox, Goat, Hare, Snail, Tortoise } from './art.js';
import { emailReady, loginStart, showCode } from './cloud.js';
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
  /** The address this device is signed in with (kept on the device only), or null. */
  email: string | null;
  onSignIn(email: string, code: string): Promise<'in' | 'wrong' | 'fail'>;
  onSignOut(): void;
  /** Delete the backup and the address from the server. */
  onForget(): Promise<boolean>;
}

export default function Profile({ save, cracked, total, stages, muted, onSave, onSound, onReset, onFeedback, code, onCode, email, onSignIn, onSignOut, onForget }: Props) {
  // Email sign-in: type an address, get a six-digit code by email, type the code.
  const [canMail, setCanMail] = useState(false);
  useEffect(() => { let on = true; void emailReady().then((ok) => { if (on) setCanMail(ok); }); return () => { on = false; }; }, []);
  const [addr, setAddr] = useState('');
  const [pin, setPin] = useState('');
  const [step, setStep] = useState<'ask' | 'sending' | 'code' | 'checking'>('ask');
  const [mailSaid, setMailSaid] = useState('');
  const [gone, setGone] = useState<'' | 'sure' | 'busy' | 'done' | 'fail'>('');
  const okAddr = /^\S+@\S+\.\S+$/.test(addr.trim());
  const sendCode = async () => {
    if (!okAddr || step === 'sending') return;
    setStep('sending'); setMailSaid('');
    const ok = await loginStart(addr.trim());
    setStep(ok ? 'code' : 'ask');
    setMailSaid(ok ? 'Sent. Look for a six-digit code in your email.' : 'That did not go through. Check the address and try again in a minute.');
  };
  const checkCode = async () => {
    if (pin.length !== 6 || step === 'checking') return;
    setStep('checking');
    const r = await onSignIn(addr.trim().toLowerCase(), pin);
    if (r === 'in') { setStep('ask'); setAddr(''); setPin(''); setMailSaid(''); return; }
    setStep('code'); setPin('');
    setMailSaid(r === 'wrong' ? 'That code is not right, or it has run out. Try again or send a new one.' : 'Could not reach the server. Try again.');
  };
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

        {player.share && email && (
          <div className="signed">
            <p>Signed in as <b>{email}</b>. Sign in with the same address on any device to pick up where you left off.</p>
            <button className="quiet" onClick={onSignOut}>sign out on this device</button>
          </div>
        )}
        {player.share && !email && canMail && (
          <div className="signin">
            <p>Or sign in with your email to keep one save on every device. No password: we email you a code.</p>
            {step === 'ask' || step === 'sending' ? (
              <form className="codeIn" onSubmit={(e) => { e.preventDefault(); void sendCode(); }}>
                <input type="email" value={addr} onChange={(e) => { setAddr(e.target.value.slice(0, 254)); setMailSaid(''); }} placeholder="you@example.com" aria-label="Your email address" autoComplete="email" autoCapitalize="none" spellCheck={false} enterKeyHint="send" />
                <button type="submit" disabled={!okAddr || step === 'sending'}>{step === 'sending' ? '…' : 'send code'}</button>
              </form>
            ) : (
              <form className="codeIn" onSubmit={(e) => { e.preventDefault(); void checkCode(); }}>
                <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="six-digit code" aria-label="The six-digit code from your email" inputMode="numeric" autoComplete="one-time-code" enterKeyHint="go" autoFocus />
                <button type="submit" disabled={pin.length !== 6 || step === 'checking'}>{step === 'checking' ? '…' : 'sign in'}</button>
              </form>
            )}
            {step === 'code' && <button className="quiet" onClick={() => { setStep('ask'); setPin(''); setMailSaid(''); }}>use a different address</button>}
            {mailSaid && <p className="fine" role="status">{mailSaid}</p>}
            <p className="fine">Your address is used to send the code and is not stored: the server keeps only a scrambled fingerprint of it.</p>
          </div>
        )}
        {player.share && (code || email) && (
          gone === 'sure' || gone === 'busy' ? (
            <div className="row danger">
              <span>Delete your backup{email ? ' and email' : ''} from the server? What is on this device stays.</span>
              <button disabled={gone === 'busy'} onClick={async () => { setGone('busy'); setGone((await onForget()) ? 'done' : 'fail'); }}>delete</button>
              <button onClick={() => setGone('')}>keep</button>
            </div>
          ) : <button className="quiet" onClick={() => setGone('sure')}>delete my backup from the server</button>
        )}
        {gone === 'done' && <p className="fine" role="status">Deleted. A new backup is made the next time you play, unless you turn sharing off in settings.</p>}
        {gone === 'fail' && <p className="fine" role="status">Could not reach the server. Try again.</p>}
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
