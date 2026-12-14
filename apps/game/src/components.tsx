/**
 * Shared presentation pieces.
 *
 * Figures are silhouettes carrying exactly one meaningful feature: the mark, the hat,
 * the badge. Everything else about them is identical, so the eye goes straight to the
 * thing that matters. See ADR-0004.
 */

import type { ReactNode } from 'react';

export type MarkState = 'marked' | 'clear' | 'unknown';

export function Figure({
  state,
  name,
  isMe = false,
  bubble = null,
  quiet = false,
  motion = null,
}: {
  state: MarkState;
  name: string;
  isMe?: boolean;
  bubble?: string | null;
  quiet?: boolean;
  motion?: 'shrug' | 'speak' | null;
}) {
  const cap =
    state === 'marked' ? (
      <>
        <path d="M8 20 Q26 2 44 20 L44 24 L8 24 Z" fill="#d58f2e" />
        <circle cx="18" cy="16" r="2" fill="#8a5a16" />
        <circle cx="29" cy="11" r="2.4" fill="#8a5a16" />
        <circle cx="37" cy="18" r="1.8" fill="#8a5a16" />
      </>
    ) : state === 'clear' ? (
      <path d="M8 20 Q26 2 44 20 L44 24 L8 24 Z" fill="#5fc0ac" />
    ) : (
      <>
        <path
          d="M8 20 Q26 2 44 20 L44 24 L8 24 Z"
          fill="none"
          stroke="#6b7695"
          strokeWidth="1.4"
          strokeDasharray="4 3"
        />
        <text
          x="26" y="20" textAnchor="middle"
          fontFamily="IBM Plex Mono, monospace" fontSize="14" fill="#e5bf64"
        >
          ?
        </text>
      </>
    );

  return (
    <div className={`fig${isMe ? ' me' : ''}${motion ? ` ${motion}` : ''}`}>
      <div className={`bubble${bubble ? ' show' : ''}${quiet ? ' quiet' : ''}`} aria-live="polite">
        {bubble ?? ''}
      </div>
      <svg width="50" height="52" viewBox="0 0 52 54" role="img" aria-label={`${name}: ${state}`}>
        {cap}
        <rect x="7" y="23" width="38" height="3" rx="1.5" fill={state === 'unknown' ? '#3d4a70' : '#00000040'} />
        <circle cx="26" cy="35" r="10" fill="#2c3758" />
        <circle cx="22" cy="34" r="1.5" fill="#98a2bd" />
        <circle cx="30" cy="34" r="1.5" fill="#98a2bd" />
        <path d="M22 39 Q26 41.5 30 39" stroke="#98a2bd" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <path d="M16 54 Q16 45 26 45 Q36 45 36 54 Z" fill="#1c263f" />
      </svg>
      <div className="nm">{name}</div>
    </div>
  );
}

/** Two-tone hat for the parity line. `null` means the player cannot see it. */
export function HatFigure({ colourA, name, isMe }: { colourA: boolean | null; name: string; isMe: boolean }) {
  const fill = colourA === null ? 'none' : colourA ? '#1a1f33' : '#e9e6dd';
  const stroke = colourA === null ? '#6b7695' : colourA ? '#3d4a70' : '#e9e6dd';
  return (
    <svg width="50" height="52" viewBox="0 0 52 54" role="img" aria-label={name}>
      <path
        d="M8 20 Q26 2 44 20 L44 24 L8 24 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.4"
        strokeDasharray={colourA === null ? '4 3' : undefined}
      />
      {colourA === null && (
        <text x="26" y="20" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="14" fill="#e5bf64">
          ?
        </text>
      )}
      <rect x="7" y="23" width="38" height="3" rx="1.5" fill="#00000040" />
      <circle cx="26" cy="35" r="10" fill={isMe ? '#36406b' : '#2c3758'} />
      <circle cx="22" cy="34" r="1.5" fill="#98a2bd" />
      <circle cx="30" cy="34" r="1.5" fill="#98a2bd" />
      <path d="M22 39 Q26 41.5 30 39" stroke="#98a2bd" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <path d="M16 54 Q16 45 26 45 Q36 45 36 54 Z" fill="#1c263f" />
    </svg>
  );
}

/**
 * A character token. Used inside pictographic claims instead of writing their name.
 * `initial` comes from the skin data rather than being derived from the name, since
 * names in a set often share a first letter.
 */
export function Avatar({
  index,
  label,
  initial,
  self = false,
}: {
  index: number;
  label: string;
  initial?: string;
  self?: boolean;
}) {
  return (
    <span className={`avatar a${index % 4}${self ? ' self' : ''}`} title={label} aria-label={label}>
      {self ? '•' : (initial ?? label.slice(0, 1).toUpperCase())}
    </span>
  );
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="acts">{children}</div>;
}

export function Feed({ lines }: { lines: readonly string[] }) {
  return (
    <div className="feed">
      {lines.map((line, i) => (
        <div key={i} dangerouslySetInnerHTML={{ __html: line }} />
      ))}
    </div>
  );
}
