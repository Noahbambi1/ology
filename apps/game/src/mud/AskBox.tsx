import { useState, type FormEvent } from 'react';
import type { Asked, AskChoice, AskClaim, Reply, Side, Who } from '@ology/core';

/** What the cave and its sandbox share: the box you type a question into, and the words around it. */

export const SIDE_NAMES = ['left', 'right'] as const;

/** What the dragon on side `to` does, as a shout. */
export function replyText(reply: Reply, to: Side): string {
  switch (reply) {
    case 'yes': return 'YES';
    case 'no': return 'NO';
    case 'door-left': return 'THE LEFT DOOR';
    case 'door-right': return 'THE RIGHT DOOR';
    case 'dragon-left': return to === 0 ? 'ME' : 'THAT ONE';
    case 'dragon-right': return to === 1 ? 'ME' : 'THAT ONE';
  }
}

const SUBJECT: Record<Who, string> = { you: 'you', other: 'the other dragon', left: 'the left dragon', right: 'the right dragon' };
const be = (who: Who) => (who === 'you' ? 'are' : 'is');

function claimWords(x: AskClaim): string {
  switch (x.t) {
    case 'const': return x.v ? 'something plainly true' : 'something plainly false';
    case 'safe': return `the ${SIDE_NAMES[x.door]} door leads to the gold`;
    case 'liar': return `${SUBJECT[x.who]} ${be(x.who)} the liar`;
    case 'not':
      if (x.x.t === 'safe') return `the ${SIDE_NAMES[x.x.door]} door does not lead to the gold`;
      if (x.x.t === 'liar') return `${SUBJECT[x.x.who]} ${x.x.who === 'you' ? 'tell' : 'tells'} the truth`;
      if (x.x.t === 'says') return `${SUBJECT[x.x.who]} would say no to “${claimWords(x.x.x)}”`;
      return `it is not so that ${claimWords(x.x)}`;
    case 'and': return `${claimWords(x.a)}, and ${claimWords(x.b)}`;
    case 'or': return `${claimWords(x.a)}, or ${claimWords(x.b)}`;
    case 'same': return `“${claimWords(x.a)}” and “${claimWords(x.b)}” are both true or both false`;
    case 'says': return `${SUBJECT[x.who]} would say yes to “${claimWords(x.x)}”`;
  }
}

function choiceWords(x: AskChoice): string {
  switch (x.t) {
    case 'door': return x.safe ? 'which door leads to the gold' : 'which door leads to the drop';
    case 'dragon': return x.liar ? 'which dragon is the liar' : 'which dragon tells the truth';
    case 'says': return `what ${SUBJECT[x.who]} would answer to “${choiceWords(x.x)}”`;
  }
}

/** The question as the cave understood it. The player's own idea, said back plainly. */
export const heardAs = (q: Asked) => (q.kind === 'claim' ? claimWords(q.x) : choiceWords(q.x));

interface Props {
  to: Side;
  busy: boolean;
  onAsk(text: string): void;
}

export default function AskBox({ to, busy, onAsk }: Props) {
  const [text, setText] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (t.length < 2 || busy) return;
    onAsk(t);
  };
  return (
    <form className="askbox" onSubmit={submit}>
      <input
        value={text} onChange={(e) => setText(e.target.value)} maxLength={200} disabled={busy}
        placeholder={`ask the ${SIDE_NAMES[to]} dragon…`} aria-label={`Your question for the ${SIDE_NAMES[to]} dragon`}
        enterKeyHint="send" autoComplete="off" autoCorrect="on" autoCapitalize="sentences" spellCheck
      />
      <button className="act small" type="submit" disabled={busy || text.trim().length < 2}>
        <span className="ico" aria-hidden="true">?</span>{busy ? '…' : 'ask'}
      </button>
    </form>
  );
}
