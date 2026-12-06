import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// The company's own faces, shared with the game and BONES: the UI sans and the mono. No pixel face here on purpose.
import './styles/ndg-faces.css';
import './styles/type-tokens.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
