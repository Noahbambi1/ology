import { lazy, Suspense, useEffect, useState } from 'react';
import MudGame from './mud/MudGame.js';

/**
 * The game is whatever has been rebuilt to the standard of ADR-0006 — today, the muddy
 * children. The earlier plain client, which is correct but does not teach, stays
 * reachable at `#workshop` as the logic reference until each core is rebuilt.
 */
const Workshop = lazy(() => import('./WorkshopRoot.js'));

export default function App() {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  if (hash === '#workshop') {
    return <Suspense fallback={null}><Workshop /></Suspense>;
  }
  return <MudGame />;
}
