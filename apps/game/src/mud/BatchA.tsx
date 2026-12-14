import { useEffect, useRef, type ReactNode } from 'react';

/**
 * What the batch scenes share: the caption, the timers and the placeholder card face. The
 * twelve lean scenes that started here have all moved to their own files in the hardening
 * pass (Warmups.tsx, Tricky.tsx, Parlour.tsx).
 */

export interface Props<T> { puzzle: T; cracks: boolean; onResult(won: boolean): void; onAgain(): void; onDone(): void }
export type Out = { won: boolean; cracked: boolean } | null;
const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ms = (n: number) => (reduced ? Math.min(n, 80) : n);

export function Cap({ text, out }: { text: string; out?: { won: boolean } | null | 'lost' | 'cracked' }) {
  const tone = !out ? '' : out === 'cracked' || (typeof out === 'object' && out.won) ? ' good' : ' warn';
  return <div className={`cap wrap${text ? ' on' : ''}${tone}`} role="status" aria-live="polite">{text}</div>;
}
export function useLater() {
  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => pending.current.forEach(clearTimeout), []);
  return (fn: () => void, t: number) => { pending.current.push(setTimeout(fn, ms(t))); };
}

/** A big letter, number or emoji as a card face, until each of these gets its own drawing. */
export const Glyph = ({ children }: { children: ReactNode }) => <span className="fit glyph" aria-hidden="true">{children}</span>;
