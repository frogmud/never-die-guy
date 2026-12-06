import { createRoot } from 'react-dom/client';
import { Root } from './Root';
import { movedBeforeArchive } from './data/before-archive';
// The app's faces (NDG Sans, NDG Mono, NDG Pixel: the company's own, generated
// by scripts/fonts/ndg-suite/app.py) and the semantic family and role tokens.
import './styles/ndg-faces.css';
import './styles/type-tokens.css';
import { whenIdle } from './utils/late';

const archive = movedBeforeArchive(window.location);
if (archive) {
  window.location.replace(archive);
} else {
  createRoot(document.getElementById('root')!).render(<Root />);

  // The service worker, so an installed copy opens with no connection (src/install/). A built site only, and
  // after the first paint: the registration is not part of the first download.
  if (import.meta.env.PROD) whenIdle(() => { void import('./install/register').then((m) => m.registerWorker()); });
}
