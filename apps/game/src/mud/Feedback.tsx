import { useState } from 'react';
import { sfx } from './sound.js';
import { sendFeedback, type Feel } from './telemetry.js';

/**
 * The tester's way to talk back: one tap on how it felt, a few words if they like.
 * Opened from a puzzle it is about that puzzle; from anywhere else, about the game.
 */

const ABOUT_PUZZLE: readonly Feel[] = ['too easy', 'just right', 'too hard', 'confusing', 'broken'];
const ABOUT_GAME: readonly Feel[] = ['love it', 'confusing', 'broken', 'idea'];

interface Props { puzzle?: { id: string; name: string }; onClose(): void }

export default function Feedback({ puzzle, onClose }: Props) {
  const [feel, setFeel] = useState<Feel | null>(null);
  const [text, setText] = useState('');
  const [state, setState] = useState<'write' | 'sending' | 'sent' | 'failed'>('write');
  const chips = puzzle ? ABOUT_PUZZLE : ABOUT_GAME;
  const empty = !feel && text.trim().length === 0;

  const send = async () => {
    if (empty || state === 'sending') return;
    setState('sending');
    const ok = await sendFeedback({ puzzle: puzzle?.id, feel: feel ?? undefined, text: text.trim() });
    if (ok) sfx.win(); else sfx.lose();
    setState(ok ? 'sent' : 'failed');
  };

  return (
    <div className="pose fb" role="dialog" aria-modal="true" aria-label="Send feedback">
      <div className="sheet">
        {state === 'sent' ? (
          <>
            <p className="fbhead">Thank you. That goes straight to the maker.</p>
            <button className="act big" onClick={() => { sfx.tap(); onClose(); }} autoFocus>ok</button>
          </>
        ) : (
          <>
            <p className="fbhead">{puzzle ? <>How was <b>{puzzle.name}</b>?</> : 'How is Ology so far?'}</p>
            <div className="fbchips" role="group" aria-label="Pick one">
              {chips.map((c) => (
                <button key={c} className={feel === c ? 'on' : ''} aria-pressed={feel === c} onClick={() => { sfx.tap(); setFeel(feel === c ? null : c); }}>{c}</button>
              ))}
            </div>
            <textarea
              className="fbtext" value={text} maxLength={2000} rows={4} aria-label="Anything else"
              placeholder={puzzle ? 'what happened, what you expected…' : 'anything: bugs, ideas, what annoyed you…'}
              onChange={(e) => { setText(e.target.value); if (state === 'failed') setState('write'); }}
            />
            {state === 'failed' && <p className="fbwarn" role="alert">That did not send. Check your connection and try again.</p>}
            <div className="fbrow">
              <button className="act small" onClick={() => { sfx.tap(); onClose(); }}>close</button>
              <button className="act hold" onClick={send} disabled={empty || state === 'sending'}>{state === 'sending' ? 'sending…' : 'send'}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** The speech-bubble glyph on every feedback button. */
export const Bubble = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <path d="M4 5 H20 V16 H12 L7 20 V16 H4 Z" fill="#fff" stroke="#2f2a24" strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M8 9 H16 M8 12.5 H13" stroke="#2f2a24" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);
