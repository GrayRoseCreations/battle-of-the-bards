import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { CARDS } from './data/cards';
import { play } from './audio/sounds';
import { applySettings, loadSettings } from './settings';
import './styles.css';

applySettings(loadSettings());

// Every button and link clicks.
document.addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('button, a, [role="button"]')) play('tap');
});

// Load the card art early, so cards don't appear blank.
for (const { id } of CARDS) for (const pose of [1, 2]) new Image().src = `./cards/${id}-${pose}.png`;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
