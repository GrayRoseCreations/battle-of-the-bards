import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { CARDS } from './data/cards';
import { applySettings, loadSettings } from './settings';
import './styles.css';

applySettings(loadSettings());

// Load the card art early, so cards don't appear blank.
for (const { id } of CARDS) for (const pose of [1, 2]) new Image().src = `./cards/${id}-${pose}.png`;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
