import { useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Drawer } from '@mui/material';
import SaveSharpIcon from '@mui/icons-material/SaveSharp';
import FormatSizeSharpIcon from '@mui/icons-material/FormatSizeSharp';
import MoreHorizSharpIcon from '@mui/icons-material/MoreHorizSharp';
import IosShareSharpIcon from '@mui/icons-material/IosShareSharp';
import MenuBookSharpIcon from '@mui/icons-material/MenuBookSharp';
import AutoStoriesSharpIcon from '@mui/icons-material/AutoStoriesSharp';
import SettingsSharpIcon from '@mui/icons-material/SettingsSharp';
import CheckSharpIcon from '@mui/icons-material/CheckSharp';
import { Button } from '@neverdieguy/ui';
import { useSettings } from '../../../contexts/SettingsContext';
import { TEXT_SIZES, TEXT_SIZE_LABELS } from '../../../utils/text-size';
import { SAVED_PATH } from '../../../data/saved-path';

/** Where an article's Contents button goes while the dock is up (PhoneContents in ComicWiki). */
export const DOCK_CONTENTS_ID = 'article-dock-contents';

/**
 * An article's own bar, for the installed layout on a phone (creator,
 * November 22, 2026: a dock with an action sheet, as the Wikipedia app has).
 * While an article is read the four tabs give way to what a reader does with
 * an article: Save, Contents, Text size, and More, whose sheet shares the
 * page and reaches the tabs' places. Back, in the top bar, leaves the article.
 * The bar leaves and returns with the rest of the chrome (useChromeAway).
 *
 * It says it is up with `data-dock` on the root, which is what puts the tabs
 * away, so a page with no dock always has its tabs.
 */
export function ArticleDock({ name, saved, onSave }: { name: string; saved: boolean; onSave: () => void }) {
  const [sheet, setSheet] = useState<'text' | 'more' | null>(null);
  const [shared, setShared] = useState(false);
  const { textSize, setTextSize } = useSettings();
  useLayoutEffect(() => {
    document.documentElement.dataset.dock = 'article';
    return () => { delete document.documentElement.dataset.dock; };
  }, []);
  useEffect(() => { if (!sheet) setShared(false); }, [sheet]);
  const close = () => setSheet(null);
  /** The system's share sheet where there is one, else the address on the clipboard. */
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) { await navigator.share({ title: name, url }); close(); return; }
      await navigator.clipboard.writeText(url);
      setShared(true);
    } catch { /* dismissed, or no clipboard: nothing to say */ }
  };
  return createPortal(
    <>
      <nav className="article-dock" aria-label="Article">
        <button type="button" className="article-dock__button" onClick={onSave} aria-pressed={saved}><SaveSharpIcon aria-hidden="true" /><span>{saved ? 'Saved' : 'Save'}</span></button>
        <span id={DOCK_CONTENTS_ID} className="article-dock__slot" />
        <button type="button" className="article-dock__button" onClick={() => setSheet('text')} aria-haspopup="dialog" aria-expanded={sheet === 'text'}><FormatSizeSharpIcon aria-hidden="true" /><span>Text size</span></button>
        <button type="button" className="article-dock__button" onClick={() => setSheet('more')} aria-haspopup="dialog" aria-expanded={sheet === 'more'}><MoreHorizSharpIcon aria-hidden="true" /><span>More</span></button>
      </nav>
      <Drawer anchor="bottom" open={!!sheet} onClose={close} slotProps={{ paper: { className: 'cite-sheet contents-sheet dock-sheet', role: 'dialog', 'aria-label': sheet === 'text' ? 'Text size' : 'More' } as object }}>
        <div className="contents-sheet__head">
          <p className="cite-sheet__title">{sheet === 'text' ? 'Text size' : name}</p>
          <Button variant="outlined" onClick={close}>Close</Button>
        </div>
        {sheet === 'text' ? (
          <div className="dock-sheet__rows" role="group" aria-label="Text size">
            {TEXT_SIZES.map((size) => (
              <button key={size} type="button" aria-pressed={textSize === size} onClick={() => setTextSize(size)}>
                {textSize === size ? <CheckSharpIcon aria-hidden="true" /> : <span className="dock-sheet__gap" />}{TEXT_SIZE_LABELS[size]}
              </button>
            ))}
          </div>
        ) : (
          <div className="dock-sheet__rows">
            <button type="button" onClick={share}>{shared ? <CheckSharpIcon aria-hidden="true" /> : <IosShareSharpIcon aria-hidden="true" />}<span aria-live="polite">{shared ? 'Link copied' : 'Share'}</span></button>
            <Link to="/read" onClick={close}><MenuBookSharpIcon aria-hidden="true" />Comic</Link>
            <Link to="/wiki" onClick={close}><AutoStoriesSharpIcon aria-hidden="true" />Diepedia</Link>
            <Link to={SAVED_PATH} onClick={close}><SaveSharpIcon aria-hidden="true" />Saved</Link>
            <Link to="/settings" onClick={close}><SettingsSharpIcon aria-hidden="true" />Settings</Link>
          </div>
        )}
      </Drawer>
    </>,
    document.body,
  );
}
