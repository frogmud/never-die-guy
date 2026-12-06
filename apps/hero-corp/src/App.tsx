/**
 * HERO CORP - the company's own website, on its own hostname.
 *
 * This app exists separately from apps/web on purpose. HERO CORP is inside the
 * fiction and never acknowledges the comic, the reader, the issue guides, the
 * creator, or the print shop. Keeping it on its own origin means there is no
 * shared shell, no shared navigation, and no way for a cross-link to appear by
 * accident.
 *
 * The screens in ./site are the same ones reviewed locally at /hero-corp. They
 * were written against a HERO_CORP_BASE constant, so moving here changed that
 * constant to '' and nothing else.
 */

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HeroCorpHome } from './site/HeroCorpHome';
import { HeroCorpPage } from './site/HeroCorpPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HeroCorpHome />} />
        <Route path="/*" element={<HeroCorpPage />} />
      </Routes>
    </BrowserRouter>
  );
}
