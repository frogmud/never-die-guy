import { useLayoutEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { UsingBonesContent } from './UsingBonesContent';
import './UsingBones.css';

export function UsingBones() {
  const article = useRef<HTMLElement>(null);
  const [headings, setHeadings] = useState<HTMLElement[]>([]);

  useLayoutEffect(() => {
    // The contents follows the actual headings, including new entries added to the guide.
    setHeadings(Array.from(article.current?.querySelectorAll<HTMLElement>('h1[id], h2[id], h3[id]') ?? []));
    const initial = document.getElementById(window.location.hash.slice(1));
    if (initial && article.current?.contains(initial)) {
      initial.focus({ preventScroll: true });
      initial.scrollIntoView({ block: 'start' });
    }
  }, []);

  function jumpTo(id: string) {
    const heading = document.getElementById(id);
    if (!heading) return;
    window.location.hash = id;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  }

  return (
    <Box className="bones-guide" sx={{
      '--guide-ground': tokens.colors.background.default,
      '--guide-panel': tokens.colors.background.paper,
      '--guide-border': tokens.colors.border,
      '--guide-secondary': tokens.colors.text.secondary,
      '--guide-link': tokens.colors.info,
    }}>
      <nav className="bones-guide-tools" aria-label="Guide contents">
        <select aria-label="Contents" value="" onChange={(event) => jumpTo(event.target.value)}>
          <option value="" disabled>Contents</option>
          {headings.map((heading) => <option key={heading.id} value={heading.id}>{heading.textContent}</option>)}
        </select>
      </nav>
      <article ref={article} aria-labelledby="bones-guide-using-bones">
        <UsingBonesContent />
      </article>
    </Box>
  );
}
