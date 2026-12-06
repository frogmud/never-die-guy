/**
 * The frame every reference page shares: an eyebrow, the title, a lead, a
 * row of meta chips, then the sections, each with an id the right-hand
 * "On this page" list points at. The list follows the scroll.
 */

import { useEffect, useState, type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { BaseCard } from '@neverdieguy/ui';
import { Body, Eyebrow, SectionHeading } from './type';

export interface DocSection {
  id: string;
  title: string;
  content: ReactNode;
}

interface DocPageProps {
  eyebrow?: string;
  title: string;
  lead: string;
  /** Chips or short facts under the lead. */
  meta?: ReactNode;
  sections: DocSection[];
}

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-72px 0px -60% 0px', threshold: 0 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  return active;
}

export function DocPage({ eyebrow, title, lead, meta, sections }: DocPageProps) {
  const active = useActiveSection(sections.map((s) => s.id));
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 200px' }, columnGap: 6, alignItems: 'start' }}>
      <Box sx={{ minWidth: 0 }}>
        <Box component="header" sx={{ mb: 6 }}>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <Typography variant="h1" component="h1" sx={{ mb: 2 }}>{title}</Typography>
          <Body size="large" sx={{ maxWidth: '65ch' }}>{lead}</Body>
          {meta && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 3 }}>{meta}</Box>}
        </Box>
        {sections.map((s) => (
          <Box key={s.id} component="section" id={s.id} aria-labelledby={`${s.id}-title`} sx={{ mb: 8, scrollMarginTop: 80 }}>
            <SectionHeading id={`${s.id}-title`}>{s.title}</SectionHeading>
            {s.content}
          </Box>
        ))}
      </Box>
      <Box component="aside" aria-label="On this page" sx={{ display: { xs: 'none', lg: 'block' }, position: 'sticky', top: 80 }}>
        <Eyebrow>On this page</Eyebrow>
        <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          {sections.map((s) => (
            <Box component="li" key={s.id}>
              <Box
                component="a"
                href={`#${s.id}`}
                sx={{
                  fontSize: '0.875rem',
                  lineHeight: 1.4,
                  textDecoration: 'none',
                  fontWeight: active === s.id ? 600 : 400,
                  color: active === s.id ? tokens.colors.text.primary : tokens.colors.text.secondary,
                  '&:hover': { color: tokens.colors.text.primary },
                }}
              >
                {s.title}
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}

/** A paragraph in a section, at reading width. */
export function Prose({ children }: { children: ReactNode }) {
  return <Body sx={{ maxWidth: '65ch', mb: 3 }}>{children}</Body>;
}

/** A labelled card an example sits on. */
export function Canvas({ label, children, column }: { label?: string; children: ReactNode; column?: boolean }) {
  return (
    <Box sx={{ mb: 3 }}>
      {label && <Typography sx={{ fontFamily: tokens.fonts.mono, fontSize: '0.75rem', color: tokens.colors.text.disabled, mb: 1 }}>{label}</Typography>}
      <BaseCard sx={{ display: 'flex', flexDirection: column ? 'column' : 'row', flexWrap: 'wrap', gap: 2, alignItems: column ? 'stretch' : 'center' }}>
        {children}
      </BaseCard>
    </Box>
  );
}

/** The accessibility notes of a component page, one point per line. */
export function AccessibilityList({ items }: { items: string[] }) {
  return (
    <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'flex', flexDirection: 'column', gap: 1, maxWidth: '65ch' }}>
      {items.map((t) => <Box component="li" key={t}><Body>{t}</Body></Box>)}
    </Box>
  );
}
