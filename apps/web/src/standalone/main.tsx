import { createRoot } from 'react-dom/client';
import { StandaloneRoot } from './StandaloneRoot';
// The semantic family tokens, and the faces through the virtual sheet under
// them (vite.offline.config.ts): the company's own NDG Sans, NDG Mono and NDG
// Pixel inlined from the website's sheet, with the free pixel fallback behind
// the marquee. None of the licensed kit is in this file.
import '../styles/type-tokens.css';
import 'virtual:ndg-offline-fonts.css';

createRoot(document.getElementById('root')!).render(<StandaloneRoot />);
