import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/patrick-hand/400.css';
import App from './App.js';
import { startUpdates } from './update.js';

const host = document.getElementById('root');
if (!host) throw new Error('No #root element');

createRoot(host).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Never reload under a player who is in the middle of a puzzle.
startUpdates(() => document.body.dataset.at !== 'play');
